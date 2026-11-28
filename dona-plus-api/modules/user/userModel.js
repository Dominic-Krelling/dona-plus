const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  fullName: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: false },
  isAdmin: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  isBlocked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, { tableName: 'users' })

module.exports = User
