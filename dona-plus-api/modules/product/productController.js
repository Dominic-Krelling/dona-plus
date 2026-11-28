const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const { parseId } = require('../../utils/parseId')
const service = require('./productService')

const userIdOf = (req) => req.user?.id ?? null

exports.list = asyncHandler(async (req, res) =>
  success(res, await service.list(req.query, userIdOf(req))))

exports.listNew = asyncHandler(async (req, res) =>
  success(res, await service.listNew(userIdOf(req))))

exports.listBestSellers = asyncHandler(async (req, res) =>
  success(res, await service.listBestSellers(userIdOf(req))))

exports.getById = asyncHandler(async (req, res) =>
  success(res, await service.getById(parseId(req.params.id, 'produto'), userIdOf(req))))
