const { body, validationResult } = require('express-validator')
const { VALIDATION } = require('../../config/constants')

function handle(req, res, next) {
  const errors = validationResult(req)
  if (errors.isEmpty()) return next()

  return res.status(400).json({
    success: false,
    message: 'Dados inválidos.',
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg }))
  })
}

const registerValidator = [
  body('fullName')
    .trim()
    .isLength({ min: VALIDATION.FULL_NAME_MIN, max: VALIDATION.FULL_NAME_MAX })
    .withMessage(`O nome deve ter entre ${VALIDATION.FULL_NAME_MIN} e ${VALIDATION.FULL_NAME_MAX} caracteres.`),
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.').normalizeEmail(),
  body('password')
    .isString()
    .isLength({ min: VALIDATION.PASSWORD_MIN })
    .withMessage(`A senha deve ter pelo menos ${VALIDATION.PASSWORD_MIN} caracteres.`),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('A confirmação de senha não confere.'),
  handle
]

const loginValidator = [
  body('email').trim().isEmail().withMessage('Informe um e-mail válido.').normalizeEmail(),
  body('password').isString().notEmpty().withMessage('Informe a senha.'),
  handle
]

module.exports = { registerValidator, loginValidator, handle }
