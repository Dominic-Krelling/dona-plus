const { ORDER } = require('../../config/constants')

// Pedidos antigos ('confirmed') eram considerados pagos.
const normalizeStatus = (status) => (status === 'confirmed' ? ORDER.STATUS.PAID : status)

function toOrderDTO(order, items) {
  const status = normalizeStatus(order.status)
  const pending = status === ORDER.STATUS.PENDING

  return {
    id: order.id,
    status,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    shipping: Number(order.shipping),
    total: Number(order.total),
    couponCode: order.couponCode,
    paymentMethod: order.paymentMethod,
    installments: order.installments,
    installmentValue: Math.round((Number(order.total) / order.installments) * 100) / 100,
    address: order.address,
    cep: order.cep,
    shippingUf: order.shippingUf,
    shippingRegion: order.shippingRegion,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    paymentStatusDetail: order.paymentStatusDetail,
    // dados para pagar: só enquanto o pedido aguarda pagamento
    payment: pending
      ? {
          expiresAt: order.paymentExpiresAt,
          pix: order.paymentMethod === 'pix'
            ? { qrCode: order.pixQrCode, qrCodeBase64: order.pixQrCodeBase64 }
            : null,
          boleto: order.paymentMethod === 'boleto'
            ? { ticketUrl: order.ticketUrl, digitableLine: order.boletoDigitableLine, barcode: order.boletoBarcode }
            : null
        }
      : null,
    items: (items || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.productName,
      image: i.productImage,
      unitPrice: Number(i.unitPrice),
      quantity: i.quantity
    }))
  }
}

module.exports = { toOrderDTO, normalizeStatus }
