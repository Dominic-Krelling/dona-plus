const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const mp = require('../../config/mercadopago')
const { success } = require('../../middlewares/apiResponse')
const payments = require('./paymentService')

// Chave pública para o front montar o formulário de cartão (a chave pública pode ser exposta; o Access Token NUNCA).
router.get('/config', (req, res) =>
  success(res, { publicKey: mp.publicKey, enabled: mp.isEnabled(), fake: mp.isFake }))

// Webhook do Mercado Pago (evento "Order"). Sem login: a autenticidade vem da assinatura.
router.post('/webhook', asyncHandler(async (req, res) => {
  const dataId = req.body?.data?.id || req.query['data.id']
  if (!dataId) return res.sendStatus(200)

  const signed = payments.verifySignature({
    signature: req.get('x-signature'),
    requestId: req.get('x-request-id'),
    dataId
  })

  if (!signed && mp.strictWebhook) {
    console.warn('Webhook recusado: assinatura inválida ou MP_WEBHOOK_SECRET ausente.')
    return res.sendStatus(401)
  }

  // erro nosso => 500 => o Mercado Pago tenta de novo
  await payments.handleWebhook(String(dataId))
  return res.sendStatus(200)
}))

module.exports = router
