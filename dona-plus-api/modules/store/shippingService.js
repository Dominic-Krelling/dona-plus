const { SHIPPING } = require('../../config/constants')
const { normalizeCep, lookupCep } = require('../../utils/cep')
const { httpError } = require('../../utils/httpError')

// Cotação de frete pelo CEP de destino (a regra de frete grátis é aplicada no total do pedido).
function quote(rawCep) {
  const cep = normalizeCep(rawCep)
  if (!cep) throw httpError('Informe um CEP válido com 8 números.', 400)

  const place = lookupCep(cep)
  if (!place) throw httpError('CEP não encontrado. Confira os números.', 400)

  const rule = SHIPPING.REGIONS[place.region]

  return {
    cep,
    uf: place.uf,
    region: place.region,
    fee: rule.fee,
    minDays: rule.minDays,
    maxDays: rule.maxDays
  }
}

module.exports = { quote }
