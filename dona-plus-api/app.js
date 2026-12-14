require('dotenv').config()

const express = require('express')
const cors = require('cors')
const path = require('path')
const logger = require('morgan')

const sequelize = require('./config/database')
require('./config/associations')

const errorHandler = require('./middlewares/errorHandler')
const { error } = require('./middlewares/apiResponse')

const userRoutes = require('./modules/user/userRoutes')
const categoryRoutes = require('./modules/category/categoryRoutes')
const productRoutes = require('./modules/product/productRoutes')
const favoriteRoutes = require('./modules/favorite/favoriteRoutes')
const cartRoutes = require('./modules/cart/cartRoutes')
const orderRoutes = require('./modules/order/orderRoutes')
const storeRoutes = require('./modules/store/storeRoutes')
const adminRoutes = require('./modules/admin/adminRoutes')
const paymentRoutes = require('./modules/payment/paymentRoutes')
const bannerRoutes = require('./modules/banner/bannerRoutes')

// garante o registro dos modelos antes do sync
require('./modules/order/orderModel')
require('./modules/store/newsletterModel')

const app = express()

// CORS_ORIGIN aceita vários endereços separados por vírgula (ex.: https://www.site.com,https://site.com).
// Para cada endereço, também aceitamos a versão com/sem "www" e http/https, para que o site funcione
// em qualquer dispositivo, não importa como o cliente digitou o endereço.
function expandOrigins(list) {
  const out = new Set()
  for (const raw of list) {
    out.add(raw)
    let u
    try { u = new URL(raw) } catch { continue }
    if (u.hostname === 'localhost' || /^[\d.]+$/.test(u.hostname)) continue
    const bare = u.hostname.replace(/^www\./, '')
    for (const proto of ['https:', 'http:']) {
      for (const host of [bare, `www.${bare}`]) out.add(`${proto}//${host}${u.port ? `:${u.port}` : ''}`)
    }
  }
  return [...out]
}
const allowedOrigins = expandOrigins(
  (process.env.CORS_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean)
)
app.use(cors({ origin: allowedOrigins }))
app.use(logger('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')))

app.get('/api/health', (req, res) => res.json({ success: true, message: 'Dona Plus API no ar.' }))

app.use('/api/auth', userRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/products', productRoutes)
app.use('/api/favorites', favoriteRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/banners', bannerRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api', storeRoutes)

app.use((req, res) => error(res, 'Rota não encontrada.', 404))
app.use(errorHandler)

sequelize
  .sync()
  .then(() => console.log('Banco de dados sincronizado.'))
  .then(async () => {
    // Railway: com ADMIN_EMAIL, ADMIN_NAME e ADMIN_PASSWORD definidos, garante o administrador ao iniciar.
    const { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD } = process.env
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return
    const r = await require('./utils/ensureAdmin')({ fullName: ADMIN_NAME || 'Administradora Dona Plus', email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
    console.log(r.created ? `Administrador criado: ${r.email}` : `Administrador garantido: ${r.email}`)
  })
  .catch((err) => console.error('Erro ao sincronizar o banco:', err))

module.exports = app
