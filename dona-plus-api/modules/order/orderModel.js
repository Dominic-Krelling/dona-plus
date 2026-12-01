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
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'pending_payment' },
  cpf: { type: DataTypes.STRING(11), allowNull: true },
  // --- pagamento (Mercado Pago)
  mpOrderId: { type: DataTypes.STRING(40), allowNull: true },
  mpPaymentId: { type: DataTypes.STRING(40), allowNull: true },
  paymentStatusDetail: { type: DataTypes.STRING(60), allowNull: true },
  pixQrCode: { type: DataTypes.TEXT, allowNull: true },
  pixQrCodeBase64: { type: DataTypes.TEXT('medium'), allowNull: true },
  ticketUrl: { type: DataTypes.STRING(500), allowNull: true },
  boletoDigitableLine: { type: DataTypes.STRING(120), allowNull: true },
  boletoBarcode: { type: DataTypes.STRING(120), allowNull: true },
  paymentExpiresAt: { type: DataTypes.DATE, allowNull: true },
  paidAt: { type: DataTypes.DATE, allowNull: true },
  // estoque reservado na compra e devolvido se o pagamento falhar/expirar (só uma vez)
  stockReleased: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  idempotencyKey: { type: DataTypes.STRING(36), allowNull: true }
}, {
  tableName: 'orders',
  indexes: [
    { name: 'idx_orders_user', fields: ['user_id'] },
    { name: 'idx_orders_mp', fields: ['mp_order_id'] },
    { name: 'idx_orders_status', fields: ['status'] }
  ]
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
