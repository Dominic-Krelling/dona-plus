// Cria um administrador (ou promove, se o e-mail já existir).
// Uso (dentro de dona-plus-api):
//   node scripts/createAdmin.js "Nome Completo" email@exemplo.com SenhaForte123
// Dica: a senha pode vir da variável ADMIN_PASSWORD (não fica no histórico do terminal).
require('dotenv').config()
const bcrypt = require('bcryptjs')
const sequelize = require('../config/database')
const User = require('../modules/user/userModel')
const { VALIDATION } = require('../config/constants')

async function main() {
  const [fullName, rawEmail, argPassword] = process.argv.slice(2)
  const password = argPassword || process.env.ADMIN_PASSWORD

  if (!fullName || !rawEmail || !password) {
    console.error('Uso: node scripts/createAdmin.js "Nome Completo" email@exemplo.com SenhaForte123')
    process.exit(1)
  }
  const email = rawEmail.trim().toLowerCase()
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('E-mail inválido.')
  if (fullName.trim().length < VALIDATION.FULL_NAME_MIN) throw new Error('Nome muito curto.')
  if (password.length < VALIDATION.PASSWORD_MIN) throw new Error(`A senha precisa ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`)

  await sequelize.sync()
  const existing = await User.findOne({ where: { email } })
  if (existing) {
    await existing.update({ isAdmin: true, isBlocked: false })
    console.log(`${email} já existia e agora é administrador (a senha NÃO foi alterada).`)
    return
  }

  await User.create({ fullName: fullName.trim(), email, password: await bcrypt.hash(password, 10), isAdmin: true })
  console.log(`Administrador criado: ${email}`)
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1 })
  .finally(() => sequelize.close())
