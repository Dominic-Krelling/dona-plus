const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const service = require('./userService')

exports.register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.body
  const data = await service.register({ fullName, email, password })
  return success(res, data, 'Cadastro realizado com sucesso.', 201)
})

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body
  const data = await service.login({ email, password })
  return success(res, data, 'Login realizado com sucesso.')
})

// JWT é sem estado: o "logout" real é o cliente descartar o token.
exports.logout = asyncHandler(async (req, res) => success(res, null, 'Logout realizado.'))

exports.me = asyncHandler(async (req, res) => {
  const user = await service.getMe(req.user.id)
  return success(res, user)
})
