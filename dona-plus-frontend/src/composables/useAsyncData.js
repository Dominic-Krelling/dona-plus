import { ref } from 'vue'

// Carrega dados com estados loading/error. O contador descarta respostas antigas
// (ex.: o usuário trocou de filtro antes da resposta anterior voltar).
export function useAsyncData(fetcher, initial = null) {
  const data = ref(initial)
  const loading = ref(false)
  const error = ref('')
  let lastCall = 0

  async function load(...args) {
    const call = ++lastCall
    loading.value = true
    error.value = ''

    try {
      const result = await fetcher(...args)
      if (call === lastCall) data.value = result
    } catch (err) {
      if (call === lastCall) error.value = err.message || 'Erro ao carregar.'
    } finally {
      if (call === lastCall) loading.value = false
    }
  }

  return { data, loading, error, load }
}
