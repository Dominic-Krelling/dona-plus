// Dinheiro sempre em CENTAVOS (inteiros) nas contas: 0.1 + 0.2 não vira 0.30000000000000004.
function toCents(value) {
  return Math.round(Number(value) * 100)
}

function fromCents(cents) {
  return Math.round(cents) / 100
}

// Aceita "149.90", "149,90" ou número; devolve número ou NaN.
function parseMoney(value) {
  if (typeof value === 'number') return value
  if (typeof value !== 'string') return NaN

  const normalized = value.trim().replace(',', '.')

  return /^\d+(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN
}

module.exports = { toCents, fromCents, parseMoney }
