const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const { addValidator, quantityValidator } = require('./cartValidator')
const service = require('./cartService')

router.use(isAuthenticated)

router.get('/', asyncHandler(async (req, res) => success(res, await service.getCart(req.user.id))))

router.post('/items', addValidator, asyncHandler(async (req, res) => {
  const cart = await service.addItem(req.user.id, req.body.productId, req.body.quantity ?? 1)
  return success(res, cart, 'Produto adicionado ao carrinho.', 201)
}))

router.patch('/items/:itemId', quantityValidator, asyncHandler(async (req, res) => {
  const cart = await service.setQuantity(req.user.id, parseId(req.params.itemId, 'item'), req.body.quantity)
  return success(res, cart)
}))

router.delete('/items/:itemId', asyncHandler(async (req, res) => {
  const cart = await service.removeItem(req.user.id, parseId(req.params.itemId, 'item'))
  return success(res, cart, 'Produto removido do carrinho.')
}))

module.exports = router
