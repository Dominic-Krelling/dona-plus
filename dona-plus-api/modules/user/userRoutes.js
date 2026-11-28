const router = require('express').Router()
const ctrl = require('./userController')
const { registerValidator, loginValidator } = require('./userValidator')
const { isAuthenticated } = require('../../middlewares/auth')

router.post('/register', registerValidator, ctrl.register)
router.post('/login', loginValidator, ctrl.login)
router.post('/logout', ctrl.logout)
router.get('/me', isAuthenticated, ctrl.me)

module.exports = router
