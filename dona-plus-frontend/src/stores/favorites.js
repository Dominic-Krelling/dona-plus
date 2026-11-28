import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as shop from '../services/shopService'
import { requireLogin } from '../composables/useRequireLogin'
import { useToast } from '../composables/useToast'

export const useFavoritesStore = defineStore('favorites', () => {
  const ids = ref(new Set())
  const count = computed(() => ids.value.size)
  const pending = ref(new Set())

  const isFavorite = (productId) => ids.value.has(productId)

  async function load() {
    try {
      const res = await shop.getFavorites()
      ids.value = new Set(res.data.map((p) => p.id))
    } catch {
      /* o contador fica como estava */
    }
  }

  function reset() {
    ids.value = new Set()
  }

  // Otimista: o coração muda na hora; se a API falhar, volta ao estado anterior.
  async function toggle(productId) {
    if (!requireLogin() || pending.value.has(productId)) return

    const was = ids.value.has(productId)
    const next = new Set(ids.value)
    was ? next.delete(productId) : next.add(productId)
    ids.value = next
    pending.value.add(productId)

    try {
      const res = await shop.toggleFavorite(productId)
      // a API é a fonte da verdade do estado final
      const fixed = new Set(ids.value)
      res.data.isFavorite ? fixed.add(productId) : fixed.delete(productId)
      ids.value = fixed
      useToast().success(res.message)
    } catch (err) {
      const back = new Set(ids.value)
      was ? back.add(productId) : back.delete(productId)
      ids.value = back
      if (err.status !== 401) useToast().error(err.message)
    } finally {
      pending.value.delete(productId)
    }
  }

  return { ids, count, isFavorite, load, reset, toggle }
})
