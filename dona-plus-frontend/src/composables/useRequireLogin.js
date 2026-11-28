import router from '../router'
import { useAuthStore } from '../stores/auth'
import { useToast } from './useToast'
import { MESSAGES } from '../config/constants'

// Ações que exigem conta (favoritar, carrinho). Visitante é levado ao login e volta depois.
export function requireLogin() {
  const auth = useAuthStore()
  if (auth.isLoggedIn) return true

  useToast().info(MESSAGES.LOGIN_REQUIRED)
  router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
  return false
}
