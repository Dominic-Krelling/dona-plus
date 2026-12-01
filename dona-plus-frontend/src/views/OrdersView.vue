<script setup>
import { onMounted } from 'vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getOrders } from '../services/shopService'
import { formatCurrency, formatDateTime } from '../utils/format'
import { PAYMENT_METHODS } from '../config/constants'

const orders = useAsyncData(async () => (await getOrders({ limit: 20 })).data, null)
onMounted(() => orders.load())

const STATUS = {
  pending_payment: { label: 'Aguardando pagamento', cls: 'st-wait' },
  paid: { label: 'Pago', cls: 'st-ok' },
  failed: { label: 'Pagamento recusado', cls: 'st-bad' },
  canceled: { label: 'Cancelado', cls: 'st-bad' },
  refunded: { label: 'Reembolsado', cls: 'st-wait' }
}
const statusOf = (s) => STATUS[s] ?? { label: s, cls: 'st-wait' }

const methodLabel = (value) => PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value
</script>

<template>
  <div class="container">
    <header class="page-head"><h1>Meus pedidos</h1></header>

    <div v-if="orders.loading.value && !orders.data.value" class="state-box">Carregando pedidos…</div>
    <div v-else-if="orders.error.value" class="state-box" role="alert">
      {{ orders.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="orders.load()">Tentar novamente</button></div>
    </div>
    <div v-else-if="orders.data.value && !orders.data.value.items.length" class="state-box">
      <p>Você ainda não fez nenhum pedido.</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-primary">Começar a comprar</RouterLink>
    </div>

    <ul v-else-if="orders.data.value" class="orders">
      <li v-for="o in orders.data.value.items" :key="o.id" class="card">
        <header class="o-head">
          <div><strong>Pedido #{{ o.id }}</strong><span class="muted"> · {{ formatDateTime(o.createdAt) }}</span></div>
          <span class="badge" :class="statusOf(o.status).cls">{{ statusOf(o.status).label }}</span>
        </header>
        <ul class="o-items">
          <li v-for="i in o.items" :key="i.id"><span>{{ i.quantity }}× {{ i.name }}</span><span>{{ formatCurrency(i.unitPrice * i.quantity) }}</span></li>
        </ul>
        <p class="muted">
          {{ methodLabel(o.paymentMethod) }}<template v-if="o.installments > 1"> em {{ o.installments }}x de {{ formatCurrency(o.installmentValue) }}</template>
          · Entrega: {{ o.address }}
        </p>
        <p v-if="o.status === 'pending_payment'" class="o-pay">
          <RouterLink :to="{ name: 'payment', params: { id: o.id } }" class="btn btn-primary btn-sm">Ver como pagar</RouterLink>
        </p>
        <p class="o-total">
          <span v-if="o.discount > 0" class="muted">Desconto {{ o.couponCode }}: − {{ formatCurrency(o.discount) }} · </span>
          <span class="muted">Frete: {{ o.shipping === 0 ? 'grátis' : formatCurrency(o.shipping) }} · </span>
          <strong>Total {{ formatCurrency(o.total) }}</strong>
        </p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.orders { list-style: none; padding: 0; margin: 0; display: grid; gap: 16px; }
.o-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 10px; }
.o-items { list-style: none; padding: 0; margin: 0 0 10px; display: grid; gap: 6px; }
.o-items li { display: flex; justify-content: space-between; gap: 12px; }
.st-ok { background: #e3f3e4; color: var(--ok); }
.st-wait { background: #fff4d6; color: #8a6200; }
.st-bad { background: #fbe4e4; color: var(--danger); }
.o-pay { margin: 8px 0 0; }
.muted { color: var(--muted); font-size: 92%; }
.o-total { margin: 8px 0 0; text-align: right; }
</style>
