const fs = require('fs')
const path = require('path')
const { Op } = require('sequelize')
const sequelize = require('../../config/database')
const Product = require('../product/productModel')
const Category = require('../category/categoryModel')
const Favorite = require('../favorite/favoriteModel')
const CartItem = require('../cart/cartModel')
const { OrderItem } = require('../order/orderModel')
const { toProductDTO } = require('../product/productDTO')
const { categoryInclude } = require('../product/productService')
const { escapeLike } = require('../../utils/escapeLike')
const { parsePagination } = require('../../utils/pagination')
const { parseMoney } = require('../../utils/money')
const { httpError } = require('../../utils/httpError')
const { VALIDATION, PRODUCT } = require('../../config/constants')
const { UPLOAD_ROOT } = require('./uploadImage')

const bool = (v) => v === true || v === 'true' || v === '1' || v === 1

function removeUploadedFile(imagePath) {
  // só apaga arquivos que SÃO uploads nossos (nunca uma URL externa nem caminho fora da pasta)
  if (!imagePath || !imagePath.startsWith('/uploads/products/')) return
  const file = path.join(UPLOAD_ROOT, 'products', path.basename(imagePath))
  fs.unlink(file, () => {})
}

// Valida e normaliza os campos (create exige todos; update só os enviados)
async function parseProductInput(body, { partial }) {
  const data = {}
  const errors = []
  const has = (k) => body[k] !== undefined

  if (!partial || has('name')) {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (name.length < VALIDATION.PRODUCT_NAME_MIN || name.length > VALIDATION.PRODUCT_NAME_MAX) {
      errors.push({ field: 'name', message: `O nome deve ter entre ${VALIDATION.PRODUCT_NAME_MIN} e ${VALIDATION.PRODUCT_NAME_MAX} caracteres.` })
    } else data.name = name
  }

  if (has('description')) {
    const d = String(body.description ?? '').trim()
    if (d.length > VALIDATION.PRODUCT_DESCRIPTION_MAX) {
      errors.push({ field: 'description', message: `A descrição aceita até ${VALIDATION.PRODUCT_DESCRIPTION_MAX} caracteres.` })
    } else data.description = d || null
  }

  if (!partial || has('price')) {
    const price = parseMoney(body.price)
    if (!(price > 0) || price > VALIDATION.PRICE_MAX) {
      errors.push({ field: 'price', message: 'Informe um preço maior que zero (ex.: 149,90).' })
    } else data.price = price
  }

  if (has('originalPrice')) {
    if (body.originalPrice === '' || body.originalPrice === null) {
      data.originalPrice = null
    } else {
      const op = parseMoney(body.originalPrice)
      if (!(op > 0) || op > VALIDATION.PRICE_MAX) {
        errors.push({ field: 'originalPrice', message: 'Preço anterior inválido.' })
      } else data.originalPrice = op
    }
  }

  if (!partial || has('categoryId')) {
    const id = Number(body.categoryId)
    const category = Number.isInteger(id) && id > 0 ? await Category.findByPk(id) : null
    if (!category) errors.push({ field: 'categoryId', message: 'Categoria inválida.' })
    else data.categoryId = category.id
  }

  if (has('stock')) {
    const stock = Number(body.stock)
    if (!Number.isInteger(stock) || stock < 0 || stock > VALIDATION.STOCK_MAX) {
      errors.push({ field: 'stock', message: 'Estoque deve ser um inteiro maior ou igual a zero.' })
    } else data.stock = stock
  }

  if (has('isPlusSize')) data.isPlusSize = bool(body.isPlusSize)
  if (has('isActive')) data.isActive = bool(body.isActive)

  if (has('imageUrl') && body.imageUrl !== '') {
    const url = String(body.imageUrl).trim()
    if (!/^https?:\/\/\S+$/i.test(url) || url.length > 500) {
      errors.push({ field: 'imageUrl', message: 'A URL da imagem deve começar com http:// ou https://.' })
    } else data.image = url
  }

  // preço anterior só faz sentido se for MAIOR que o preço de venda
  const finalPrice = data.price ?? body._currentPrice
  if (data.originalPrice != null && finalPrice != null && data.originalPrice <= finalPrice) {
    errors.push({ field: 'originalPrice', message: 'O preço anterior deve ser maior que o preço atual (ou deixe vazio).' })
  }

  if (errors.length) {
    const err = httpError('Dados inválidos.', 400)
    err.errors = errors
    throw err
  }

  return data
}

// RF12 – listagem administrativa: mostra TAMBÉM os produtos ocultos (inativos) e os sem estoque.
// Filtros: search (nome ou código), status=active|inactive, stock=out|in, category=<id>
async function list(query) {
  const { page, limit } = parsePagination(query)
  const where = {}

  const search = typeof query.search === 'string' ? query.search.trim() : ''
  if (search) {
    const like = `%${escapeLike(search)}%`
    where[Op.or] = [{ name: { [Op.like]: like } }, { sku: { [Op.like]: like } }]
  }

  if (query.status === 'active') where.isActive = true
  else if (query.status === 'inactive') where.isActive = false

  if (query.stock === 'out') where.stock = 0
  else if (query.stock === 'in') where.stock = { [Op.gt]: 0 }

  const categoryId = Number(query.category)
  if (Number.isInteger(categoryId) && categoryId > 0) where.categoryId = categoryId

  const [{ rows, count }, total, active, outOfStock] = await Promise.all([
    Product.findAndCountAll({
      where,
      include: [categoryInclude],
      order: [['id', 'DESC']],
      limit,
      offset: (page - 1) * limit
    }),
    Product.count(),
    Product.count({ where: { isActive: true } }),
    Product.count({ where: { stock: 0 } })
  ])

  return {
    items: rows.map((p) => toProductDTO(p)),
    // números gerais da loja (não mudam com os filtros)
    summary: { total, active, inactive: total - active, outOfStock },
    pagination: { page, limit, total: count, totalPages: Math.max(1, Math.ceil(count / limit)), hasMore: page * limit < count }
  }
}

async function create(body, file) {
  const data = await parseProductInput(body, { partial: false })
  if (file) data.image = `/uploads/products/${file.filename}`

  try {
    const product = await Product.create({ stock: PRODUCT.DEFAULT_STOCK, ...data })
    return toProductDTO(await Product.findByPk(product.id, { include: [categoryInclude] }))
  } catch (err) {
    if (file) removeUploadedFile(`/uploads/products/${file.filename}`)
    throw err
  }
}

async function update(id, body, file) {
  const product = await Product.findByPk(id)
  if (!product) {
    if (file) removeUploadedFile(`/uploads/products/${file.filename}`)
    throw httpError('Produto não encontrado.', 404)
  }

  let data
  try {
    data = await parseProductInput({ ...body, _currentPrice: Number(product.price) }, { partial: true })
  } catch (err) {
    if (file) removeUploadedFile(`/uploads/products/${file.filename}`)
    throw err
  }

  // preço novo sem preço anterior novo: confere contra o que já está salvo
  if (data.price != null && data.originalPrice === undefined && product.originalPrice != null
      && Number(product.originalPrice) <= data.price) {
    data.originalPrice = null
  }

  const oldImage = product.image
  if (file) data.image = `/uploads/products/${file.filename}`

  await product.update(data)
  if (data.image && data.image !== oldImage) removeUploadedFile(oldImage)

  return toProductDTO(await Product.findByPk(id, { include: [categoryInclude] }))
}

// Remove o produto e limpa favoritos/carrinhos; o histórico de pedidos mantém nome/preço
// (snapshot) e apenas perde o vínculo (product_id = NULL).
async function remove(id) {
  const product = await Product.findByPk(id)
  if (!product) throw httpError('Produto não encontrado.', 404)

  await sequelize.transaction(async (t) => {
    await Favorite.destroy({ where: { productId: id }, transaction: t })
    await CartItem.destroy({ where: { productId: id }, transaction: t })
    await OrderItem.update({ productId: null }, { where: { productId: id }, transaction: t })
    await product.destroy({ transaction: t })
  })

  removeUploadedFile(product.image)
}

module.exports = { list, create, update, remove }
