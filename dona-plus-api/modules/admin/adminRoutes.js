const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated, isAdmin } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const { uploadProductImage } = require('./uploadImage')
const service = require('./adminService')

// Guarda único: tudo em /admin exige login E ser administrador
router.use(isAuthenticated, isAdmin)

router.get('/products', asyncHandler(async (req, res) => success(res, await service.list(req.query))))

router.post('/products', uploadProductImage, asyncHandler(async (req, res) =>
  success(res, await service.create(req.body, req.file), 'Produto cadastrado.', 201)))

router.put('/products/:id', uploadProductImage, asyncHandler(async (req, res) =>
  success(res, await service.update(parseId(req.params.id, 'produto'), req.body, req.file), 'Produto atualizado.')))

router.delete('/products/:id', asyncHandler(async (req, res) => {
  await service.remove(parseId(req.params.id, 'produto'))
  return success(res, null, 'Produto removido.')
}))

module.exports = router
