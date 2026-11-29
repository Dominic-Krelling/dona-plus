const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

// Banner da área inicial (carrossel da home).
const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  kicker: { type: DataTypes.STRING(60), allowNull: true },        // "NOVA COLEÇÃO"
  title: { type: DataTypes.STRING(100), allowNull: false },       // "Vista a sua"
  highlight: { type: DataTypes.STRING(100), allowNull: true },    // "melhor versão" (destaque em outra cor)
  text: { type: DataTypes.STRING(200), allowNull: true },
  buttonText: { type: DataTypes.STRING(40), allowNull: true },
  linkUrl: { type: DataTypes.STRING(300), allowNull: true },      // "/produtos?isNew=true" ou https://...
  image: { type: DataTypes.STRING(500), allowNull: true },
  position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }, // menor aparece primeiro
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, {
  tableName: 'banners',
  indexes: [{ name: 'idx_banners_active_position', fields: ['is_active', 'position'] }]
})

module.exports = Banner
