<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { PAYMENT_METHODS } from '../config/constants'
import { useAsyncData } from '../composables/useAsyncData'
import { useToast } from '../composables/useToast'
import { createOrder, getOrderSummary } from '../services/shopService'
import { useCartStore } from '../stores/cart'
import { formatCurrency } from '../utils/format'

const router = useRouter()
const cart = useCartStore()

const address = ref('')
const paymentMethod = ref('pix')
const installments = ref(1)
const couponInput = ref('')
const appliedCoupon = ref('')
const couponError = ref('')
const formError = ref('')
const fieldErrors = ref({})
const placing = ref(false)

const summary = useAsyncData(async (coupon) => (await getOrderSummary(coupon || undefined)).data, null)

const totals = computed(() => summary.data.value?.totals)
const installmentOptions = computed(() => Array.from({ length: totals.value?.maxInstallments ?? 6 }, (_, i) => i + 1))

async function loadSummary() {
  couponError.value = ''
  await summary.load(appliedCoupon.value)

  // cupom recusado pela API (inválido ou já usado): remove e mostra o motivo
  if (summary.error.value && appliedCoupon.value) {
    couponError.value = summary.error.value
    appliedCoupon.value = ''
    await summary.load('')
  }
}

onMounted(loadSummary)

watch(paymentMethod, (method) => { if (method !== 'credit_card') installments.value = 1 })

async function applyCoupon() {
  const code = couponInput.value.trim().toUpperCase()
  if (!code) return
  appliedCoupon.value = code
  await loadSummary()
  if (!couponError.value) {
    useToast().success('Cupom aplicado!')
    couponInput.value = ''
  }
}

async function removeCoupon() {
  appliedCoupon.value = ''
  await loadSummary()
}

async function placeOrder() {
  formError.value = ''
  fieldErrors.value = {}

  if (address.value.trim().length < 10) {
    fieldErrors.value = { address: 'Informe o endereço completo (rua, número, bairro, cidade).' }
    return
  }

  placing.value = true
  try {
    await createOrder({
      paymentMethod: paymentMethod.value,
      installments: installments.value,
      address: address.value.trim(),
      couponCode: appliedCoupon.value || undefined
    })
    await cart.load()
    useToast().success('Pedido realizado com sucesso! Obrigada pela compra.')
    router.push({ name: 'orders' })
  } catch (err) {
    formError.value = err.message
    for (const e of err.errors || []) fieldErrors.value[e.field] = e.message
    await cart.load() // o estoque pode ter mudado
    await loadSummary()
  } finally {
    placing.value = false
  }
}
</script>

<template>
  <div class="container">
    <header class="page-head"><h1>Finalizar compra</h1><p>Revise seu pedido e escolha a forma de pagamento.</p></header>

    <div v-if="summary.loading.value && !summary.data.value" class="state-box">Carregando…</div>

    <div v-else-if="summary.data.value && !summary.data.value.items.length" class="state-box">
      <p>Seu carrinho está vazio.</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-primary">Ver produtos</RouterLink>
    </div>

    <div v-else-if="summary.error.value && !summary.data.value" class="state-box" role="alert">
      {{ summary.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="loadSummary">Tentar novamente</button></div>
    </div>

    <form v-else-if="summary.data.value" class="layout" novalidate @submit.prevent="placeOrder">
      <div class="col">
        <section class="card">
          <h2>1. Revise seu pedido</h2>
          <ul class="review">
            <li v-for="item in summary.data.value.items" :key="item.id">
              <span>{{ item.quantity }}× {{ item.product.name }}</span>
              <strong>{{ formatCurrency(item.lineTotal) }}</strong>
            </li>
          </ul>
          <RouterLink :to="{ name: 'cart' }">Alterar itens</RouterLink>
        </section>

        <section class="card">
          <h2>2. Endereço de entrega</h2>
          <div class="field">
            <label for="endereco">Endereço completo</label>
            <textarea id="endereco" v-model="address" class="input" :class="{ 'is-invalid': fieldErrors.address }" rows="3" maxlength="300" placeholder="Rua, número, complemento, bairro, cidade, CEP"></textarea>
            <span v-if="fieldErrors.address" class="field-error">{{ fieldErrors.address }}</span>
          </div>
        </section>

        <section class="card">
          <h2>3. Pagamento</h2>
          <fieldset class="pay">
            <legend class="sr-only">Forma de pagamento</legend>
            <label v-for="m in PAYMENT_METHODS" :key="m.value" class="pay-opt" :class="{ on: paymentMethod === m.value }">
              <input v-model="paymentMethod" type="radio" name="pgto" :value="m.value" />
              {{ m.label }}
            </label>
          </fieldset>

          <div v-if="paymentMethod === 'credit_card'" class="field" style="margin-top: 14px">
            <label for="parcelas">Parcelas</label>
            <select id="parcelas" v-model.number="installments" class="select">
              <option v-for="n in installmentOptions" :key="n" :value="n">
                {{ n }}x de {{ formatCurrency(totals.total / n) }} sem juros
              </option>
            </select>
          </div>
          <p class="hint">Este é um ambiente de demonstração: nenhum pagamento real é processado.</p>
        </section>
      </div>

      <aside class="card summary" aria-label="Resumo do pedido">
        <h2>Resumo</h2>

        <div v-if="summary.data.value.welcomeCouponAvailable || appliedCoupon" class="coupon">
          <template v-if="appliedCoupon">
            <p class="coupon-on">Cupom <strong>{{ appliedCoupon }}</strong> aplicado
              <button type="button" class="link-btn" @click="removeCoupon">remover</button></p>
          </template>
          <template v-else>
            <label for="cupom">Cupom de desconto</label>
            <div class="coupon-row">
              <input id="cupom" v-model="couponInput" class="input" placeholder="BEMVINDA" maxlength="30" @keydown.enter.prevent="applyCoupon" />
              <button type="button" class="btn btn-outline btn-sm" :disabled="!couponInput.trim() || summary.loading.value" @click="applyCoupon">Aplicar</button>
            </div>
          </template>
          <span v-if="couponError" class="field-error" role="alert">{{ couponError }}</span>
        </div>

        <dl>
          <div><dt>Subtotal</dt><dd>{{ formatCurrency(totals.subtotal) }}</dd></div>
          <div v-if="totals.discount > 0"><dt>Desconto ({{ totals.couponCode }})</dt><dd class="disc">− {{ formatCurrency(totals.discount) }}</dd></div>
          <div><dt>Frete</dt><dd>{{ totals.shipping === 0 ? 'Grátis' : formatCurrency(totals.shipping) }}</dd></div>
          <div class="total"><dt>Total</dt><dd>{{ formatCurrency(totals.total) }}</dd></div>
        </dl>

        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
        <button type="submit" class="btn btn-primary btn-block" :disabled="placing">{{ placing ? 'Processando…' : 'Confirmar pedido' }}</button>
      </aside>
    </form>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 24px; align-items: start; }
.col { display: grid; gap: 18px; }
h2 { font-size: 1.2rem; }
.review { list-style: none; padding: 0; margin: 0 0 10px; display: grid; gap: 8px; }
.review li { display: flex; justify-content: space-between; gap: 12px; }
.pay { border: 0; padding: 0; margin: 0; display: grid; gap: 10px; }
.pay-opt { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1.5px solid var(--line); border-radius: 10px; cursor: pointer; font-weight: 600; }
.pay-opt.on { border-color: var(--navy); background: #f3f1ec; }
.hint { color: var(--muted); font-size: .85rem; margin: 12px 0 0; }
.summary dl { margin: 12px 0; }
.summary dl div { display: flex; justify-content: space-between; padding: 6px 0; }
.summary dt { color: var(--muted); }
.summary dd { margin: 0; font-weight: 600; }
.summary .disc { color: var(--ok); }
.summary .total { border-top: 1px solid var(--line); margin-top: 6px; padding-top: 12px; font-size: 1.15rem; }
.summary .total dt { color: var(--navy); font-weight: 700; }
.coupon { margin-bottom: 8px; }
.coupon label { font-weight: 600; font-size: .9rem; }
.coupon-row { display: flex; gap: 8px; margin-top: 6px; }
.coupon-on { margin: 0; background: #eaf5ea; padding: 8px 12px; border-radius: 8px; }
.link-btn { background: transparent; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; margin-left: 6px; }
@media (max-width: 860px) { .layout { grid-template-columns: 1fr; } }
</style>
