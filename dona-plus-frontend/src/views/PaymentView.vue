<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import ConfirmModal from '../components/ConfirmModal.vue'
import { useToast } from '../composables/useToast'
import { cancelOrderById, getOrderById } from '../services/paymentService'
import { useCartStore } from '../stores/cart'
import { formatCurrency, formatDateTime } from '../utils/format'

const route = useRoute()
const toast = useToast()
const cart = useCartStore()

const order = ref(null)
const error = ref('')
const loading = ref(true)
const copied = ref('')
const askCancel = ref(false)
const canceling = ref(false)
let timer = null
let alive = true

const pending = computed(() => order.value?.status === 'pending_payment')

async function load() {
  try {
    order.value = (await getOrderById(route.params.id)).data
    error.value = ''
  } catch (err) {
    // falha de rede durante o polling não derruba a tela se já temos o pedido
    if (!order.value) error.value = err.message
  } finally {
    loading.value = false
  }
  schedule()
}

// confere a cada 5 s enquanto aguarda o pagamento (o servidor confirma direto com o Mercado Pago)
function schedule() {
  clearTimeout(timer)
  if (alive && pending.value) timer = setTimeout(load, 5000)
}

onMounted(async () => {
  await load()
  cart.load()
})
onBeforeUnmount(() => { alive = false; clearTimeout(timer) })

async function copy(text, key) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = key
    setTimeout(() => { if (copied.value === key) copied.value = '' }, 2500)
  } catch {
    toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.')
  }
}

async function cancelOrder() {
  canceling.value = true
  try {
    order.value = (await cancelOrderById(order.value.id)).data
    await cart.load()
    toast.info('Pedido cancelado. Os itens voltaram para o seu carrinho.')
  } catch (err) {
    toast.error(err.message)
    await load()
  } finally {
    canceling.value = false
    askCancel.value = false
  }
}

const failMessage = computed(() => {
  if (order.value?.status === 'failed') return 'O pagamento não foi aprovado.'
  return 'O pedido foi cancelado ou o prazo de pagamento terminou.'
})
</script>

<template>
  <div class="container narrow">
    <div v-if="loading" class="state-box">Carregando pedido…</div>
    <div v-else-if="error" class="state-box" role="alert">
      {{ error }}
      <div><RouterLink :to="{ name: 'orders' }" class="btn btn-outline btn-sm">Meus pedidos</RouterLink></div>
    </div>

    <template v-else-if="order">
      <header class="page-head"><h1>Pedido #{{ order.id }}</h1></header>

      <!-- PAGO -->
      <section v-if="order.status === 'paid'" class="card box ok-box" role="status">
        <h2>Pagamento aprovado! 🎉</h2>
        <p>Obrigada pela compra. Total pago: <strong>{{ formatCurrency(order.total) }}</strong>
          <template v-if="order.paidAt"> em {{ formatDateTime(order.paidAt) }}</template>.</p>
        <RouterLink :to="{ name: 'orders' }" class="btn btn-primary">Ver meus pedidos</RouterLink>
      </section>

      <!-- REEMBOLSADO -->
      <section v-else-if="order.status === 'refunded'" class="card box">
        <h2>Pedido reembolsado</h2>
        <p>O valor foi devolvido. O prazo para aparecer na fatura ou conta depende do seu banco.</p>
      </section>

      <!-- FALHOU / CANCELADO -->
      <section v-else-if="!pending" class="card box bad-box" role="alert">
        <h2>{{ failMessage }}</h2>
        <p>Nenhum valor foi cobrado. Seus itens estão de volta no carrinho para você tentar de novo.</p>
        <RouterLink :to="{ name: 'cart' }" class="btn btn-primary">Voltar ao carrinho</RouterLink>
      </section>

      <!-- PIX -->
      <section v-else-if="order.paymentMethod === 'pix' && order.payment?.pix" class="card box">
        <h2>Pague com Pix</h2>
        <p>Abra o app do seu banco, escolha <strong>Pix → Ler QR Code</strong> ou use o “copia e cola”.</p>
        <img v-if="order.payment.pix.qrCodeBase64" class="qr" :src="`data:image/png;base64,${order.payment.pix.qrCodeBase64}`" alt="QR Code do Pix" />
        <label for="pixcode" class="lbl">Pix copia e cola</label>
        <div class="copyrow">
          <input id="pixcode" class="input" readonly :value="order.payment.pix.qrCode" @focus="$event.target.select()" />
          <button type="button" class="btn btn-dark btn-sm" @click="copy(order.payment.pix.qrCode, 'pix')">{{ copied === 'pix' ? 'Copiado!' : 'Copiar' }}</button>
        </div>
        <p class="hint">Valor: <strong>{{ formatCurrency(order.total) }}</strong>
          <template v-if="order.payment.expiresAt"> · Válido até {{ formatDateTime(order.payment.expiresAt) }}</template></p>
        <p class="wait" role="status">⏳ Aguardando o pagamento… esta tela atualiza sozinha.</p>
      </section>

      <!-- BOLETO -->
      <section v-else-if="order.paymentMethod === 'boleto' && order.payment?.boleto" class="card box">
        <h2>Boleto gerado</h2>
        <p>Pague em qualquer banco, lotérica ou app. A confirmação pode levar até 2 dias úteis.</p>
        <label for="linha" class="lbl">Linha digitável</label>
        <div class="copyrow">
          <input id="linha" class="input" readonly :value="order.payment.boleto.digitableLine" @focus="$event.target.select()" />
          <button type="button" class="btn btn-dark btn-sm" @click="copy(order.payment.boleto.digitableLine, 'bol')">{{ copied === 'bol' ? 'Copiado!' : 'Copiar' }}</button>
        </div>
        <p v-if="order.payment.boleto.ticketUrl"><a class="btn btn-primary" :href="order.payment.boleto.ticketUrl" target="_blank" rel="noopener noreferrer">Abrir / imprimir boleto</a></p>
        <p class="hint">Valor: <strong>{{ formatCurrency(order.total) }}</strong>
          <template v-if="order.payment.expiresAt"> · Vence em {{ formatDateTime(order.payment.expiresAt) }}</template></p>
        <p class="wait" role="status">⏳ Aguardando a compensação… esta tela atualiza sozinha.</p>
      </section>

      <!-- CARTÃO EM ANÁLISE / dados ainda não confirmados -->
      <section v-else class="card box" role="status">
        <h2>Confirmando seu pagamento…</h2>
        <p>Ainda estamos aguardando a resposta do Mercado Pago. Você não precisa pagar de novo: esta tela atualiza sozinha e o pedido aparece em “Meus pedidos”.</p>
      </section>

      <p v-if="pending" class="actions">
        <button type="button" class="btn btn-outline btn-sm" @click="askCancel = true">Cancelar pedido</button>
        <RouterLink :to="{ name: 'orders' }">Meus pedidos</RouterLink>
      </p>

      <ConfirmModal v-model="askCancel" title="Cancelar este pedido?" message="Os itens voltam para o seu carrinho. Se você já pagou, o pedido não será cancelado." confirm-text="Cancelar pedido" danger :busy="canceling" @confirm="cancelOrder" />
    </template>
  </div>
</template>

<style scoped>
.narrow { max-width: 640px; }
.box { text-align: center; }
.box h2 { margin-top: 0; }
.qr { width: 60%; max-width: 260px; height: auto; margin: 8px auto 14px; display: block; image-rendering: pixelated; background: #fff; padding: 8px; border: 1px solid var(--line); border-radius: 10px; }
.lbl { display: block; text-align: left; font-weight: 600; font-size: 90%; margin-bottom: 4px; }
.copyrow { display: flex; gap: 8px; }
.copyrow .input { flex: 1; min-width: 0; font-size: 80%; }
.hint { color: var(--muted); font-size: 90%; }
.wait { background: #f3f1ec; border-radius: 8px; padding: 10px 12px; margin-top: 14px; }
.ok-box { border-color: var(--ok); }
.bad-box { border-color: var(--danger); }
.actions { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
</style>
