const router = require('express').Router()
const ctrl = require('./productController')
const { optionalAuth } = require('../../middlewares/auth')

router.use(optionalAuth)

router.get('/', ctrl.list)
// rotas fixas ANTES de /:id, senão "new" seria lido como id
router.get('/new', ctrl.listNew)
router.get('/best-sellers', ctrl.listBestSellers)
router.get('/:id', ctrl.getById)

module.exports = router
