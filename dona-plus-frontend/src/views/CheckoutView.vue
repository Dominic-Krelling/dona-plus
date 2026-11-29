<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { PAYMENT_METHODS } from '../config/constants'
import { useAsyncData } from '../composables/useAsyncData'
import { useToast } from '../composables/useToast'
import { quoteShipping } from '../services/catalogService'
import { createOrder, getOrderSummary } from '../services/shopService'
import { useCartStore } from '../stores/cart'
import { formatCurrency } from '../utils/format'

const router = useRouter()
const cart = useCartStore()
const toast = useToast()

const form = reactive({ cep: '', street: '', number: '', complement: '', neighborhood: '', city: '' })
const paymentMethod = ref('pix')
const installments = ref(1)
const couponInput = ref('')
const appliedCoupon = ref('')
const couponError = ref('')
const formError = ref('')
const fieldErrors = ref({})
const placing = ref(false)

// frete pelo CEP
const quote = ref(null)
const cepError = ref('')
const quoting = ref(false)

const summary = useAsyncData(async (coupon, cep) => (await getOrderSummary(coupon || undefined, cep || undefined)).data, null)
const totals = computed(() => summary.data.value?.totals)
const installmentOptions = computed(() => totals.value?.installmentOptions ?? [{ installments: 1, value: totals.value?.total ?? 0 }])

async function loadSummary() {
  couponError.value = ''
  await summary.load(appliedCoupon.value, quote.value?.cep)

  // cupom recusado pela API (inválido ou já usado): remove e mostra o motivo
  if (summary.error.value && appliedCoupon.value) {
    couponError.value = summary.error.value
    appliedCoupon.value = ''
    await summary.load('', quote.value?.cep)
  }
}

onMounted(loadSummary)

// máscara 00000-000
function onCepInput(event) {
  const digits = event.target.value.replace(/\D/g, '').slice(0, 8)
  form.cep = digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
  event.target.value = form.cep
}

let quoteCall = 0
watch(() => form.cep, async (value) => {
  const digits = value.replace(/\D/g, '')
  const call = ++quoteCall
  cepError.value = ''
  if (fieldErrors.value.cep) fieldErrors.value = { ...fieldErrors.value, cep: undefined }

  if (digits.length < 8) {
    if (quote.value) { quote.value = null; await loadSummary() }
    return
  }

  quoting.value = true
  try {
    const res = await quoteShipping(digits)
    if (call !== quoteCall) return
    quote.value = res.data
    await loadSummary()
  } catch (err) {
    if (call !== quoteCall) return
    quote.value = null
    cepError.value = err.message
    await loadSummary()
  } finally {
    if (call === quoteCall) quoting.value = false
  }
})

// digitou num campo: some o erro daquele campo
watch(() => ({ ...form }), (now, before) => {
  for (const key of Object.keys(now)) {
    if (now[key] !== before[key] && fieldErrors.value[key]) fieldErrors.value = { ...fieldErrors.value, [key]: undefined }
  }
})

watch(paymentMethod, (method) => { if (method !== 'credit_card') installments.value = 1 })

// o total mudou (cupom, frete) e a parcela escolhida deixou de existir: ajusta para o máximo
watch(totals, (t) => {
  if (t && installments.value > t.maxInstallments) {
    installments.value = t.maxInstallments
    if (paymentMethod.value === 'credit_card') toast.info(`Parcelamento ajustado para ${t.maxInstallments}x neste total.`)
  }
})

async function applyCoupon() {
  const code = couponInput.value.trim().toUpperCase()
  if (!code) return
  appliedCoupon.value = code
  await loadSummary()
  if (!couponError.value) {
    toast.success('Cupom aplicado!')
    couponInput.value = ''
  }
}

async function removeCoupon() {
  appliedCoupon.value = ''
  await loadSummary()
}

function validate() {
  const e = {}
  if (!quote.value) e.cep = cepError.value || 'Informe o CEP de entrega.'
  if (form.street.trim().length < 3) e.street = 'Informe a rua.'
  if (!form.number.trim()) e.number = 'Informe o número.'
  if (form.neighborhood.trim().length < 2) e.neighborhood = 'Informe o bairro.'
  if (form.city.trim().length < 2) e.city = 'Informe a cidade.'
  return e
}

async function placeOrder() {
  formError.value = ''
  fieldErrors.value = validate()
  if (Object.keys(fieldErrors.value).length) return

  placing.value = true
  try {
    await createOrder({
      paymentMethod: paymentMethod.value,
      installments: installments.value,
      cep: quote.value.cep,
      street: form.street.trim(),
      number: form.number.trim(),
      complement: form.complement.trim() || undefined,
      neighborhood: form.neighborhood.trim(),
      city: form.city.trim(),
      couponCode: appliedCoupon.value || undefined
    })
    await cart.load()
    toast.success('Pedido realizado com sucesso! Obrigada pela compra.')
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
          <div class="field cep">
            <label for="cep">CEP</label>
            <input id="cep" :value="form.cep" class="input" :class="{ 'is-invalid': fieldErrors.cep || cepError }" inputmode="numeric" autocomplete="postal-code" placeholder="00000-000" maxlength="9" @input="onCepInput" />
            <span v-if="quoting" class="hint">Calculando frete…</span>
            <span v-else-if="cepError || fieldErrors.cep" class="field-error">{{ cepError || fieldErrors.cep }}</span>
            <span v-else-if="quote" class="ok">Entrega para {{ quote.uf }} ({{ quote.region }}) em {{ quote.minDays }} a {{ quote.maxDays }} dias úteis.</span>
          </div>
          <div class="row2">
            <div class="field"><label for="rua">Rua</label><input id="rua" v-model="form.street" class="input" :class="{ 'is-invalid': fieldErrors.street }" maxlength="120" autocomplete="address-line1" /><span v-if="fieldErrors.street" class="field-error">{{ fieldErrors.street }}</span></div>
            <div class="field num"><label for="numero">Número</label><input id="numero" v-model="form.number" class="input" :class="{ 'is-invalid': fieldErrors.number }" maxlength="10" /><span v-if="fieldErrors.number" class="field-error">{{ fieldErrors.number }}</span></div>
          </div>
          <div class="field"><label for="compl">Complemento (opcional)</label><input id="compl" v-model="form.complement" class="input" maxlength="60" placeholder="Apto, bloco…" /></div>
          <div class="row2">
            <div class="field"><label for="bairro">Bairro</label><input id="bairro" v-model="form.neighborhood" class="input" :class="{ 'is-invalid': fieldErrors.neighborhood }" maxlength="80" /><span v-if="fieldErrors.neighborhood" class="field-error">{{ fieldErrors.neighborhood }}</span></div>
            <div class="field"><label for="cidade">Cidade</label><input id="cidade" v-model="form.city" class="input" :class="{ 'is-invalid': fieldErrors.city }" maxlength="80" autocomplete="address-level2" /><span v-if="fieldErrors.city" class="field-error">{{ fieldErrors.city }}</span></div>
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
              <option v-for="o in installmentOptions" :key="o.installments" :value="o.installments">
                {{ o.installments === 1 ? 'À vista' : `${o.installments}x` }} de {{ formatCurrency(o.value) }}{{ o.installments > 1 ? ' sem juros' : '' }}
              </option>
            </select>
            <span class="hint">Parcela mínima de {{ formatCurrency(totals.minInstallmentValue) }}: o número de parcelas depende do total do pedido.</span>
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
          <div>
            <dt>Frete</dt>
            <dd>{{ totals.shippingPending ? 'Informe o CEP' : totals.shipping === 0 ? 'Grátis' : formatCurrency(totals.shipping) }}</dd>
          </div>
          <div class="total"><dt>Total</dt><dd>{{ formatCurrency(totals.total) }}<small v-if="totals.shippingPending"> + frete</small></dd></div>
        </dl>

        <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
        <button type="submit" class="btn btn-primary btn-block" :disabled="placing">{{ placing ? 'Processando…' : 'Confirmar pedido' }}</button>
      </aside>
    </form>
  </div>
</template>

<style scoped>
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 30%; column-gap: 2.5%; align-items: start; }
.col { display: block; }
.col > section { margin-bottom: 3%; }
h2 { font-size: 120%; }
.review { list-style: none; padding: 0; margin: 0 0 10px; display: grid; gap: 8px; }
.review li { display: flex; justify-content: space-between; gap: 12px; }
.pay { border: 0; padding: 0; margin: 0; display: grid; gap: 10px; }
.pay-opt { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1.5px solid var(--line); border-radius: 10px; cursor: pointer; font-weight: 600; }
.pay-opt.on { border-color: var(--navy); background: #f3f1ec; }
.hint { color: var(--muted); font-size: 85%; margin: 4px 0 0; }
.ok { color: var(--ok); font-size: 88%; }
.row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.row2 .num { max-width: 140px; }
.row2:has(.num) { grid-template-columns: 1fr 140px; }
.cep { max-width: 220px; }
@media (max-width: 520px) { .row2, .row2:has(.num) { grid-template-columns: 1fr; } .row2 .num { max-width: none; } }
.summary dl { margin: 12px 0; }
.summary dl div { display: flex; justify-content: space-between; padding: 6px 0; }
.summary dt { color: var(--muted); }
.summary dd { margin: 0; font-weight: 600; }
.summary .disc { color: var(--ok); }
.summary .total { border-top: 1px solid var(--line); margin-top: 6px; padding-top: 12px; font-size: 115%; }
.summary .total dt { color: var(--navy); font-weight: 700; }
.coupon { margin-bottom: 8px; }
.coupon label { font-weight: 600; font-size: 90%; }
.coupon-row { display: flex; gap: 8px; margin-top: 6px; }
.coupon-on { margin: 0; background: #eaf5ea; padding: 8px 12px; border-radius: 8px; }
.link-btn { background: transparent; border: 0; color: var(--danger); text-decoration: underline; cursor: pointer; font: inherit; margin-left: 6px; }
@media (max-width: 860px) { .layout { grid-template-columns: 1fr; } .summary { margin-top: 4%; } }
</style>
