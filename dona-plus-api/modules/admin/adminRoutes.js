const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated, isAdmin } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const { uploadProductImage, uploadBannerImage } = require('./uploadImage')
const service = require('./adminService')
const bannerService = require('../banner/bannerService')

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

// Banners da área inicial
router.get('/banners', asyncHandler(async (req, res) => success(res, await bannerService.listAdmin())))

router.post('/banners', uploadBannerImage, asyncHandler(async (req, res) =>
  success(res, await bannerService.create(req.body, req.file), 'Banner cadastrado.', 201)))

router.put('/banners/:id', uploadBannerImage, asyncHandler(async (req, res) =>
  success(res, await bannerService.update(parseId(req.params.id, 'banner'), req.body, req.file), 'Banner atualizado.')))

router.delete('/banners/:id', asyncHandler(async (req, res) => {
  await bannerService.remove(parseId(req.params.id, 'banner'))
  return success(res, null, 'Banner removido.')
}))

module.exports = router
