<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToast } from '../composables/useToast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({ email: '', password: '' })
const error = ref('')
const loading = ref(false)

// só aceita redirecionamento interno (evita "open redirect" para outro site)
function safeRedirect() {
  const r = String(route.query.redirect || '')
  return r.startsWith('/') && !r.startsWith('//') ? r : '/'
}

async function submit() {
  error.value = ''
  if (!form.email.trim() || !form.password) {
    error.value = 'Informe e-mail e senha.'
    return
  }

  loading.value = true
  try {
    await auth.login({ email: form.email.trim(), password: form.password })
    useToast().success('Bem-vinda de volta!')
    router.push(safeRedirect())
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="container auth">
    <form class="card" novalidate @submit.prevent="submit">
      <h1>Entrar</h1>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="field"><label for="email">E-mail</label><input id="email" v-model="form.email" type="email" class="input" autocomplete="email" /></div>
      <div class="field"><label for="senha">Senha</label><input id="senha" v-model="form.password" type="password" class="input" autocomplete="current-password" /></div>
      <button type="submit" class="btn btn-primary btn-block" :disabled="loading">{{ loading ? 'Entrando…' : 'Entrar' }}</button>
      <p class="alt">Ainda não tem conta? <RouterLink :to="{ name: 'register', query: route.query }">Cadastre-se</RouterLink></p>
    </form>
  </div>
</template>

<style scoped>
.auth { width: 36%; padding-top: 3%; }
@media (max-width: 1100px) { .auth { width: 55%; } }
@media (max-width: 700px) { .auth { width: 88%; padding-top: 6%; } }
.alt { text-align: center; margin: 16px 0 0; }
</style>
