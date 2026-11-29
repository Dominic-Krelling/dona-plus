import axios from 'axios'
import router from '../router'
import { MESSAGES, STORAGE_KEYS } from '../config/constants'
import { useToast } from '../composables/useToast'

// Sem .env, usa a API local padrão (antes, sem VITE_API_URL o pedido ia para o próprio Vite e falhava).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({ baseURL: API_URL })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
  if (token) config.headers.Authorization = `Bearer ${token}`

  // FormData (upload de imagem) sem Content-Type manual: o navegador monta o boundary
  if (config.data instanceof FormData) config.headers.setContentType(undefined)
  else config.headers.setContentType('application/json')

  return config
})

/**
 * Quem avisa o usuário: 401 limpa a sessão e leva ao login; AÇÃO (POST/PUT/PATCH/DELETE)
 * que falha vira toast, salvo { silent: true } (formulários mostram o erro no próprio
 * formulário); LEITURA (GET) que falha é mostrada pela tela, com "Tentar novamente".
 */
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const config = error.config || {}
    const status = error.response?.status ?? null
    const payload = error.response?.data || {}
    const message = error.response ? payload.message || MESSAGES.REQUEST_ERROR : MESSAGES.NETWORK_ERROR
    const isAction = !['get', 'head'].includes(String(config.method || 'get').toLowerCase())

    if (status === 401) {
      localStorage.removeItem(STORAGE_KEYS.TOKEN)
      localStorage.removeItem(STORAGE_KEYS.USER)

      const current = router.currentRoute.value
      if (!['login', 'register'].includes(current.name) && current.meta.requiresAuth) {
        router.push({ name: 'login', query: { redirect: current.fullPath } })
      }
    } else if (isAction && !config.silent) {
      useToast().error(message)
    }

    return Promise.reject({ message, errors: payload.errors || [], status })
  }
)

export default api
