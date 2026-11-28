const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const NewsletterSubscriber = sequelize.define('NewsletterSubscriber', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  email: { type: DataTypes.STRING(150), allowNull: false, unique: true },
  // consentimento explícito (LGPD) registrado junto com o e-mail
  consent: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false }
}, { tableName: 'newsletter_subscribers' })

module.exports = NewsletterSubscriber
