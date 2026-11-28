const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const service = require('./favoriteService')

router.use(isAuthenticated)

router.get('/', asyncHandler(async (req, res) => success(res, await service.list(req.user.id))))

router.post('/:productId/toggle', asyncHandler(async (req, res) => {
  const data = await service.toggle(req.user.id, parseId(req.params.productId, 'produto'))
  return success(res, data, data.isFavorite ? 'Adicionado aos favoritos.' : 'Removido dos favoritos.')
}))

module.exports = router
