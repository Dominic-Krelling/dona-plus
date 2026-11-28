import { readonly, ref } from 'vue'
import { TOAST_DURATION } from '../config/constants'

// Lista fora da função: módulo-singleton (componentes, stores e o Axios veem a mesma).
const toasts = ref([])
let nextId = 1

function remove(id) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

function show(message, type, duration) {
  const id = nextId++
  toasts.value.push({ id, message, type })
  setTimeout(() => remove(id), duration ?? TOAST_DURATION[type.toUpperCase()])
  return id
}

export function useToast() {
  return {
    toasts: readonly(toasts),
    remove,
    success: (m, d) => show(m, 'success', d),
    error: (m, d) => show(m, 'error', d),
    info: (m, d) => show(m, 'info', d)
  }
}
