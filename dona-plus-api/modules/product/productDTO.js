const { PRODUCT } = require('../../config/constants')

const DAY_MS = 24 * 60 * 60 * 1000

function toProductDTO(product, favoriteIds = null) {
  const p = product.toJSON ? product.toJSON() : product
  const price = Number(p.price)
  const originalPrice = p.originalPrice == null ? null : Number(p.originalPrice)
  const isPromotion = originalPrice !== null && originalPrice > price

  return {
    id: p.id,
    sku: p.sku || null,
    name: p.name,
    description: p.description,
    price,
    originalPrice: isPromotion ? originalPrice : null,
    isPromotion,
    discountPercent: isPromotion ? Math.round((1 - price / originalPrice) * 100) : 0,
    image: p.image,
    isPlusSize: Boolean(p.isPlusSize),
    stock: p.stock,
    soldCount: p.soldCount,
    isActive: Boolean(p.isActive),
    isNew: Date.now() - new Date(p.createdAt).getTime() <= PRODUCT.NEW_DAYS * DAY_MS,
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
    categoryId: p.categoryId,
    // null = visitante (não sabemos); true/false = usuário logado
    isFavorite: favoriteIds ? favoriteIds.has(p.id) : false,
    createdAt: p.createdAt
  }
}

module.exports = { toProductDTO }
