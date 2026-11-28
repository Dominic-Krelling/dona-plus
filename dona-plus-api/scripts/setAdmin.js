// Uso (dentro de dona-plus-api):  node scripts/setAdmin.js email@exemplo.com [off]
require('dotenv').config()
const sequelize = require('../config/database')
const User = require('../modules/user/userModel')

async function main() {
  const [email, flag] = process.argv.slice(2)

  if (!email) {
    console.error('Uso: node scripts/setAdmin.js <email> [off]')
    process.exit(1)
  }

  const user = await User.findOne({ where: { email } })
  if (!user) {
    console.error(`Usuário com e-mail "${email}" não encontrado.`)
    process.exit(1)
  }

  const makeAdmin = flag !== 'off'
  await user.update({ isAdmin: makeAdmin })
  console.log(`${email} ${makeAdmin ? 'agora é administrador' : 'deixou de ser administrador'}.`)
}

main()
  .catch((err) => { console.error(err.message); process.exitCode = 1 })
  .finally(() => sequelize.close())
