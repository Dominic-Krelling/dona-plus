const { STORE } = require('../config/constants')
const { toCents, fromCents } = require('./money')
const { httpError } = require('./httpError')

/**
 * Totais do carrinho/pedido (uma única fonte de verdade: o resumo do checkout e o
 * pedido gravado usam esta mesma função).
 *
 *  - frete grátis a partir de R$ 199 no valor dos produtos (ANTES do cupom);
 *  - cupom BEMVINDA: 5% de desconto, só na primeira compra;
 *  - até 6x sem juros no cartão de crédito.
 *
 * lines: [{ unitPrice, quantity }]
 */
function computeTotals({ lines, couponCode = null, isFirstPurchase = false }) {
  const subtotalCents = lines.reduce((sum, line) => sum + toCents(line.unitPrice) * line.quantity, 0)

  let discountCents = 0
  let appliedCoupon = null

  if (couponCode) {
    const code = String(couponCode).trim().toUpperCase()

    if (code !== STORE.WELCOME_COUPON) {
      throw httpError('Cupom inválido.', 400)
    }

    if (!isFirstPurchase) {
      throw httpError('O cupom BEMVINDA vale apenas na primeira compra.', 409)
    }

    discountCents = Math.round((subtotalCents * STORE.WELCOME_DISCOUNT_PERCENT) / 100)
    appliedCoupon = code
  }

  const hasItems = lines.length > 0
  const freeShipping = subtotalCents >= toCents(STORE.FREE_SHIPPING_MIN)
  const shippingCents = !hasItems || freeShipping ? 0 : toCents(STORE.SHIPPING_FEE)
  const totalCents = subtotalCents - discountCents + shippingCents

  return {
    subtotal: fromCents(subtotalCents),
    discount: fromCents(discountCents),
    shipping: fromCents(shippingCents),
    total: fromCents(totalCents),
    couponCode: appliedCoupon,
    freeShipping: hasItems && freeShipping,
    missingForFreeShipping: hasItems ? fromCents(Math.max(0, toCents(STORE.FREE_SHIPPING_MIN) - subtotalCents)) : 0,
    maxInstallments: STORE.MAX_INSTALLMENTS,
    installmentValue: fromCents(Math.round(totalCents / STORE.MAX_INSTALLMENTS))
  }
}

module.exports = { computeTotals }
