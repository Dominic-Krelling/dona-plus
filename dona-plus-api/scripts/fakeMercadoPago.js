// Simulador LOCAL do Mercado Pago, só para desenvolver sem conta/credenciais.
//   npm run fake-mp
// No .env da API:  MP_API_URL=http://localhost:4000  MP_ACCESS_TOKEN=fake  MP_WEBHOOK_STRICT=false
// Simular pagamento de Pix/boleto:  curl -X POST http://localhost:4000/_sim/<id>/pay
//                                   curl -X POST http://localhost:4000/_sim/<id>/expire
// Cartão: token que começa com "fake_fail" é recusado; qualquer outro é aprovado.
require('dotenv').config()
const http = require('http')
const crypto = require('crypto')

const PORT = process.env.FAKE_MP_PORT || 4000
const WEBHOOK_URL = process.env.FAKE_MP_WEBHOOK_URL || `http://localhost:${process.env.PORT || 3000}/api/payments/webhook`
const SECRET = process.env.MP_WEBHOOK_SECRET || ''
const orders = new Map()

const send = (res, status, body) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function notify(order) {
  const headers = { 'Content-Type': 'application/json' }
  if (SECRET) {
    const ts = String(Date.now())
    const requestId = crypto.randomUUID()
    const v1 = crypto.createHmac('sha256', SECRET).update(`id:${order.id.toLowerCase()};request-id:${requestId};ts:${ts};`).digest('hex')
    headers['x-signature'] = `ts=${ts},v1=${v1}`
    headers['x-request-id'] = requestId
  }
  try {
    await fetch(WEBHOOK_URL, { method: 'POST', headers, body: JSON.stringify({ action: 'order.updated', type: 'order', data: { id: order.id } }) })
  } catch (e) {
    console.log('[fake-mp] webhook não entregue:', e.message)
  }
}

function setState(order, status, detail) {
  order.status = status
  order.transactions.payments[0].status = status
  order.transactions.payments[0].status_detail = detail
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')) } catch { resolve({}) } })
  })
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const parts = url.pathname.split('/').filter(Boolean)

  if (req.method === 'POST' && url.pathname === '/v1/orders') {
    const body = await readBody(req)
    const p = body.transactions?.payments?.[0]
    if (!p || !body.total_amount || !body.payer?.identification?.number) {
      return send(res, 400, { errors: [{ code: 'invalid_request', message: 'campos obrigatórios ausentes' }] })
    }

    const id = 'ORD' + crypto.randomBytes(8).toString('hex').toUpperCase()
    const pm = p.payment_method
    const order = {
      id, status: 'action_required', total_amount: body.total_amount, external_reference: body.external_reference,
      transactions: { payments: [{ id: 'PAY' + id.slice(3), amount: p.amount, status: 'action_required', status_detail: 'waiting_payment', payment_method: { id: pm.id, type: pm.type } }] }
    }
    const pay = order.transactions.payments[0]

    if (pm.id === 'pix') {
      pay.status_detail = 'waiting_transfer'
      pay.payment_method.qr_code = `00020126FAKEPIX${id}5204000053039865406${body.total_amount}5802BR6009SAO PAULO62070503***6304ABCD`
      // 1x1 pixel PNG (simulação do QR)
      pay.payment_method.qr_code_base64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
      pay.date_of_expiration = new Date(Date.now() + 2 * 3600 * 1000).toISOString()
    } else if (pm.id === 'boleto') {
      pay.payment_method.ticket_url = `http://localhost:${PORT}/boleto/${id}`
      pay.payment_method.digitable_line = '23793.38128 60000.000003 00000.000400 1 84340000012345'
      pay.payment_method.barcode_content = '23791843400000123453812860000000000000000040'
      pay.date_of_expiration = new Date(Date.now() + 3 * 86400000).toISOString()
    } else if (String(pm.token || '').startsWith('fake_fail')) {
      setState(order, 'failed', 'cc_rejected_insufficient_amount')
    } else {
      setState(order, 'processed', 'accredited')
    }

    orders.set(id, order)
    console.log(`[fake-mp] ${id} criado (${pm.id}) status=${order.status}`)
    return send(res, 201, order)
  }

  if (req.method === 'GET' && parts[0] === 'v1' && parts[1] === 'orders' && parts[2]) {
    const order = orders.get(parts[2])
    return order ? send(res, 200, order) : send(res, 404, { errors: [{ code: 'not_found' }] })
  }

  if (req.method === 'POST' && parts[0] === 'v1' && parts[2] && parts[3] === 'cancel') {
    const order = orders.get(parts[2])
    if (!order) return send(res, 404, { errors: [{ code: 'not_found' }] })
    if (order.status !== 'action_required') return send(res, 409, { errors: [{ code: 'cannot_cancel' }] })
    setState(order, 'canceled', 'canceled_by_user')
    return send(res, 200, order)
  }

  if (req.method === 'POST' && parts[0] === '_sim' && parts[1]) {
    const order = orders.get(parts[1])
    if (!order) return send(res, 404, { error: 'ordem desconhecida' })
    if (parts[2] === 'pay') setState(order, 'processed', 'accredited')
    else if (parts[2] === 'expire') setState(order, 'expired', 'expired')
    else return send(res, 400, { error: 'use /pay ou /expire' })
    await notify(order)
    return send(res, 200, { ok: true, status: order.status })
  }

  if (req.method === 'GET' && parts[0] === 'boleto') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end('<h2>Boleto de teste (simulado)</h2><p>Para simular o pagamento: POST /_sim/' + parts[1] + '/pay</p>')
  }

  if (req.method === 'GET' && url.pathname === '/_sim') return send(res, 200, [...orders.values()])

  send(res, 404, { error: 'rota desconhecida' })
}).listen(PORT, () => console.log(`Mercado Pago SIMULADO em http://localhost:${PORT}`))
