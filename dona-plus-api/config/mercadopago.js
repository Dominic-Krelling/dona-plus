require('dotenv').config()

const API_URL = (process.env.MP_API_URL || 'https://api.mercadopago.com').replace(/\/$/, '')

module.exports = {
  API_URL,
  accessToken: process.env.MP_ACCESS_TOKEN || '',
  publicKey: process.env.MP_PUBLIC_KEY || '',
  webhookSecret: process.env.MP_WEBHOOK_SECRET || '',
  // true = recusa webhook sem assinatura válida. Só desligue em testes locais.
  strictWebhook: process.env.MP_WEBHOOK_STRICT !== 'false',
  // MP_API_URL apontando para o simulador local (scripts/fakeMercadoPago.js)
  isFake: API_URL !== 'https://api.mercadopago.com',
  isEnabled: () => Boolean(process.env.MP_ACCESS_TOKEN)
}
