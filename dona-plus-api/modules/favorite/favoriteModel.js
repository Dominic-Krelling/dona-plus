const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const Favorite = sequelize.define('Favorite', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  productId: { type: DataTypes.INTEGER, allowNull: false }
}, {
  tableName: 'favorites',
  indexes: [{ name: 'uq_favorite_user_product', unique: true, fields: ['user_id', 'product_id'] }]
})

module.exports = Favorite
