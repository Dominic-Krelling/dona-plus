const bcrypt = require('bcryptjs')
const User = require('./userModel')
const { generateToken } = require('../../config/jwt')
const { httpError } = require('../../utils/httpError')

function toDTO(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    isAdmin: Boolean(user.isAdmin)
  }
}

// RF01 – Cadastro
async function register({ fullName, email, password }) {
  const exists = await User.findOne({ where: { email } })
  if (exists) throw httpError('Este e-mail já está cadastrado.', 409)

  const user = await User.create({
    fullName,
    email,
    password: await bcrypt.hash(password, 10)
  })

  return { user: toDTO(user), token: generateToken(user) }
}

// RF02 – Autenticação. A mesma mensagem para e-mail inexistente e senha errada
// (não revela quais e-mails têm conta).
async function login({ email, password }) {
  const user = await User.findOne({ where: { email } })
  const ok = user && (await bcrypt.compare(password, user.password))

  if (!ok) throw httpError('E-mail ou senha incorretos.', 401)

  if (user.isBlocked) {
    throw httpError('Sua conta foi bloqueada. Entre em contato com o atendimento.', 403)
  }

  return { user: toDTO(user), token: generateToken(user) }
}

async function getMe(userId) {
  const user = await User.findByPk(userId)
  if (!user) throw httpError('Usuário não encontrado.', 404)
  return toDTO(user)
}

module.exports = { register, login, getMe }
