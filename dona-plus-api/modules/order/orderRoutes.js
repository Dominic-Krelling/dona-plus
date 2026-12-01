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
  const result = await service.createOrder(req.user.id, {
    paymentMethod: req.body.paymentMethod,
    installments: req.body.installments ?? 1,
    cep: req.body.cep,
    street: req.body.street,
    number: req.body.number,
    complement: req.body.complement,
    neighborhood: req.body.neighborhood,
    city: req.body.city,
    couponCode: req.body.couponCode,
    cpf: req.body.cpf,
    cardToken: req.body.cardToken,
    cardBrand: req.body.cardBrand
  })
  return success(res, result.order,
    result.uncertain
      ? 'Pedido registrado. Ainda estamos confirmando o pagamento com o Mercado Pago.'
      : 'Pedido criado!', 201)
}))

router.get('/', asyncHandler(async (req, res) =>
  success(res, await service.listOrders(req.user.id, req.query))))

router.get('/:id', asyncHandler(async (req, res) =>
  success(res, await service.getOrder(req.user.id, parseId(req.params.id, 'pedido')))))

router.post('/:id/cancel', asyncHandler(async (req, res) =>
  success(res, await service.cancelOrder(req.user.id, parseId(req.params.id, 'pedido')), 'Pedido cancelado.')))

module.exports = router
