const { body } = require('express-validator')
const { handle } = require('../user/userValidator')
const { ORDER, STORE } = require('../../config/constants')
const { normalizeCep } = require('../../utils/cep')
const { isValidCpf } = require('../../utils/cpf')

const checkoutValidator = [
  body('paymentMethod').isIn(ORDER.PAYMENT_METHODS)
    .withMessage(`Forma de pagamento inválida. Use: ${ORDER.PAYMENT_METHODS.join(', ')}.`),
  body('installments').optional().isInt({ min: 1, max: STORE.MAX_INSTALLMENTS })
    .withMessage(`Parcelas: de 1 a ${STORE.MAX_INSTALLMENTS}.`).toInt(),
  body('cep').custom((v) => normalizeCep(v) !== null).withMessage('Informe um CEP válido com 8 números.'),
  body('street').isString().trim().isLength({ min: 3, max: 120 }).withMessage('Informe a rua (3 a 120 caracteres).'),
  body('number').isString().trim().isLength({ min: 1, max: 10 }).withMessage('Informe o número.'),
  body('complement').optional({ values: 'falsy' }).isString().trim().isLength({ max: 60 }).withMessage('Complemento: até 60 caracteres.'),
  body('neighborhood').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Informe o bairro.'),
  body('city').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Informe a cidade.'),
  body('cpf').custom((v) => isValidCpf(v)).withMessage('Informe um CPF válido.'),
  body('cardToken').if(body('paymentMethod').equals('credit_card')).isString().trim().isLength({ min: 8, max: 100 })
    .withMessage('Dados do cartão inválidos. Preencha o cartão novamente.'),
  body('cardBrand').if(body('paymentMethod').equals('credit_card')).isString().trim().matches(/^[a-z_]{2,30}$/)
    .withMessage('Bandeira do cartão não identificada.'),
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 })
    .withMessage('Cupom inválido.'),
  handle
]

const couponValidator = [
  body('cep').optional({ values: 'falsy' }).custom((v) => normalizeCep(v) !== null).withMessage('Informe um CEP válido com 8 números.'),
  body('couponCode').optional({ values: 'falsy' }).isString().trim().isLength({ max: 30 })
    .withMessage('Cupom inválido.'),
  handle
]

module.exports = { checkoutValidator, couponValidator }
