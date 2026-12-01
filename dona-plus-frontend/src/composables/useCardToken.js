import { getPaymentConfig } from '../services/paymentService'

// Os dados do cartão NUNCA passam pelo nosso servidor: o SDK oficial do Mercado Pago
// (carregado do domínio deles) troca o cartão por um token de uso único.
const SDK_URL = 'https://sdk.mercadopago.com/js/v2'

let configPromise = null
let sdkPromise = null
let mpInstance = null

export function loadPaymentConfig() {
  if (!configPromise) configPromise = getPaymentConfig().then((r) => r.data).catch((e) => { configPromise = null; throw e })
  return configPromise
}

function loadSdk() {
  if (window.MercadoPago) return Promise.resolve()
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SDK_URL
      s.onload = resolve
      s.onerror = () => { sdkPromise = null; reject(new Error('Não foi possível carregar o formulário seguro de cartão. Verifique sua conexão.')) }
      document.head.appendChild(s)
    })
  }
  return sdkPromise
}

async function getMp(publicKey) {
  await loadSdk()
  if (!mpInstance) mpInstance = new window.MercadoPago(publicKey, { locale: 'pt-BR' })
  return mpInstance
}

// card: { number, holder, expiry 'MM/AA', cvv, cpf }  →  { cardToken, cardBrand }
export async function createCardToken(card) {
  const config = await loadPaymentConfig()
  const number = card.number.replace(/\D/g, '')
  const [mm, yy] = card.expiry.split('/')

  // modo simulado (desenvolvimento): não chama o Mercado Pago de verdade
  if (config.fake) {
    const fail = number.endsWith('0000')
    return { cardToken: `${fail ? 'fake_fail' : 'fake_ok'}_${Math.random().toString(36).slice(2, 12)}`, cardBrand: 'visa' }
  }

  if (!config.publicKey) throw new Error('O pagamento por cartão ainda não está configurado.')
  const mp = await getMp(config.publicKey)

  let token
  try {
    token = await mp.createCardToken({
      cardNumber: number,
      cardholderName: card.holder.trim(),
      cardExpirationMonth: mm,
      cardExpirationYear: `20${yy}`,
      securityCode: card.cvv,
      identificationType: 'CPF',
      identificationNumber: card.cpf.replace(/\D/g, '')
    })
  } catch (err) {
    // o SDK rejeita com a lista de campos errados
    const causes = Array.isArray(err) ? err : err?.cause || []
    const fields = causes.map((c) => c?.description || c?.message).filter(Boolean)
    throw new Error(fields.length ? `Confira os dados do cartão: ${fields.join('; ')}` : 'Não foi possível validar o cartão. Confira os dados.')
  }

  const methods = await mp.getPaymentMethods({ bin: number.slice(0, 6) })
  const brand = methods?.results?.[0]?.id
  if (!brand) throw new Error('Bandeira do cartão não reconhecida. Confira o número.')

  return { cardToken: token.id, cardBrand: brand }
}
