import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as shop from '../services/shopService'
import { requireLogin } from '../composables/useRequireLogin'
import { useToast } from '../composables/useToast'

const EMPTY = { items: [], itemCount: 0, totals: null }

export const useCartStore = defineStore('cart', () => {
  const cart = ref({ ...EMPTY })
  const loading = ref(false)
  const busy = ref(false)

  const items = computed(() => cart.value.items)
  const itemCount = computed(() => cart.value.itemCount)
  const totals = computed(() => cart.value.totals)

  async function load() {
    loading.value = true
    try {
      cart.value = (await shop.getCart()).data
    } catch {
      /* a tela do carrinho mostra seu próprio estado */
    } finally {
      loading.value = false
    }
  }

  function reset() {
    cart.value = { ...EMPTY }
  }

  // Cada ação devolve o carrinho completo (a API recalcula frete/totais).
  async function run(action, successMessage) {
    if (busy.value) return false
    busy.value = true
    try {
      const res = await action()
      cart.value = res.data
      if (successMessage) useToast().success(successMessage)
      return true
    } catch {
      return false // o interceptor já mostrou o toast de erro
    } finally {
      busy.value = false
    }
  }

  const add = (productId, quantity = 1) =>
    requireLogin() ? run(() => shop.addToCart(productId, quantity), 'Produto adicionado ao carrinho.') : false
  const setQuantity = (itemId, quantity) => run(() => shop.setCartQuantity(itemId, quantity))
  const remove = (itemId) => run(() => shop.removeCartItem(itemId), 'Produto removido do carrinho.')

  return { cart, items, itemCount, totals, loading, busy, load, reset, add, setQuantity, remove }
})
