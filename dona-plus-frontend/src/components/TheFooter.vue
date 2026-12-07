<script setup>
import { ref } from 'vue'
import { subscribeNewsletter } from '../services/catalogService'
import { useToast } from '../composables/useToast'
import logo from '../assets/logo.png'

const email = ref('')
const consent = ref(false)
const sending = ref(false)
const error = ref('')

async function submit() {
  error.value = ''

  // RF13: valida e-mail e consentimento (a API valida de novo; aqui é só mais rápido)
  if (!/^\S+@\S+\.\S+$/.test(email.value.trim())) {
    error.value = 'Informe um e-mail válido.'
    return
  }
  if (!consent.value) {
    error.value = 'Aceite receber nossas novidades para se cadastrar.'
    return
  }

  sending.value = true
  try {
    const res = await subscribeNewsletter({ email: email.value.trim(), consent: consent.value })
    useToast().success(res.message)
    email.value = ''
    consent.value = false
  } catch (err) {
    error.value = err.errors?.[0]?.message || err.message
  } finally {
    sending.value = false
  }
}

const institutional = [
  ['Quem somos', 'quem-somos'],
  ['Nossas lojas', 'nossas-lojas'],
  ['Trocas e devoluções', 'trocas-e-devolucoes'],
  ['Política de privacidade', 'politica-de-privacidade'],
  ['Termos de uso', 'termos-de-uso']
]
</script>

<template>
  <footer class="footer">
    <div class="container footer-grid">
      <div>
        <img :src="logo" alt="Dona Plus" class="footer-logo" width="420" height="549" />
        <p class="footer-text">Moda feminina e plus size para você vestir a sua melhor versão.</p>
        <div class="footer-social" aria-label="Redes sociais">
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">Facebook</a>
          <a href="https://wa.me/5547997822660" target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
      </div>

      <nav aria-label="Institucional">
        <h3>Institucional</h3>
        <ul>
          <li v-for="[label, page] in institutional" :key="page">
            <RouterLink :to="{ name: 'institutional', params: { page } }">{{ label }}</RouterLink>
          </li>
        </ul>
      </nav>

      <nav aria-label="Atendimento">
        <h3>Atendimento</h3>
        <ul>
          <li><RouterLink :to="{ name: 'support' }">Central de ajuda</RouterLink></li>
          <li><RouterLink :to="{ name: 'support', hash: '#contato' }">Fale conosco</RouterLink></li>
          <li><RouterLink :to="{ name: 'orders' }">Acompanhe seu pedido</RouterLink></li>
          <li><RouterLink :to="{ name: 'support', hash: '#faq' }">Perguntas frequentes</RouterLink></li>
        </ul>
      </nav>

      <form class="footer-news" novalidate @submit.prevent="submit">
        <h3>Receba nossas novidades</h3>
        <label for="news-email" class="sr-only">Seu e-mail</label>
        <input id="news-email" v-model="email" type="email" class="input" placeholder="Seu e-mail" autocomplete="email" />
        <label class="check">
          <input v-model="consent" type="checkbox" />
          <span>Aceito receber novidades e promoções da Dona Plus por e-mail.</span>
        </label>
        <p v-if="error" class="footer-error" role="alert">{{ error }}</p>
        <button type="submit" class="btn btn-primary" :disabled="sending">{{ sending ? 'Enviando…' : 'Cadastrar' }}</button>
      </form>
    </div>
    <p class="footer-copy">© {{ new Date().getFullYear() }} Dona Plus. Todos os direitos reservados.</p>
  </footer>
</template>

<style scoped>
.footer { background: var(--navy); color: #dfe3ee; padding: 3% 0 1%; margin-top: 0; width: 100%; }
.footer-grid { display: grid; grid-template-columns: 1.2fr 1fr 1fr 1.4fr; column-gap: 3%; row-gap: 0; }
.footer-grid > * { margin-bottom: 2%; }
.footer-logo { display: block; width: 38%; height: auto; }
.footer h3 { color: var(--gold); font-size: 105%; }
.footer ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.footer a { color: #dfe3ee; text-decoration: none; }
.footer a:hover { color: var(--gold); text-decoration: underline; }
.footer-text { margin: 4% 0; font-size: 92%; }
.footer-social { display: flex; gap: 4%; flex-wrap: wrap; }
.footer-news { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.footer-news .input { max-width: 100%; }
.footer-news .check { color: #dfe3ee; font-size: 85%; }
.footer-error { margin: 0; color: #ffb4b4; font-size: 88%; }
.footer-copy { text-align: center; font-size: 82%; margin: 2% 0 0; opacity: .75; }
@media (max-width: 860px) { .footer-grid { grid-template-columns: 1fr 1fr; } .footer-logo { width: 22%; } .footer { padding: 6% 0 2%; } .footer-grid > * { margin-bottom: 6%; } }
@media (max-width: 520px) { .footer-grid { grid-template-columns: 1fr; } .footer-logo { width: 34%; } }
</style>
