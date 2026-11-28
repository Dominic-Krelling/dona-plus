const router = require('express').Router()
const asyncHandler = require('../../middlewares/asyncHandler')
const { success } = require('../../middlewares/apiResponse')
const Category = require('./categoryModel')

// RF05 – Categorias
router.get('/', asyncHandler(async (req, res) => {
  const categories = await Category.findAll({
    attributes: ['id', 'name', 'slug', 'description'],
    order: [['id', 'ASC']]
  })
  return success(res, categories)
}))

module.exports = router
