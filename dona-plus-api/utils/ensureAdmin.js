const bcrypt = require('bcryptjs')
const User = require('../modules/user/userModel')
const { VALIDATION } = require('../config/constants')

// Cria o administrador (ou promove a conta existente). Nunca altera a senha de uma conta que já existe.
async function ensureAdmin({ fullName, email: rawEmail, password }) {
  const email = String(rawEmail || '').trim().toLowerCase()
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.')
  if (String(fullName || '').trim().length < VALIDATION.FULL_NAME_MIN) throw new Error('Nome muito curto.')
  if (String(password || '').length < VALIDATION.PASSWORD_MIN) throw new Error(`A senha precisa ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`)

  const existing = await User.findOne({ where: { email } })
  if (existing) {
    if (!existing.isAdmin || existing.isBlocked) await existing.update({ isAdmin: true, isBlocked: false })
    return { email, created: false }
  }
  await User.create({ fullName: fullName.trim(), email, password: await bcrypt.hash(password, 10), isAdmin: true })
  return { email, created: true }
}

module.exports = ensureAdmin
