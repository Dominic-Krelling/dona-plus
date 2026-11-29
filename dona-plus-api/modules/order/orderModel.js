const { DataTypes } = require('sequelize')
const sequelize = require('../../config/database')

const Order = sequelize.define('Order', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discount: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  shipping: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
  total: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  couponCode: { type: DataTypes.STRING(30), allowNull: true },
  paymentMethod: { type: DataTypes.ENUM('pix', 'credit_card', 'boleto'), allowNull: false },
  installments: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  address: { type: DataTypes.STRING(300), allowNull: false },
  cep: { type: DataTypes.STRING(8), allowNull: true },
  shippingUf: { type: DataTypes.STRING(2), allowNull: true },
  shippingRegion: { type: DataTypes.STRING(20), allowNull: true },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'confirmed' }
}, {
  tableName: 'orders',
  indexes: [{ name: 'idx_orders_user', fields: ['user_id'] }]
})

const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  orderId: { type: DataTypes.INTEGER, allowNull: false },
  productId: { type: DataTypes.INTEGER, allowNull: true },
  // "foto" do produto no momento da compra: o histórico não muda se o produto mudar
  productName: { type: DataTypes.STRING(150), allowNull: false },
  productImage: { type: DataTypes.STRING(500), allowNull: true },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'order_items' })

module.exports = { Order, OrderItem }
