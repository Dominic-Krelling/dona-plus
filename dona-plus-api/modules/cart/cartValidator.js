const { body } = require('express-validator')
const { handle } = require('../user/userValidator')
const { CART } = require('../../config/constants')

const quantityRule = body('quantity')
  .isInt({ min: 1, max: CART.MAX_QUANTITY_PER_ITEM })
  .withMessage(`A quantidade deve ser um inteiro entre 1 e ${CART.MAX_QUANTITY_PER_ITEM}.`)
  .toInt()

const addValidator = [
  body('productId').isInt({ min: 1 }).withMessage('Produto inválido.').toInt(),
  body('quantity').optional().isInt({ min: 1, max: CART.MAX_QUANTITY_PER_ITEM })
    .withMessage(`A quantidade deve ser um inteiro entre 1 e ${CART.MAX_QUANTITY_PER_ITEM}.`).toInt(),
  handle
]

const quantityValidator = [quantityRule, handle]

module.exports = { addValidator, quantityValidator }
