const { body } = require('express-validator')
const { handle } = require('../user/userValidator')
const { ORDER, STORE } = require('../../config/constants')

const checkoutValidator = [
  body('paymentMethod').isIn(ORDER.PAYMENT_METHODS)
    .withMessage(`Forma de pagamento inválida. Use: ${ORDER.PAYMENT_METHODS.join(', ')}.`),
  body('installments').optional().isInt({ min: 1, max: STORE.MAX_INSTALLMENTS })
    .withMessage(`Parcelas: de 1 a ${STORE.MAX_INSTALLMENTS}.`).toInt(),
  body('address').isString().trim().isLength({ min: 10, max: 300 })
    .withMessage('Informe o endereço de entrega (10 a 300 caracteres).'),
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 })
    .withMessage('Cupom inválido.'),
  handle
]

const couponValidator = [
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 })
    .withMessage('Cupom inválido.'),
  handle
]

module.exports = { checkoutValidator, couponValidator }
