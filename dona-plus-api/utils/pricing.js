const { STORE } = require('../config/constants')
const { toCents, fromCents } = require('./money')
const { httpError } = require('./httpError')

/**
 * Totais do carrinho/pedido (uma única fonte de verdade: o resumo do checkout e o
 * pedido gravado usam esta mesma função).
 *
 *  - frete: vem da região do CEP (shippingFee). Sem CEP ainda (shippingFee = null) o frete
 *    fica "pendente" (shippingPending). Grátis a partir de R$ 199 nos produtos (ANTES do cupom);
 *  - cupom BEMVINDA: 5% de desconto, só na primeira compra;
 *  - parcelas no cartão: parcela mínima de R$ 50, até 6x sem juros, calculado sobre o TOTAL FINAL.
 *
 * lines: [{ unitPrice, quantity }]
 */
function installmentsFor(totalCents) {
  const byMinimum = Math.floor(totalCents / toCents(STORE.MIN_INSTALLMENT_VALUE))
  return Math.min(STORE.MAX_INSTALLMENTS, Math.max(1, byMinimum))
}

function computeTotals({ lines, couponCode = null, isFirstPurchase = false, shippingFee = null }) {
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
  const shippingPending = hasItems && !freeShipping && shippingFee === null
  const shippingCents = !hasItems || freeShipping || shippingFee === null ? 0 : toCents(shippingFee)
  const totalCents = subtotalCents - discountCents + shippingCents
  const maxInstallments = installmentsFor(totalCents)
  const installmentOptions = Array.from({ length: maxInstallments }, (_, i) => ({
    installments: i + 1,
    value: fromCents(Math.round(totalCents / (i + 1)))
  }))

  return {
    subtotal: fromCents(subtotalCents),
    discount: fromCents(discountCents),
    shipping: fromCents(shippingCents),
    total: fromCents(totalCents),
    couponCode: appliedCoupon,
    freeShipping: hasItems && freeShipping,
    missingForFreeShipping: hasItems ? fromCents(Math.max(0, toCents(STORE.FREE_SHIPPING_MIN) - subtotalCents)) : 0,
    shippingPending,
    minInstallmentValue: STORE.MIN_INSTALLMENT_VALUE,
    maxInstallments,
    installmentOptions,
    installmentValue: installmentOptions[maxInstallments - 1].value
  }
}

module.exports = { computeTotals }
