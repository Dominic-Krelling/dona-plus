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
const Banner = require('../modules/banner/bannerModel')
require('../modules/favorite/favoriteModel')
require('../modules/cart/cartModel')
require('../modules/order/orderModel')
require('../modules/store/newsletterModel')
const { CATEGORIES } = require('../config/constants')
const { PRODUCTS, BANNERS } = require('./seedData')

async function main() {
  await sequelize.sync()

  const bySlug = {}
  for (const c of CATEGORIES) {
    const [category] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c })
    bySlug[c.slug] = category
  }

  let created = 0
  let updated = 0
  for (const p of PRODUCTS) {
    const createdAt = new Date(Date.now() - p.days * 24 * 60 * 60 * 1000)
    const [product, isNew] = await Product.findOrCreate({
      where: { name: p.name },
      defaults: {
        name: p.name, description: p.description, price: p.price, originalPrice: p.originalPrice,
        isPlusSize: p.isPlusSize, soldCount: p.soldCount, stock: p.stock, image: p.image, createdAt,
        categoryId: bySlug[p.category].id
      }
    })
    if (isNew) created++
    // produto de uma execução anterior (sem foto): só completa a foto; não mexe no que a admin editou
    else if (!product.image) { await product.update({ image: p.image }); updated++ }
  }
  console.log(`Categorias: ${CATEGORIES.length}. Produtos novos: ${created}. Fotos completadas: ${updated}.`)

  let bannersCreated = 0
  for (const b of BANNERS) {
    const [banner, isNew] = await Banner.findOrCreate({
      where: { title: b.title, highlight: b.highlight },
      defaults: {
        kicker: b.kicker, title: b.title, highlight: b.highlight, text: b.text,
        buttonText: b.buttonText, linkUrl: b.linkUrl, image: b.image, position: b.position
      }
    })
    if (isNew) bannersCreated++
    else if (!banner.image) await banner.update({ image: b.image })
  }
  console.log(`Banners novos: ${bannersCreated}.`)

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
