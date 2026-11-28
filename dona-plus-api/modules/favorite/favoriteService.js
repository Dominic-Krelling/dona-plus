const Favorite = require('./favoriteModel')
const Product = require('../product/productModel')
const { present, categoryInclude } = require('../product/productService')
const { httpError } = require('../../utils/httpError')

async function list(userId) {
  const favorites = await Favorite.findAll({ where: { userId }, order: [['createdAt', 'DESC']] })
  if (favorites.length === 0) return []

  const products = await Product.findAll({
    where: { id: favorites.map((f) => f.productId), isActive: true },
    include: [categoryInclude]
  })
  const byId = new Map(products.map((p) => [p.id, p]))
  const ordered = favorites.map((f) => byId.get(f.productId)).filter(Boolean)

  return present(ordered, userId)
}

// Alterna: se já era favorito remove, senão adiciona. Devolve o estado final.
async function toggle(userId, productId) {
  const product = await Product.findOne({ where: { id: productId, isActive: true } })
  if (!product) throw httpError('Produto não encontrado.', 404)

  const existing = await Favorite.findOne({ where: { userId, productId } })

  if (existing) {
    await existing.destroy()
    return { productId, isFavorite: false }
  }

  try {
    await Favorite.create({ userId, productId })
  } catch (err) {
    // clique duplo simultâneo: o índice único barra a 2ª; o estado final é "favorito"
    if (err.name !== 'SequelizeUniqueConstraintError') throw err
  }

  return { productId, isFavorite: true }
}

module.exports = { list, toggle }
