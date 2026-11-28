const CartItem = require('./cartModel')
const Product = require('../product/productModel')
const { categoryInclude } = require('../product/productService')
const { toProductDTO } = require('../product/productDTO')
const { computeTotals } = require('../../utils/pricing')
const { httpError } = require('../../utils/httpError')
const { toCents, fromCents } = require('../../utils/money')
const { CART } = require('../../config/constants')

// Carrinho completo: itens + totais (RF07 e base do resumo do checkout)
async function getCart(userId, { transaction } = {}) {
  const rows = await CartItem.findAll({ where: { userId }, order: [['id', 'ASC']], transaction })
  const products = rows.length
    ? await Product.findAll({ where: { id: rows.map((r) => r.productId) }, include: [categoryInclude], transaction })
    : []
  const byId = new Map(products.map((p) => [p.id, p]))

  // item cujo produto foi desativado/removido some do carrinho
  const items = rows
    .map((row) => ({ row, product: byId.get(row.productId) }))
    .filter(({ product }) => product && product.isActive)
    .map(({ row, product }) => {
      const dto = toProductDTO(product)
      return {
        id: row.id,
        productId: product.id,
        quantity: row.quantity,
        product: dto,
        lineTotal: fromCents(toCents(dto.price) * row.quantity),
        available: product.stock >= row.quantity
      }
    })

  return {
    items,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    totals: computeTotals({
      lines: items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity }))
    })
  }
}

async function addItem(userId, productId, quantity = 1) {
  const product = await Product.findOne({ where: { id: productId, isActive: true } })
  if (!product) throw httpError('Produto não encontrado.', 404)

  const existing = await CartItem.findOne({ where: { userId, productId } })
  const target = (existing?.quantity ?? 0) + quantity
  assertQuantity(target, product)

  if (existing) {
    await existing.update({ quantity: target })
  } else {
    try {
      await CartItem.create({ userId, productId, quantity })
    } catch (err) {
      if (err.name !== 'SequelizeUniqueConstraintError') throw err
      // duas requisições simultâneas: a outra criou primeiro; soma por cima
      const again = await CartItem.findOne({ where: { userId, productId } })
      await again.update({ quantity: Math.min(again.quantity + quantity, CART.MAX_QUANTITY_PER_ITEM) })
    }
  }

  return getCart(userId)
}

async function setQuantity(userId, itemId, quantity) {
  const item = await CartItem.findOne({ where: { id: itemId, userId } })
  if (!item) throw httpError('Item não encontrado no carrinho.', 404)

  const product = await Product.findOne({ where: { id: item.productId, isActive: true } })
  if (!product) throw httpError('Produto não está mais disponível.', 409)

  assertQuantity(quantity, product)
  await item.update({ quantity })

  return getCart(userId)
}

async function removeItem(userId, itemId) {
  const item = await CartItem.findOne({ where: { id: itemId, userId } })
  if (!item) throw httpError('Item não encontrado no carrinho.', 404)
  await item.destroy()
  return getCart(userId)
}

async function clear(userId, { transaction } = {}) {
  await CartItem.destroy({ where: { userId }, transaction })
}

function assertQuantity(quantity, product) {
  if (quantity > CART.MAX_QUANTITY_PER_ITEM) {
    throw httpError(`Máximo de ${CART.MAX_QUANTITY_PER_ITEM} unidades por produto.`, 409)
  }
  if (quantity > product.stock) {
    throw httpError(`Estoque insuficiente. Disponível: ${product.stock}.`, 409)
  }
}

module.exports = { getCart, addItem, setQuantity, removeItem, clear }
