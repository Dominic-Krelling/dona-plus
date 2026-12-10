<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import TheNavbar from './components/TheNavbar.vue'
import TheFooter from './components/TheFooter.vue'
import ToastContainer from './components/ToastContainer.vue'
import WhatsAppFloat from './components/WhatsAppFloat.vue'
import { useAuthStore } from './stores/auth'
import { useCartStore } from './stores/cart'
import { useFavoritesStore } from './stores/favorites'

const route = useRoute()
const auth = useAuthStore()
const cart = useCartStore()
const favorites = useFavoritesStore()

// Login → carrega carrinho e favoritos; logout/401 → limpa tudo.
watch(
  () => auth.isLoggedIn,
  (logged) => {
    if (logged) {
      auth.refreshUser()
      cart.load()
      favorites.load()
    } else {
      cart.reset()
      favorites.reset()
    }
  },
  { immediate: true }
)

// Um 401 limpa o localStorage dentro do Axios; ressincroniza o estado a cada navegação.
watch(() => route.fullPath, () => {
  if (auth.token && !localStorage.getItem('donaplus_token')) auth.syncFromStorage()
})
</script>

<template>
  <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>
  <TheNavbar />
  <main id="conteudo" class="page">
    <RouterView />
  </main>
  <TheFooter />
  <WhatsAppFloat />
  <ToastContainer />
</template>
