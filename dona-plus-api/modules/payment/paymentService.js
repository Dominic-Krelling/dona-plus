const crypto = require('crypto')
const sequelize = require('../../config/database')
const mp = require('../../config/mercadopago')
const { ORDER, PAYMENT } = require('../../config/constants')
const { Order, OrderItem } = require('../order/orderModel')
const Product = require('../product/productModel')
const CartItem = require('../cart/cartModel')
const client = require('./mercadoPagoClient')

const S = ORDER.STATUS
const isPendingStatus = (s) => s === S.PENDING
const isFinal = (s) => [S.PAID, S.FAILED, S.CANCELED, S.REFUNDED, 'confirmed'].includes(s)

// ---------------------------------------------------------------- montagem da cobrança

const money = (v) => Number(v).toFixed(2)

function splitName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/)
  return { first: parts[0] || 'Cliente', last: parts.slice(1).join(' ') || parts[0] || 'Dona Plus' }
}

// Corpo do POST /v1/orders (Orders API – Checkout Transparente, modo automático)
function buildChargeBody(order, user, { cardToken, cardBrand, addr = {}, items = [] } = {}) {
  const { first, last } = splitName(user.fullName)
  const payer = {
    email: user.email,
    first_name: first,
    last_name: last,
    identification: { type: 'CPF', number: order.cpf }
  }

  let paymentMethod
  let expiration

  if (order.paymentMethod === 'pix') {
    paymentMethod = { id: 'pix', type: 'bank_transfer' }
    expiration = PAYMENT.PIX_EXPIRATION
  } else if (order.paymentMethod === 'boleto') {
    paymentMethod = { id: 'boleto', type: 'ticket' }
    expiration = PAYMENT.BOLETO_EXPIRATION
    // boleto registrado exige o endereço do pagador
    payer.address = {
      zip_code: order.cep,
      street_name: addr.street,
      street_number: addr.number,
      neighborhood: addr.neighborhood,
      city: addr.city,
      federal_unit: order.shippingUf
    }
  } else {
    paymentMethod = { id: cardBrand, type: 'credit_card', token: cardToken, installments: order.installments }
  }

  // Itens e endereço de entrega: ajudam o Mercado Pago na análise antifraude e aparecem no detalhe da venda.
  // O valor cobrado (total_amount) já inclui o frete calculado pelo CEP e o desconto do cupom.
  const mpItems = items.map((i) => ({
    title: String(i.productName).slice(0, 150),
    unit_price: money(i.unitPrice),
    quantity: i.quantity,
    external_code: i.productId ? String(i.productId) : undefined,
    category_id: 'fashion'
  }))
  const shipment = addr.street ? {
    address: {
      zip_code: order.cep,
      street_name: addr.street,
      street_number: addr.number,
      neighborhood: addr.neighborhood,
      city: addr.city,
      state: order.shippingUf,
      ...(addr.complement ? { complement: addr.complement } : {})
    }
  } : undefined

  return {
    type: 'online',
    processing_mode: 'automatic',
    external_reference: String(order.id),
    total_amount: money(order.total),
    description: `Pedido #${order.id} - Dona Plus (frete ${money(order.shipping || 0)})`,
    ...(mpItems.length ? { items: mpItems } : {}),
    ...(shipment ? { shipment } : {}),
    payer,
    transactions: {
      payments: [{
        amount: money(order.total),
        payment_method: paymentMethod,
        ...(expiration ? { expiration_time: expiration } : {})
      }]
    }
  }
}

// ---------------------------------------------------------------- leitura da resposta

// pending | paid | failed | canceled | refunded
function mapOutcome(mpOrder) {
  const pay = mpOrder?.transactions?.payments?.[0] || {}
  const states = [String(mpOrder?.status || '').toLowerCase(), String(pay.status || '').toLowerCase()]
  const has = (...list) => states.some((s) => list.includes(s))

  if (has('refunded')) return 'refunded'
  if (has('processed', 'approved', 'paid')) return 'paid'
  if (has('failed', 'rejected', 'declined')) return 'failed'
  if (has('canceled', 'cancelled', 'expired')) return 'canceled'
  return 'pending'
}

function extractFields(mpOrder) {
  const pay = mpOrder?.transactions?.payments?.[0] || {}
  const pm = pay.payment_method || {}
  const fields = {
    mpOrderId: mpOrder?.id,
    mpPaymentId: pay.id,
    paymentStatusDetail: pay.status_detail || mpOrder?.status_detail,
    pixQrCode: pm.qr_code,
    pixQrCodeBase64: pm.qr_code_base64,
    ticketUrl: pm.ticket_url,
    boletoDigitableLine: pm.digitable_line,
    boletoBarcode: pm.barcode_content,
    paymentExpiresAt: pay.date_of_expiration ? new Date(pay.date_of_expiration) : undefined
  }
  // não apaga o que já temos quando a resposta vem sem o campo
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined && v !== null && v !== ''))
}

const DECLINE_MESSAGES = {
  cc_rejected_insufficient_amount: 'Saldo insuficiente no cartão.',
  cc_rejected_bad_filled_card_number: 'Confira o número do cartão.',
  cc_rejected_bad_filled_date: 'Confira a validade do cartão.',
  cc_rejected_bad_filled_security_code: 'Confira o código de segurança (CVV).',
  cc_rejected_bad_filled_other: 'Confira os dados do cartão.',
  cc_rejected_call_for_authorize: 'Seu banco pede autorização. Ligue para o banco e tente de novo.',
  cc_rejected_card_disabled: 'Cartão desabilitado. Fale com o banco ou use outro cartão.',
  cc_rejected_duplicated_payment: 'Você já fez um pagamento igual a este há pouco.',
  cc_rejected_high_risk: 'Pagamento recusado por segurança. Tente outra forma de pagamento.',
  cc_rejected_max_attempts: 'Limite de tentativas atingido. Use outro cartão.'
}

const declineMessage = (detail) =>
  DECLINE_MESSAGES[detail] || 'Pagamento recusado. Verifique os dados ou tente outro cartão ou forma de pagamento.'

// ---------------------------------------------------------------- estoque

// Devolve estoque e itens ao carrinho. Roda UMA vez por pedido (flag stockReleased).
async function releaseOrder(order, t) {
  if (order.stockReleased) return
  const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t })

  for (const item of items) {
    const product = await Product.findByPk(item.productId, { transaction: t, lock: t.LOCK.UPDATE })
    if (!product) continue
    await product.update({
      stock: product.stock + item.quantity,
      soldCount: Math.max(0, product.soldCount - item.quantity)
    }, { transaction: t })

    // o cliente não perde o carrinho: o que ele não recomprou nesse meio-tempo volta
    const [row, created] = await CartItem.findOrCreate({
      where: { userId: order.userId, productId: item.productId },
      defaults: { quantity: item.quantity },
      transaction: t
    })
    if (!created) await row.update({ quantity: Math.max(row.quantity, item.quantity) }, { transaction: t })
  }

  await order.update({ stockReleased: true }, { transaction: t })
}

// Pagamento aprovado depois de o pedido já ter sido cancelado (ex.: Pix pago após vencer): volta a reservar.
async function reserveAgain(order, t) {
  const items = await OrderItem.findAll({ where: { orderId: order.id }, transaction: t })
  for (const item of items) {
    const product = await Product.findByPk(item.productId, { transaction: t, lock: t.LOCK.UPDATE })
    if (!product) continue
    await product.update({
      stock: Math.max(0, product.stock - item.quantity),
      soldCount: product.soldCount + item.quantity
    }, { transaction: t })
  }
  await order.update({ stockReleased: false }, { transaction: t })
}

// ---------------------------------------------------------------- aplicar resultado (única porta de mudança de status)

async function applyOutcome(orderId, outcome, fields = {}) {
  return sequelize.transaction(async (t) => {
    const order = await Order.findByPk(orderId, { transaction: t, lock: t.LOCK.UPDATE })
    if (!order) return null

    const current = order.status
    const patch = { ...fields }

    if (outcome === 'paid' && ![S.PAID, S.REFUNDED, 'confirmed'].includes(current)) {
      patch.status = S.PAID
      patch.paidAt = new Date()
      if (order.stockReleased) await reserveAgain(order, t)
    } else if ((outcome === 'failed' || outcome === 'canceled') && isPendingStatus(current)) {
      patch.status = outcome === 'failed' ? S.FAILED : S.CANCELED
      await order.update(patch, { transaction: t })
      await releaseOrder(order, t)
      return order
    } else if (outcome === 'refunded' && current === S.PAID) {
      patch.status = S.REFUNDED
    } else if (isFinal(current)) {
      // não deixa um aviso atrasado "desfazer" um pedido já resolvido; só guarda dados novos
      delete patch.status
    }

    await order.update(patch, { transaction: t })
    return order
  })
}

// ---------------------------------------------------------------- cobrança

// Chamada logo depois de o pedido (e a reserva de estoque) serem gravados.
// Devolve { ok:true } ou lança { declined | unavailable } já com o pedido resolvido.
async function charge(order, user, cardData) {
  const items = await OrderItem.findAll({ where: { orderId: order.id } })
  const body = buildChargeBody(order, user, { ...cardData, items })

  let mpOrder
  try {
    mpOrder = await client.createOrder(body, order.idempotencyKey)
  } catch (err) {
    if (!(err instanceof client.GatewayError)) throw err
    console.error('Mercado Pago (criar cobrança):', err.message, JSON.stringify(err.body || {}))

    const http = err.httpStatus
    const payment = err.body?.data?.transactions?.payments?.[0] || err.body?.transactions?.payments?.[0]

    // recusa do cartão pode vir como 4xx com o pagamento dentro do corpo
    if (payment && ['failed', 'rejected'].includes(String(payment.status).toLowerCase())) {
      await applyOutcome(order.id, 'failed', { paymentStatusDetail: payment.status_detail })
      return { declined: declineMessage(payment.status_detail) }
    }

    // credencial errada/sem permissão: problema nosso, nada foi cobrado
    if (http === 401 || http === 403) {
      await applyOutcome(order.id, 'canceled', { paymentStatusDetail: 'gateway_unauthorized' })
      return { unavailable: 'O pagamento está temporariamente indisponível. Tente novamente em instantes.' }
    }

    // requisição recusada (dados inválidos): nada foi criado no gateway
    if (http && http >= 400 && http < 500) {
      const detail = err.body?.errors?.[0]?.code || err.body?.errors?.[0]?.message || `http_${http}`
      await applyOutcome(order.id, 'failed', { paymentStatusDetail: String(detail).slice(0, 60) })
      return { declined: 'Não foi possível processar o pagamento. Confira seus dados (CPF, cartão) e tente novamente.' }
    }

    // rede/timeout/5xx: a cobrança PODE ter sido criada. Não liberamos nada:
    // o webhook, a consulta ao abrir o pedido ou a varredura resolvem.
    return { uncertain: true }
  }

  await applyOutcome(order.id, mapOutcome(mpOrder), extractFields(mpOrder))
  const fresh = await Order.findByPk(order.id)

  if (fresh.status === S.FAILED) return { declined: declineMessage(fresh.paymentStatusDetail) }
  if (fresh.status === S.CANCELED) return { declined: 'O pagamento não foi concluído. Tente novamente.' }
  return { ok: true }
}

// ---------------------------------------------------------------- consulta (webhook / polling / varredura)

const lastCheck = new Map()

async function reconcile(order, { force = false } = {}) {
  if (!isPendingStatus(order.status) || !order.mpOrderId || !mp.isEnabled()) return order

  const last = lastCheck.get(order.id) || 0
  if (!force && Date.now() - last < PAYMENT.RECONCILE_MIN_INTERVAL_MS) return order
  lastCheck.set(order.id, Date.now())

  try {
    const mpOrder = await client.getOrder(order.mpOrderId)
    await applyOutcome(order.id, mapOutcome(mpOrder), extractFields(mpOrder))
  } catch (err) {
    console.error(`Mercado Pago (consultar pedido ${order.id}):`, err.message)
  }
  return Order.findByPk(order.id)
}

async function cancelRemote(order) {
  if (!order.mpOrderId) return
  try {
    await client.cancelOrder(order.mpOrderId)
  } catch (err) {
    console.error(`Mercado Pago (cancelar pedido ${order.id}):`, err.message)
  }
}

// ---------------------------------------------------------------- webhook

function verifySignature({ signature, requestId, dataId }) {
  if (!mp.webhookSecret || !signature) return false

  const parts = Object.fromEntries(
    String(signature).split(',').map((p) => p.trim().split('=').map((x) => x.trim()))
  )
  if (!parts.ts || !parts.v1) return false

  const manifest = `id:${String(dataId).toLowerCase()};request-id:${requestId || ''};ts:${parts.ts};`
  const expected = crypto.createHmac('sha256', mp.webhookSecret).update(manifest).digest('hex')

  const a = Buffer.from(expected)
  const b = Buffer.from(String(parts.v1))
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

// Nunca confiamos no conteúdo do aviso: ele só diz "algo mudou no pedido X".
// O status vem de uma consulta direta ao Mercado Pago.
async function handleWebhook(mpOrderId) {
  const mpOrder = await client.getOrder(mpOrderId)

  let order = await Order.findOne({ where: { mpOrderId: String(mpOrder.id) } })
  if (!order && mpOrder.external_reference) {
    order = await Order.findByPk(Number(mpOrder.external_reference))
    // proteção: só aceita se o valor bater com o do pedido
    if (order && money(order.total) !== money(mpOrder.total_amount ?? order.total)) return null
  }
  if (!order) return null

  return applyOutcome(order.id, mapOutcome(mpOrder), extractFields(mpOrder))
}

// ---------------------------------------------------------------- varredura (pedidos que ninguém mais vai atualizar)

async function sweep() {
  const now = Date.now()
  const pending = await Order.findAll({ where: { status: S.PENDING }, limit: 200 })

  for (const order of pending) {
    try {
      const created = new Date(order.createdAt).getTime()

      if (!order.mpOrderId) {
        // cobrança que nunca confirmou no gateway
        if (now - created > PAYMENT.ORPHAN_AFTER_MS) await applyOutcome(order.id, 'canceled', { paymentStatusDetail: 'no_gateway_response' })
        continue
      }

      const current = await reconcile(order, { force: true })
      if (!isPendingStatus(current.status)) continue

      const limit = order.paymentMethod === 'boleto'
        ? created + PAYMENT.BOLETO_EXPIRATION_MS + PAYMENT.BOLETO_GRACE_MS
        : order.paymentMethod === 'pix'
          ? created + PAYMENT.PIX_EXPIRATION_MS + PAYMENT.PIX_GRACE_MS
          : created + 60 * 60 * 1000

      if (now > limit) {
        await cancelRemote(order)
        await applyOutcome(order.id, 'canceled', { paymentStatusDetail: 'expired' })
      }
    } catch (err) {
      console.error(`Varredura (pedido ${order.id}):`, err.message)
    }
  }
}

let timer = null
function startSweeper() {
  if (timer) return
  timer = setInterval(() => sweep().catch((e) => console.error('Varredura:', e.message)), PAYMENT.SWEEP_EVERY_MS)
  timer.unref()
}

module.exports = {
  charge, reconcile, cancelRemote, applyOutcome, verifySignature, handleWebhook,
  sweep, startSweeper, mapOutcome, buildChargeBody
}
