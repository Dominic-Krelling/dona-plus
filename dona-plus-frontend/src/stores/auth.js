import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { STORAGE_KEYS } from '../config/constants'
import * as authService from '../services/authService'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null')
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(STORAGE_KEYS.TOKEN))
  const user = ref(readUser())

  const isLoggedIn = computed(() => Boolean(token.value && user.value))
  const isAdmin = computed(() => Boolean(user.value?.isAdmin))

  function setSession(data) {
    token.value = data.token
    user.value = data.user
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.token)
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user))
  }

  function clearSession() {
    token.value = null
    user.value = null
    localStorage.removeItem(STORAGE_KEYS.TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER)
  }

  async function login(payload) {
    setSession((await authService.login(payload)).data)
  }

  async function register(payload) {
    setSession((await authService.register(payload)).data)
  }

  async function logout() {
    try { await authService.logout() } catch { /* o token é descartado de qualquer jeito */ }
    clearSession()
  }

  // o interceptor do Axios limpa o localStorage num 401; sincroniza o estado em memória
  function syncFromStorage() {
    token.value = localStorage.getItem(STORAGE_KEYS.TOKEN)
    user.value = readUser()
  }

  // O usuário salvo no navegador pode estar desatualizado (ex.: virou administrador depois do login).
  async function refreshUser() {
    if (!token.value) return
    try {
      const fresh = (await authService.me()).data
      if (!localStorage.getItem(STORAGE_KEYS.TOKEN)) return // sessão caiu (401) durante a chamada
      user.value = fresh
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(fresh))
    } catch { /* sem rede: mantém o que já estava */ }
  }

  return { token, user, refreshUser, isLoggedIn, isAdmin, login, register, logout, clearSession, syncFromStorage }
})
