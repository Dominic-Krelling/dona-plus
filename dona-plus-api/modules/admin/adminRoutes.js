const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated, isAdmin } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const { uploadProductImage, uploadBannerImage } = require('./uploadImage')
const service = require('./adminService')
const bannerService = require('../banner/bannerService')
const userService = require('./adminUserService')
const { body } = require('express-validator')
const { handle } = require('../user/userValidator')
const { VALIDATION } = require('../../config/constants')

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

// Usuários e administradores
router.get('/users', asyncHandler(async (req, res) => success(res, await userService.list(req.query))))

router.post('/users',
  [
    body('fullName').trim()
      .isLength({ min: VALIDATION.FULL_NAME_MIN, max: VALIDATION.FULL_NAME_MAX })
      .withMessage(`O nome deve ter entre ${VALIDATION.FULL_NAME_MIN} e ${VALIDATION.FULL_NAME_MAX} caracteres.`),
    body('email').trim().isEmail().withMessage('Informe um e-mail válido.').normalizeEmail(),
    body('password').isString().isLength({ min: VALIDATION.PASSWORD_MIN })
      .withMessage(`A senha deve ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`),
    handle
  ],
  asyncHandler(async (req, res) =>
    success(res, await userService.createAdmin(req.body), 'Administrador cadastrado.', 201)))

router.patch('/users/:id/admin',
  [body('isAdmin').isBoolean().withMessage('Informe isAdmin como verdadeiro ou falso.'), handle],
  asyncHandler(async (req, res) => {
    const makeAdmin = req.body.isAdmin === true || req.body.isAdmin === 'true'
    const user = await userService.setAdmin(req.user.id, parseId(req.params.id, 'usuário'), makeAdmin)
    return success(res, user, makeAdmin ? 'Agora é administrador.' : 'Acesso de administrador removido.')
  }))

module.exports = router
