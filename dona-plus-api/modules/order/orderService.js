const sequelize = require('../../config/database')
const { Order, OrderItem } = require('./orderModel')
const CartItem = require('../cart/cartModel')
const Product = require('../product/productModel')
const cartService = require('../cart/cartService')
const { computeTotals } = require('../../utils/pricing')
const { httpError } = require('../../utils/httpError')
const { parsePagination } = require('../../utils/pagination')
const shipping = require('../store/shippingService')
const { STORE } = require('../../config/constants')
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

function toOrderDTO(order, items) {
  return {
    id: order.id,
    status: order.status,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    shipping: Number(order.shipping),
    total: Number(order.total),
    couponCode: order.couponCode,
    paymentMethod: order.paymentMethod,
    installments: order.installments,
    installmentValue: Math.round((Number(order.total) / order.installments) * 100) / 100,
    address: order.address,
    cep: order.cep,
    shippingUf: order.shippingUf,
    shippingRegion: order.shippingRegion,
    createdAt: order.createdAt,
    items: (items || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.productName,
      image: i.productImage,
      unitPrice: Number(i.unitPrice),
      quantity: i.quantity
    }))
  }
}

// RF11 – finalizar compra. Tudo numa transação: ou o pedido inteiro entra
// (itens, estoque, vendas, carrinho vazio) ou nada entra.
async function createOrder(userId, { paymentMethod, installments = 1, couponCode, ...addressFields }) {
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

  return sequelize.transaction(async (t) => {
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
      status: 'confirmed'
    }, { transaction: t })

    const items = await OrderItem.bulkCreate(lines.map((l) => ({
      orderId: order.id,
      productId: l.product.id,
      productName: l.product.name,
      productImage: l.product.image,
      unitPrice: l.unitPrice,
      quantity: l.quantity
    })), { transaction: t })

    for (const l of lines) {
      await l.product.update({
        stock: l.product.stock - l.quantity,
        soldCount: l.product.soldCount + l.quantity   // alimenta "Mais vendidos" (RF10)
      }, { transaction: t })
    }

    await cartService.clear(userId, { transaction: t })

    return toOrderDTO(order, items)
  })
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

async function getOrder(userId, orderId) {
  // pedido de outro usuário = 404 (não confirma que o id existe)
  const order = await Order.findOne({ where: { id: orderId, userId } })
  if (!order) throw httpError('Pedido não encontrado.', 404)
  const items = await OrderItem.findAll({ where: { orderId: order.id } })
  return toOrderDTO(order, items)
}

module.exports = { summary, createOrder, listOrders, getOrder, STORE }
