// Popula categorias e produtos de exemplo (idempotente: pode rodar várias vezes).
// Uso (dentro de dona-plus-api):  npm run seed
// Admin opcional:  SEED_ADMIN_EMAIL=admin@donaplus.com SEED_ADMIN_PASSWORD=Admin123 npm run seed
require('dotenv').config()
const bcrypt = require('bcryptjs')
const sequelize = require('../config/database')
require('../config/associations')
const Category = require('../modules/category/categoryModel')
const Product = require('../modules/product/productModel')
const User = require('../modules/user/userModel')
require('../modules/favorite/favoriteModel')
require('../modules/cart/cartModel')
require('../modules/order/orderModel')
require('../modules/store/newsletterModel')
const { CATEGORIES } = require('../config/constants')

// [nome, categoria(slug), preço, preço anterior|null, plus size, vendidos, "dias desde o cadastro"]
const PRODUCTS = [
  ['Vestido Midi Floral', 'vestidos', 159.9, null, false, 4, 2],
  ['Vestido Longo Elegance', 'vestidos', 189.9, 239.9, false, 41, 60],
  ['Vestido Plus Wrap', 'vestidos', 179.9, null, true, 12, 5],
  ['Blusa de Linho Essencial', 'blusas', 89.9, null, false, 3, 1],
  ['Blusa Manga Bufante', 'blusas', 99.9, 119.9, false, 36, 70],
  ['Blusa Plus Cetim', 'blusas', 109.9, null, true, 9, 8],
  ['Camisa Social Feminina', 'blusas', 119.9, null, false, 2, 3],
  ['Calça Alfaiataria', 'calcas', 149.9, null, false, 5, 4],
  ['Calça Wide Leg Jeans', 'calcas', 169.9, 199.9, false, 52, 90],
  ['Calça Plus Flare', 'calcas', 159.9, null, true, 7, 12],
  ['Bolsa Tiracolo Couro', 'acessorios', 129.9, null, false, 6, 6],
  ['Lenço de Seda Estampado', 'acessorios', 49.9, null, false, 15, 45],
  ['Colar Dourado Delicado', 'acessorios', 59.9, 74.9, false, 28, 80],
  ['Cinto Trançado', 'acessorios', 39.9, null, false, 1, 0]
]

async function main() {
  await sequelize.sync()

  const bySlug = {}
  for (const c of CATEGORIES) {
    const [category] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c })
    bySlug[c.slug] = category
  }

  let created = 0
  for (const [name, slug, price, originalPrice, isPlusSize, soldCount, days] of PRODUCTS) {
    const createdAt = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    const [, isNew] = await Product.findOrCreate({
      where: { name },
      defaults: {
        name, price, originalPrice, isPlusSize, soldCount, createdAt,
        categoryId: bySlug[slug].id,
        description: `${name}. Tecido confortável e caimento que valoriza. Peça da coleção Dona Plus.`
      }
    })
    if (isNew) created++
  }
  console.log(`Categorias: ${CATEGORIES.length}. Produtos novos: ${created}.`)

  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env
  if (email && password) {
    const [admin, isNew] = await User.findOrCreate({
      where: { email },
      defaults: { fullName: 'Administradora Dona Plus', email, password: await bcrypt.hash(password, 10), isAdmin: true }
    })
    if (!isNew && !admin.isAdmin) await admin.update({ isAdmin: true })
    console.log(`Administradora: ${email}`)
  }
}

main()
  .catch((err) => { console.error(err); process.exitCode = 1 })
  .finally(() => sequelize.close())
