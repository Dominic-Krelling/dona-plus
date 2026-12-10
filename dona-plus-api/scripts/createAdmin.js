// Cria um administrador (ou promove, se o e-mail já existir).
// Uso (dentro de dona-plus-api):
//   node scripts/createAdmin.js "Nome Completo" email@exemplo.com SenhaForte123
// A senha também pode vir da variável ADMIN_PASSWORD.
require('dotenv').config()
const sequelize = require('../config/database')
const ensureAdmin = require('../utils/ensureAdmin')

async function main() {
  const [fullName, email, argPassword] = process.argv.slice(2)
  const password = argPassword || process.env.ADMIN_PASSWORD
  if (!fullName || !email || !password) {
    console.error('Uso: node scripts/createAdmin.js "Nome Completo" email@exemplo.com SenhaForte123')
    process.exit(1)
  }
  await sequelize.sync()
  const r = await ensureAdmin({ fullName, email, password })
  console.log(r.created ? `Administrador criado: ${r.email}` : `${r.email} já existia e agora é administrador (a senha NÃO foi alterada).`)
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1 })
  .finally(() => sequelize.close())
