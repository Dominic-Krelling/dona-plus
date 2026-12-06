import { createRouter, createWebHistory } from 'vue-router'
import { STORAGE_KEYS } from '../config/constants'
import { useToast } from '../composables/useToast'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.USER) || 'null')
  } catch {
    return null
  }
}

const routes = [
  { path: '/', name: 'home', component: () => import('../views/HomeView.vue') },
  { path: '/produtos', name: 'catalog', component: () => import('../views/CatalogView.vue') },
  { path: '/produtos/:id', name: 'product', component: () => import('../views/ProductView.vue') },
  { path: '/favoritos', name: 'favorites', component: () => import('../views/FavoritesView.vue'), meta: { requiresAuth: true } },
  { path: '/carrinho', name: 'cart', component: () => import('../views/CartView.vue'), meta: { requiresAuth: true } },
  { path: '/checkout', name: 'checkout', component: () => import('../views/CheckoutView.vue'), meta: { requiresAuth: true } },
  { path: '/pedido/:id', name: 'payment', component: () => import('../views/PaymentView.vue'), meta: { requiresAuth: true } },
  { path: '/pedidos', name: 'orders', component: () => import('../views/OrdersView.vue'), meta: { requiresAuth: true } },
  { path: '/atendimento', name: 'support', component: () => import('../views/SupportView.vue') },
  { path: '/institucional/:page', name: 'institutional', component: () => import('../views/InstitutionalView.vue') },
  { path: '/entrar', name: 'login', component: () => import('../views/LoginView.vue'), meta: { guestOnly: true } },
  { path: '/cadastro', name: 'register', component: () => import('../views/RegisterView.vue'), meta: { guestOnly: true } },
  { path: '/admin/produtos', name: 'admin-products', component: () => import('../views/admin/AdminProductsView.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/admin/usuarios', name: 'admin-users', component: () => import('../views/admin/AdminUsersView.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/admin/banners', name: 'admin-banners', component: () => import('../views/admin/AdminBannersView.vue'), meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach((to) => {
  const hasSession = Boolean(localStorage.getItem(STORAGE_KEYS.TOKEN))
  const user = readUser()

  if (to.meta.requiresAuth && !hasSession) {
    useToast().info('Entre na sua conta para continuar.')
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiresAdmin && !user?.isAdmin) {
    useToast().error('Você não tem permissão para acessar esta área.')
    return { name: 'home' }
  }

  if (to.meta.guestOnly && hasSession) return { name: 'home' }
})

export default router
