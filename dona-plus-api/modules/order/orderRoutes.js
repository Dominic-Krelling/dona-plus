const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { isAuthenticated } = require('../../middlewares/auth')
const { parseId } = require('../../utils/parseId')
const { checkoutValidator, couponValidator } = require('./orderValidator')
const service = require('./orderService')

router.use(isAuthenticated)

// POST (e não GET) porque leva o cupom no corpo
router.post('/summary', couponValidator, asyncHandler(async (req, res) =>
  success(res, await service.summary(req.user.id, req.body.couponCode, req.body.cep))))

router.post('/', checkoutValidator, asyncHandler(async (req, res) => {
  const order = await service.createOrder(req.user.id, {
    paymentMethod: req.body.paymentMethod,
    installments: req.body.installments ?? 1,
    cep: req.body.cep,
    street: req.body.street,
    number: req.body.number,
    complement: req.body.complement,
    neighborhood: req.body.neighborhood,
    city: req.body.city,
    couponCode: req.body.couponCode
  })
  return success(res, order, 'Pedido realizado com sucesso!', 201)
}))

router.get('/', asyncHandler(async (req, res) =>
  success(res, await service.listOrders(req.user.id, req.query))))

router.get('/:id', asyncHandler(async (req, res) =>
  success(res, await service.getOrder(req.user.id, parseId(req.params.id, 'pedido')))))

module.exports = router
