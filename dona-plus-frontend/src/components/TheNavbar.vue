<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MENU } from '../config/constants'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import { useFavoritesStore } from '../stores/favorites'
import { useToast } from '../composables/useToast'
import { formatCurrency } from '../utils/format'
import logo from '../assets/logo.png'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cart = useCartStore()
const favorites = useFavoritesStore()

const search = ref(String(route.query.search || ''))
const menuOpen = ref(false)
const accountOpen = ref(false)

// a busca acompanha a URL (voltar/avançar do navegador, links do menu)
watch(() => route.query.search, (value) => { search.value = String(value || '') })
watch(() => route.fullPath, () => { menuOpen.value = false; accountOpen.value = false })

function submitSearch() {
  const term = search.value.trim()

  if (term.length === 1) {
    useToast().info('Digite pelo menos 2 letras para pesquisar.')
    return
  }

  router.push({ name: 'catalog', query: term ? { search: term } : {} })
}

async function logout() {
  accountOpen.value = false
  await auth.logout()
  useToast().success('Você saiu da sua conta.')
  if (route.meta.requiresAuth) router.push({ name: 'home' })
}

function isActive(item) {
  if (item.to.name !== route.name) return false
  const q = item.to.query || {}
  const keys = Object.keys(q)
  return keys.length === 0 ? Object.keys(route.query).length === 0 : keys.every((k) => route.query[k] === q[k])
}
</script>

<template>
  <header class="nav">
    <div class="nav-top container">
      <button type="button" class="nav-burger" :aria-expanded="menuOpen" aria-label="Abrir menu" @click="menuOpen = !menuOpen">
        <span></span><span></span><span></span>
      </button>

      <RouterLink :to="{ name: 'home' }" class="nav-logo" aria-label="Dona Plus – página inicial">
        <img :src="logo" alt="Dona Plus" width="420" height="549" />
      </RouterLink>

      <form class="nav-search" role="search" @submit.prevent="submitSearch">
        <label for="busca" class="sr-only">Pesquisar produtos</label>
        <input id="busca" v-model="search" type="search" class="nav-search-input" placeholder="Buscar produtos" maxlength="100" />
        <button type="submit" class="nav-search-btn" aria-label="Pesquisar">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        </button>
      </form>

      <div class="nav-actions">
        <div v-if="auth.isLoggedIn" class="nav-account">
          <button type="button" class="nav-action" :aria-expanded="accountOpen" @click="accountOpen = !accountOpen">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7" /></svg>
            <span class="nav-label">{{ auth.user.fullName.split(' ')[0] }}</span>
          </button>
          <div v-if="accountOpen" class="nav-dropdown">
            <RouterLink :to="{ name: 'orders' }">Meus pedidos</RouterLink>
            <RouterLink :to="{ name: 'favorites' }">Meus favoritos</RouterLink>
            <RouterLink v-if="auth.isAdmin" :to="{ name: 'admin-products' }">Administração</RouterLink>
            <button type="button" @click="logout">Sair</button>
          </div>
        </div>
        <RouterLink v-else :to="{ name: 'login' }" class="nav-action">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7" /></svg>
          <span class="nav-label">Entrar</span>
        </RouterLink>

        <RouterLink :to="{ name: 'favorites' }" class="nav-action" aria-label="Favoritos">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.500-4.600-9.600-9.200C.9 8.400 2.600 5 6 5c2 0 3.400 1.100 4 2.200h4C14.600 6.100 16 5 18 5c3.400 0 5.100 3.400 3.600 6.800C19.500 16.400 12 21 12 21z" /></svg>
          <span class="nav-label">Favoritos</span>
          <span v-if="favorites.count" class="nav-count" aria-label="itens">{{ favorites.count }}</span>
        </RouterLink>

        <RouterLink :to="{ name: 'cart' }" class="nav-action" aria-label="Carrinho">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 4h2l2.200 11h10.600L20 7H6.200" /><circle cx="9" cy="20" r="1.500" /><circle cx="17" cy="20" r="1.500" /></svg>
          <span class="nav-label">{{ cart.totals ? formatCurrency(cart.totals.subtotal) : 'Carrinho' }}</span>
          <span v-if="cart.itemCount" class="nav-count" aria-label="itens">{{ cart.itemCount }}</span>
        </RouterLink>
      </div>
    </div>

    <nav class="nav-menu" :class="{ 'is-open': menuOpen }" aria-label="Menu principal">
      <ul class="container">
        <li v-for="item in MENU" :key="item.label">
          <RouterLink :to="item.to" :class="{ 'is-active': isActive(item) }">{{ item.label }}</RouterLink>
        </li>
      </ul>
    </nav>
  </header>
</template>

<style scoped>
.nav { background: var(--navy); color: #fff; position: sticky; top: 0; z-index: 1000; width: 100%; }
.nav-top { display: flex; align-items: center; gap: 2%; padding: 0.8% 0; }
.nav-logo { flex: 0 0 5.5%; display: block; }
.nav-logo img { display: block; width: 100%; height: auto; }
.nav-burger { display: none; background: transparent; border: 0; padding: 8px; cursor: pointer; flex-direction: column; gap: 5px; }
.nav-burger span { display: block; width: 24px; height: 2px; background: #fff; }

.nav-search { flex: 1 1 auto; max-width: 42%; position: relative; margin-inline: auto; }
.nav-search-input { width: 100%; padding: 2.6% 12% 2.6% 4.5%; border-radius: 999px; border: 0; font: inherit; }
.nav-search-btn { position: absolute; right: 1.2%; top: 50%; transform: translateY(-50%); width: 8%; aspect-ratio: 1 / 1; border: 0; border-radius: 50%; background: var(--gold); cursor: pointer; display: grid; place-items: center; padding: 0; }
.nav-search-btn svg { fill: none; stroke: var(--navy); stroke-width: 2; width: 55%; height: 55%; }

.nav-actions { display: flex; align-items: center; gap: 1%; margin-left: auto; }
.nav-action { position: relative; display: flex; align-items: center; gap: 6px; color: #fff; text-decoration: none; background: transparent; border: 0; font: inherit; padding: 8px 10px; border-radius: 10px; cursor: pointer; min-height: 44px; }
.nav-action:hover { background: rgba(255,255,255,.1); }
.nav-action svg { fill: none; stroke: currentColor; stroke-width: 1.8; flex-shrink: 0; }
.nav-label { font-size: 90%; white-space: nowrap; }
.nav-count { position: absolute; top: 2px; left: 26px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--gold); color: var(--navy); font-size: 72%; font-weight: 700; display: grid; place-items: center; }

.nav-account { position: relative; }
.nav-dropdown { position: absolute; right: 0; top: 100%; margin-top: 2%; background: #fff; color: var(--ink); border-radius: 10px; box-shadow: var(--shadow); min-width: 180px; padding: 6px; display: flex; flex-direction: column; z-index: 10; }
.nav-dropdown a, .nav-dropdown button { padding: 10px 12px; text-align: left; background: transparent; border: 0; font: inherit; color: inherit; text-decoration: none; border-radius: 8px; cursor: pointer; }
.nav-dropdown a:hover, .nav-dropdown button:hover { background: var(--cream); }

.nav-menu { background: var(--navy-dark); }
.nav-menu ul { list-style: none; display: flex; gap: 0.4%; margin: 0 auto; padding: 0; justify-content: center; }
.nav-menu a { display: block; padding: 12px 18px; color: #fff; text-decoration: none; font-weight: 500; border-bottom: 3px solid transparent; }
.nav-menu a:hover { color: var(--gold); }
.nav-menu a.is-active { border-bottom-color: var(--gold); color: var(--gold); }

@media (max-width: 860px) {
  .nav-top { flex-wrap: wrap; gap: 2%; padding: 2% 0; }
  .nav-burger { display: flex; order: 0; }
  .nav-logo { order: 1; flex-basis: 14%; margin-right: auto; }
  .nav-actions { order: 2; }
  .nav-search { order: 3; flex-basis: 100%; max-width: none; margin-top: 2%; }
  .nav-label { display: none; }
  .nav-menu { display: none; }
  .nav-menu.is-open { display: block; }
  .nav-menu ul { flex-direction: column; }
  .nav-count { left: 22px; }
}
</style>
