const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const CartItem = sequelize.define('CartItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  productId: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 }
}, {
  tableName: 'cart_items',
  indexes: [{ name: 'uq_cart_user_product', unique: true, fields: ['user_id', 'product_id'] }]
})

module.exports = CartItem
