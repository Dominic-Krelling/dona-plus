<script setup>
import { MAX_QUANTITY } from '../config/constants'
import ProductImage from '../components/ProductImage.vue'
import { useCartStore } from '../stores/cart'
import { formatCurrency } from '../utils/format'

const cart = useCartStore()

function change(item, delta) {
  const next = item.quantity + delta
  if (next < 1 || next > MAX_QUANTITY) return
  cart.setQuantity(item.id, next)
}
</script>

<template>
  <div class="container">
    <header class="page-head"><h1>Carrinho</h1></header>

    <div v-if="cart.loading && !cart.items.length" class="state-box">Carregando carrinho…</div>

    <div v-else-if="!cart.items.length" class="state-box">
      <p>Seu carrinho está vazio.</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-primary">Continuar comprando</RouterLink>
    </div>

    <div v-else class="layout">
      <ul class="items">
        <li v-for="item in cart.items" :key="item.id" class="item card">
          <RouterLink :to="{ name: 'product', params: { id: item.productId } }" class="item-img">
            <ProductImage :image="item.product.image" :name="item.product.name" :id="item.productId" />
          </RouterLink>

          <div class="item-info">
            <RouterLink :to="{ name: 'product', params: { id: item.productId } }" class="item-name">{{ item.product.name }}</RouterLink>
            <p class="item-unit">
              {{ formatCurrency(item.product.price) }}
              <span v-if="item.product.isPromotion" class="price-old">{{ formatCurrency(item.product.originalPrice) }}</span>
            </p>
            <p v-if="!item.available" class="unavailable" role="alert">Estoque insuficiente para essa quantidade.</p>

            <div class="qty" role="group" :aria-label="`Quantidade de ${item.product.name}`">
              <button type="button" class="qty-btn" :disabled="cart.busy || item.quantity <= 1" aria-label="Diminuir quantidade" @click="change(item, -1)">−</button>
              <output :aria-label="`${item.quantity} unidades`">{{ item.quantity }}</output>
              <button type="button" class="qty-btn" :disabled="cart.busy || item.quantity >= MAX_QUANTITY" aria-label="Aumentar quantidade" @click="change(item, 1)">+</button>
            </div>
          </div>

          <div class="item-side">
            <strong>{{ formatCurrency(item.lineTotal) }}</strong>
            <button type="button" class="link-btn" :disabled="cart.busy" @click="cart.remove(item.id)">Remover</button>
          </div>
        </li>
      </ul>

      <aside class="summary card" aria-label="Resumo do pedido">
        <h2>Resumo</h2>
        <dl>
          <div><dt>Subtotal</dt><dd>{{ formatCurrency(cart.totals.subtotal) }}</dd></div>
          <div>
            <dt>Frete</dt>
            <dd>{{ cart.totals.freeShipping ? 'Grátis' : 'Calculado no checkout' }}</dd>
          </div>
          <div class="total"><dt>Total</dt><dd>{{ formatCurrency(cart.totals.total) }}<small v-if="cart.totals.shippingPending"> + frete</small></dd></div>
        </dl>
        <p v-if="cart.totals.missingForFreeShipping > 0" class="hint">
          Faltam {{ formatCurrency(cart.totals.missingForFreeShipping) }} para o frete grátis.
        </p>
        <p class="hint">
          <template v-if="cart.totals.maxInstallments > 1">
            ou até {{ cart.totals.maxInstallments }}x de {{ formatCurrency(cart.totals.installmentValue) }} sem juros
          </template>
          <template v-else>Parcelamento a partir de {{ formatCurrency(cart.totals.minInstallmentValue * 2) }}</template>
        </p>
        <RouterLink :to="{ name: 'checkout' }" class="btn btn-primary btn-block">Finalizar compra</RouterLink>
        <RouterLink :to="{ name: 'catalog' }" class="btn btn-outline btn-block" style="margin-top: 8px">Continuar comprando</RouterLink>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 28%; column-gap: 2.5%; align-items: start; }
.items { list-style: none; margin: 0; padding: 0; display: block; }
.items > li { margin-bottom: 2.5%; }
.item { display: grid; grid-template-columns: 14% minmax(0, 1fr) auto; column-gap: 3%; align-items: center; padding: 14px; }
.item-img { display: block; border-radius: 8px; overflow: hidden; }
.item-name { font-weight: 600; text-decoration: none; }
.item-unit { margin: 2px 0 10px; color: var(--muted); }
.unavailable { color: var(--danger); font-size: 88%; margin: 0 0 8px; }
.qty { display: inline-flex; align-items: center; border: 1.5px solid var(--line); border-radius: 999px; overflow: hidden; }
.qty output { min-width: 36px; text-align: center; font-weight: 700; }
.qty-btn { width: 40px; height: 40px; border: 0; background: transparent; font-size: 120%; cursor: pointer; }
.qty-btn:disabled { opacity: .35; cursor: not-allowed; }
.item-side { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.link-btn { background: transparent; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; }
.summary h2 { font-size: 130%; }
.summary dl { margin: 0 0 12px; }
.summary dl div { display: flex; justify-content: space-between; padding: 6px 0; }
.summary dt { color: var(--muted); }
.summary dd { margin: 0; font-weight: 600; }
.summary .total { border-top: 1px solid var(--line); margin-top: 6px; padding-top: 12px; font-size: 115%; }
.summary .total dt { color: var(--navy); font-weight: 700; }
.hint { color: var(--muted); font-size: 88%; margin: 0 0 12px; }
@media (max-width: 820px) { .layout { grid-template-columns: 1fr; } .summary { margin-top: 4%; } }
@media (max-width: 480px) { .item { grid-template-columns: 22% minmax(0, 1fr); } .item-side { grid-column: 1 / -1; flex-direction: row; justify-content: space-between; align-items: center; } }
</style>
