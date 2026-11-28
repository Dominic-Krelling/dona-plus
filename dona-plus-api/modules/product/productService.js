const { Op } = require('sequelize')
const Product = require('./productModel')
const Category = require('../category/categoryModel')
const Favorite = require('../favorite/favoriteModel')
const { toProductDTO } = require('./productDTO')
const { escapeLike } = require('../../utils/escapeLike')
const { httpError } = require('../../utils/httpError')
const { parsePagination } = require('../../utils/pagination')
const { PRODUCT, SEARCH } = require('../../config/constants')
const sequelize = require('../../config/database')

const categoryInclude = { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] }

const SORT_ORDER = {
  new: [['createdAt', 'DESC'], ['id', 'DESC']],
  best: [['soldCount', 'DESC'], ['id', 'DESC']],
  price_asc: [['price', 'ASC'], ['id', 'ASC']],
  price_desc: [['price', 'DESC'], ['id', 'DESC']]
}

async function favoriteIdsOf(userId, productIds) {
  if (!userId || productIds.length === 0) return userId ? new Set() : null

  const rows = await Favorite.findAll({
    where: { userId, productId: { [Op.in]: productIds } },
    attributes: ['productId']
  })

  return new Set(rows.map((r) => r.productId))
}

async function present(products, userId) {
  const favorites = await favoriteIdsOf(userId, products.map((p) => p.id))
  return products.map((p) => toProductDTO(p, favorites))
}

// RF03 catálogo + RF04 pesquisa + RF05 categorias + RF08 promoções + RF09/RF10 ordenações
async function list(query, userId) {
  const { page, limit } = parsePagination(query)
  const where = { isActive: true }

  const search = typeof query.search === 'string' ? query.search.trim() : ''
  if (search) {
    if (search.length < SEARCH.MIN_LENGTH) {
      throw httpError(`A busca deve ter pelo menos ${SEARCH.MIN_LENGTH} caracteres.`, 400)
    }
    if (search.length > SEARCH.MAX_LENGTH) {
      throw httpError(`A busca deve ter no máximo ${SEARCH.MAX_LENGTH} caracteres.`, 400)
    }
    where.name = { [Op.like]: `%${escapeLike(search)}%` }
  }

  if (query.category) {
    const category = await Category.findOne({ where: { slug: String(query.category) } })
    // categoria desconhecida → lista vazia (não é erro)
    where.categoryId = category ? category.id : 0
  }

  if (query.line !== undefined) {
    if (!PRODUCT.LINES.includes(query.line)) {
      throw httpError(`Linha inválida. Use: ${PRODUCT.LINES.join(', ')}.`, 400)
    }

    if (query.line === 'plus') {
      where.isPlusSize = true
    } else {
      const accessories = await Category.findOne({ where: { slug: PRODUCT.ACCESSORIES_SLUG } })
      if (accessories) where.categoryId = where.categoryId ?? { [Op.ne]: accessories.id }
    }
  }

  if (query.promo === 'true' || query.promo === '1') {
    where.originalPrice = { [Op.gt]: sequelize.col('Product.price') }
  }

  if (query.isNew === 'true' || query.isNew === '1') {
    where.createdAt = { [Op.gte]: new Date(Date.now() - PRODUCT.NEW_DAYS * 24 * 60 * 60 * 1000) }
  }

  const sort = query.sort ?? PRODUCT.DEFAULT_SORT
  if (!PRODUCT.SORTS.includes(sort)) {
    throw httpError(`Ordenação inválida. Use: ${PRODUCT.SORTS.join(', ')}.`, 400)
  }

  const { rows, count } = await Product.findAndCountAll({
    where,
    include: [categoryInclude],
    order: SORT_ORDER[sort],
    limit,
    offset: (page - 1) * limit
  })

  return {
    items: await present(rows, userId),
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.max(1, Math.ceil(count / limit)),
      hasMore: page * limit < count
    }
  }
}

// RF09 – Novidades: os mais recentes
async function listNew(userId, limit = 8) {
  const rows = await Product.findAll({
    where: { isActive: true },
    include: [categoryInclude],
    order: SORT_ORDER.new,
    limit
  })
  return present(rows, userId)
}

// RF10 – Mais vendidos (só entra quem já vendeu)
async function listBestSellers(userId, limit = 4) {
  const rows = await Product.findAll({
    where: { isActive: true, soldCount: { [Op.gt]: 0 } },
    include: [categoryInclude],
    order: SORT_ORDER.best,
    limit
  })
  return present(rows, userId)
}

async function getById(id, userId) {
  const product = await Product.findOne({
    where: { id, isActive: true },
    include: [categoryInclude]
  })
  if (!product) throw httpError('Produto não encontrado.', 404)
  return (await present([product], userId))[0]
}

module.exports = { list, listNew, listBestSellers, getById, present, categoryInclude }
