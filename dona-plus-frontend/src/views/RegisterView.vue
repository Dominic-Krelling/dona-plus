<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useToast } from '../composables/useToast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const form = reactive({ fullName: '', email: '', password: '', confirmPassword: '' })
const errors = ref({})
const error = ref('')
const loading = ref(false)

function validate() {
  const e = {}
  if (form.fullName.trim().length < 3) e.fullName = 'Informe seu nome completo.'
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Informe um e-mail válido.'
  if (form.password.length < 6) e.password = 'A senha deve ter pelo menos 6 caracteres.'
  if (form.confirmPassword !== form.password) e.confirmPassword = 'A confirmação não confere.'
  return e
}

async function submit() {
  error.value = ''
  errors.value = validate()
  if (Object.keys(errors.value).length) return

  loading.value = true
  try {
    await auth.register({ ...form, fullName: form.fullName.trim(), email: form.email.trim() })
    useToast().success('Cadastro realizado! Use o cupom BEMVINDA na primeira compra.')
    const r = String(route.query.redirect || '')
    router.push(r.startsWith('/') && !r.startsWith('//') ? r : '/')
  } catch (err) {
    error.value = err.message
    for (const item of err.errors || []) errors.value[item.field] = item.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="container auth">
    <form class="card" novalidate @submit.prevent="submit">
      <h1>Criar conta</h1>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="field"><label for="nome">Nome completo</label><input id="nome" v-model="form.fullName" class="input" :class="{ 'is-invalid': errors.fullName }" autocomplete="name" /><span v-if="errors.fullName" class="field-error">{{ errors.fullName }}</span></div>
      <div class="field"><label for="email">E-mail</label><input id="email" v-model="form.email" type="email" class="input" :class="{ 'is-invalid': errors.email }" autocomplete="email" /><span v-if="errors.email" class="field-error">{{ errors.email }}</span></div>
      <div class="field"><label for="senha">Senha</label><input id="senha" v-model="form.password" type="password" class="input" :class="{ 'is-invalid': errors.password }" autocomplete="new-password" /><span v-if="errors.password" class="field-error">{{ errors.password }}</span></div>
      <div class="field"><label for="conf">Confirmar senha</label><input id="conf" v-model="form.confirmPassword" type="password" class="input" :class="{ 'is-invalid': errors.confirmPassword }" autocomplete="new-password" /><span v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</span></div>
      <button type="submit" class="btn btn-primary btn-block" :disabled="loading">{{ loading ? 'Cadastrando…' : 'Cadastrar' }}</button>
      <p class="alt">Já tem conta? <RouterLink :to="{ name: 'login', query: route.query }">Entrar</RouterLink></p>
    </form>
  </div>
</template>

<style scoped>
.auth { width: 36%; padding-top: 3%; }
@media (max-width: 1100px) { .auth { width: 55%; } }
@media (max-width: 700px) { .auth { width: 88%; padding-top: 6%; } }
.alt { text-align: center; margin: 16px 0 0; }
</style>
