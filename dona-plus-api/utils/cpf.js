// CPF: 11 dígitos + dois dígitos verificadores. Recusa sequências repetidas (111.111.111-11).
function normalizeCpf(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const digits = String(value).replace(/[\s.-]/g, '')
  return /^\d{11}$/.test(digits) ? digits : null
}

function isValidCpf(value) {
  const cpf = normalizeCpf(value)
  if (!cpf || /^(\d)\1{10}$/.test(cpf)) return false

  const check = (length) => {
    let sum = 0
    for (let i = 0; i < length; i++) sum += Number(cpf[i]) * (length + 1 - i)
    const rest = (sum * 10) % 11
    return rest === 10 ? 0 : rest
  }

  return check(9) === Number(cpf[9]) && check(10) === Number(cpf[10])
}

module.exports = { normalizeCpf, isValidCpf }
