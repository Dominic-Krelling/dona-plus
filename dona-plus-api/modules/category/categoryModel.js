const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const Category = sequelize.define('Category', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(60), allowNull: false },
  slug: { type: DataTypes.STRING(60), allowNull: false, unique: true },
  description: { type: DataTypes.STRING(200), allowNull: true }
}, { tableName: 'categories' })

module.exports = Category
