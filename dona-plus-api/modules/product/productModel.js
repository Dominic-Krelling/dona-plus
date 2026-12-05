const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')
const { PRODUCT } = require('../../config/constants')

const Product = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  // código do produto no sistema da loja (listagem de estoque); null nos produtos de demonstração
  sku: { type: DataTypes.STRING(30), allowNull: true, unique: true },
  name: { type: DataTypes.STRING(150), allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  // preço de venda atual
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  // preço anterior (RF08): se for maior que o preço, o produto está em promoção
  originalPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  image: { type: DataTypes.STRING(500), allowNull: true },
  categoryId: { type: DataTypes.INTEGER, allowNull: false },
  isPlusSize: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: PRODUCT.DEFAULT_STOCK },
  soldCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'products',
  indexes: [
    { name: 'idx_products_category', fields: ['category_id'] },
    { name: 'idx_products_sold', fields: ['sold_count'] }
  ]
})

module.exports = Product
