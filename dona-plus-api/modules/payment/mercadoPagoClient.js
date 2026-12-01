const mp = require('../../config/mercadopago')

const TIMEOUT_MS = 20000

// Erro do gateway: guarda o status HTTP e o corpo para log (nunca vai inteiro para o cliente).
class GatewayError extends Error {
  constructor(message, { httpStatus = null, body = null, network = false } = {}) {
    super(message)
    this.name = 'GatewayError'
    this.httpStatus = httpStatus
    this.body = body
    this.network = network
  }
}

async function request(method, path, { body, idempotencyKey } = {}) {
  let response

  try {
    response = await fetch(`${mp.API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${mp.accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {})
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
  } catch (err) {
    throw new GatewayError(`Falha de rede com o Mercado Pago: ${err.message}`, { network: true })
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new GatewayError(`Mercado Pago respondeu ${response.status}`, { httpStatus: response.status, body: data })
  }

  return data
}

// POST /v1/orders  (Orders API – Checkout Transparente)
const createOrder = (body, idempotencyKey) => request('POST', '/v1/orders', { body, idempotencyKey })

// GET /v1/orders/{id}  (fonte da verdade do status)
const getOrder = (mpOrderId) => request('GET', `/v1/orders/${encodeURIComponent(mpOrderId)}`)

// POST /v1/orders/{id}/cancel  (só vale enquanto o pagamento está pendente)
const cancelOrder = (mpOrderId) => request('POST', `/v1/orders/${encodeURIComponent(mpOrderId)}/cancel`, { body: {} })

module.exports = { createOrder, getOrder, cancelOrder, GatewayError }
