const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const service = require('./bannerService')

// Público: banners ativos da área inicial
router.get('/', asyncHandler(async (req, res) => success(res, await service.listPublic())))

module.exports = router
