const sequelize = require('../../config/database')
const { Order, OrderItem } = require('./orderModel')
const CartItem = require('../cart/cartModel')
const Product = require('../product/productModel')
const cartService = require('../cart/cartService')
const { computeTotals } = require('../../utils/pricing')
const { httpError } = require('../../utils/httpError')
const { parsePagination } = require('../../utils/pagination')
const shipping = require('../store/shippingService')
const { STORE, ORDER, PAYMENT } = require('../../config/constants')
const crypto = require('crypto')
const User = require('../user/userModel')
const mp = require('../../config/mercadopago')
const payments = require('../payment/paymentService')
const { toOrderDTO } = require('./orderDTO')
const { normalizeCpf } = require('../../utils/cpf')
const { normalizeCep } = require('../../utils/cep')

async function isFirstPurchase(userId, options = {}) {
  return (await Order.count({ where: { userId }, ...options })) === 0
}

// RF11 – "revisar o pedido": carrinho + totais com cupom, sem gravar nada
async function summary(userId, couponCode, cep) {
  const cart = await cartService.getCart(userId)
  const quote = cep ? shipping.quote(cep) : null

  const totals = computeTotals({
    lines: cart.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })),
    couponCode,
    isFirstPurchase: await isFirstPurchase(userId),
    shippingFee: quote ? quote.fee : null
  })

  return {
    shippingQuote: quote,
    items: cart.items,
    itemCount: cart.itemCount,
    totals,
    // o front mostra o cupom como disponível só para quem ainda não comprou
    welcomeCouponAvailable: await isFirstPurchase(userId)
  }
}

// RF11 – finalizar compra, agora com pagamento real (Mercado Pago).
// Passo 1 (transação): valida estoque, grava o pedido "aguardando pagamento", RESERVA o estoque e esvazia o carrinho.
// Passo 2: cobra no Mercado Pago. Aprovado/pendente segue; recusado devolve estoque e carrinho e responde 402.
async function createOrder(userId, input) {
  const { paymentMethod, installments = 1, couponCode, cpf, cardToken, cardBrand, ...addressFields } = input

  if (!mp.isEnabled()) {
    throw httpError('O pagamento ainda não está configurado nesta loja.', 503)
  }

  // frete e estado vêm do CEP no SERVIDOR (o cliente não escolhe o preço do frete)
  const quote = shipping.quote(addressFields.cep)
  const cepDigits = normalizeCep(addressFields.cep)
  const address = [
    `${addressFields.street}, ${addressFields.number}`
      + (addressFields.complement ? ` - ${addressFields.complement}` : ''),
    addressFields.neighborhood,
    `${addressFields.city}/${quote.uf}`,
    `CEP ${cepDigits.slice(0, 5)}-${cepDigits.slice(5)}`
  ].join(', ')

  if (paymentMethod !== 'credit_card' && installments !== 1) {
    throw httpError('Parcelamento disponível apenas no cartão de crédito.', 400)
  }
  if (paymentMethod === 'credit_card' && (!cardToken || !cardBrand)) {
    throw httpError('Dados do cartão não recebidos. Preencha o cartão novamente.', 400)
  }

  const user = await User.findByPk(userId)

  const created = await sequelize.transaction(async (t) => {
    const cartRows = await CartItem.findAll({ where: { userId }, order: [['id', 'ASC']], transaction: t })
    if (cartRows.length === 0) throw httpError('Seu carrinho está vazio.', 400)

    const lines = []

    for (const row of cartRows) {
      // lock: duas compras simultâneas do mesmo produto não vendem o mesmo estoque duas vezes
      const product = await Product.findByPk(row.productId, { transaction: t, lock: t.LOCK.UPDATE })

      if (!product || !product.isActive) {
        throw httpError('Um produto do carrinho não está mais disponível. Revise seu carrinho.', 409)
      }
      if (product.stock < row.quantity) {
        throw httpError(`Estoque insuficiente para "${product.name}". Disponível: ${product.stock}.`, 409)
      }

      lines.push({ product, quantity: row.quantity, unitPrice: Number(product.price) })
    }

    const totals = computeTotals({
      lines,
      couponCode,
      isFirstPurchase: await isFirstPurchase(userId, { transaction: t }),
      shippingFee: quote.fee
    })

    if (installments > totals.maxInstallments) {
      throw httpError(
        `Para este total, o parcelamento vai até ${totals.maxInstallments}x (parcela mínima de R$ ${STORE.MIN_INSTALLMENT_VALUE},00).`,
        400
      )
    }

    const order = await Order.create({
      userId,
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      couponCode: totals.couponCode,
      paymentMethod,
      installments,
      address,
      cep: cepDigits,
      shippingUf: quote.uf,
      shippingRegion: quote.region,
      cpf: normalizeCpf(cpf),
      status: ORDER.STATUS.PENDING,
      idempotencyKey: crypto.randomUUID(),
      paymentExpiresAt: paymentMethod === 'pix'
        ? new Date(Date.now() + PAYMENT.PIX_EXPIRATION_MS)
        : paymentMethod === 'boleto' ? new Date(Date.now() + PAYMENT.BOLETO_EXPIRATION_MS) : null
    }, { transaction: t })

    await OrderItem.bulkCreate(lines.map((l) => ({
      orderId: order.id,
      productId: l.product.id,
      productName: l.product.name,
      productImage: l.product.image,
      unitPrice: l.unitPrice,
      quantity: l.quantity
    })), { transaction: t })

    // reserva: o estoque sai agora e volta se o pagamento falhar ou vencer
    for (const l of lines) {
      await l.product.update({
        stock: l.product.stock - l.quantity,
        soldCount: l.product.soldCount + l.quantity   // alimenta "Mais vendidos" (RF10)
      }, { transaction: t })
    }

    await cartService.clear(userId, { transaction: t })

    return order
  })

  const result = await payments.charge(created, user, {
    cardToken,
    cardBrand,
    addr: {
      street: addressFields.street,
      number: addressFields.number,
      neighborhood: addressFields.neighborhood,
      city: addressFields.city,
      complement: addressFields.complement
    }
  })

  if (result.declined) throw httpError(result.declined, 402)
  if (result.unavailable) throw httpError(result.unavailable, 503)

  const dto = await getOrder(userId, created.id, { reconcile: false })
  return { order: dto, uncertain: Boolean(result.uncertain) }
}

async function listOrders(userId, query) {
  const { page, limit } = parsePagination(query)

  const { rows, count } = await Order.findAndCountAll({
    where: { userId },
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset: (page - 1) * limit
  })

  const items = rows.length
    ? await OrderItem.findAll({ where: { orderId: rows.map((o) => o.id) } })
    : []

  return {
    items: rows.map((o) => toOrderDTO(o, items.filter((i) => i.orderId === o.id))),
    pagination: { page, limit, total: count, hasMore: page * limit < count }
  }
}

async function getOrder(userId, orderId, { reconcile = true } = {}) {
  // pedido de outro usuário = 404 (não confirma que o id existe)
  let order = await Order.findOne({ where: { id: orderId, userId } })
  if (!order) throw httpError('Pedido não encontrado.', 404)

  // a tela de pagamento consulta este endpoint: aproveitamos para conferir com o Mercado Pago
  if (reconcile) order = await payments.reconcile(order)

  const items = await OrderItem.findAll({ where: { orderId: order.id } })
  return toOrderDTO(order, items)
}

// Cliente desiste de um Pix/boleto pendente: cancela no gateway e devolve o estoque.
async function cancelOrder(userId, orderId) {
  const order = await Order.findOne({ where: { id: orderId, userId } })
  if (!order) throw httpError('Pedido não encontrado.', 404)
  if (order.status !== ORDER.STATUS.PENDING) throw httpError('Este pedido não pode mais ser cancelado.', 409)

  // se o gateway já recebeu o pagamento, o cancelamento falha e o status real prevalece
  const fresh = await payments.reconcile(order, { force: true })
  if (fresh.status !== ORDER.STATUS.PENDING) throw httpError('Este pedido já foi atualizado. Veja o status atual.', 409)

  await payments.cancelRemote(fresh)
  await payments.applyOutcome(order.id, 'canceled', { paymentStatusDetail: 'canceled_by_customer' })
  return getOrder(userId, orderId, { reconcile: false })
}

module.exports = { summary, createOrder, cancelOrder, listOrders, getOrder, STORE }
