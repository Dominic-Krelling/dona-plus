<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProductCard from '../components/ProductCard.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getProducts } from '../services/catalogService'

const route = useRoute()
const router = useRouter()

const PAGE_SIZE = 12

const list = useAsyncData(async (query) => (await getProducts({ ...query, limit: PAGE_SIZE })).data, null)

const query = computed(() => ({
  search: route.query.search,
  category: route.query.category,
  line: route.query.line,
  promo: route.query.promo,
  isNew: route.query.isNew,
  sort: route.query.sort || (route.query.isNew ? 'new' : undefined),
  page: Number(route.query.page) || 1
}))

watch(query, (value) => list.load(value), { immediate: true })

const titles = {
  vestidos: 'Vestidos', blusas: 'Blusas', calcas: 'Calças', conjuntos: 'Conjuntos', macacoes: 'Macacões',
  saias: 'Saias', 'shorts-bermudas': 'Shorts e Bermudas', 'casacos-jaquetas': 'Casacos e Jaquetas',
  acessorios: 'Acessórios', outros: 'Outros'
}

const title = computed(() => {
  const q = route.query
  if (q.search) return `Resultados para “${q.search}”`
  if (q.promo) return 'Promoções'
  if (q.isNew) return 'Novidades'
  if (q.line === 'plus') return 'Plus Size'
  if (q.line === 'feminino') return 'Feminino'
  if (q.category) return titles[q.category] || 'Produtos'
  if (q.sort === 'best') return 'Mais vendidos'
  return 'Todos os produtos'
})

const sort = computed({
  get: () => route.query.sort || 'new',
  set: (value) => router.push({ query: { ...route.query, sort: value, page: undefined } })
})

function goToPage(page) {
  router.push({ query: { ...route.query, page: page > 1 ? page : undefined } })
}
</script>

<template>
  <div class="container">
    <header class="page-head">
      <h1>{{ title }}</h1>
      <p v-if="list.data.value">{{ list.data.value.pagination.total }} produto(s) encontrado(s)</p>
    </header>

    <div class="toolbar">
      <nav class="chips" aria-label="Categorias">
        <RouterLink :to="{ name: 'catalog' }" class="chip" :class="{ on: !route.query.category && !route.query.line && !route.query.promo && !route.query.isNew && !route.query.search }">Todos</RouterLink>
        <RouterLink v-for="(label, slug) in titles" :key="slug" :to="{ name: 'catalog', query: { category: slug } }" class="chip" :class="{ on: route.query.category === slug }">{{ label }}</RouterLink>
      </nav>

      <div class="field sort">
        <label for="ordem">Ordenar por</label>
        <select id="ordem" v-model="sort" class="select">
          <option value="new">Mais recentes</option>
          <option value="best">Mais vendidos</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
        </select>
      </div>
    </div>

    <div v-if="list.loading.value && !list.data.value" class="state-box">Carregando produtos…</div>

    <div v-else-if="list.error.value" class="state-box" role="alert">
      {{ list.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="list.load(query)">Tentar novamente</button></div>
    </div>

    <div v-else-if="list.data.value && !list.data.value.items.length" class="state-box">
      <p>Nenhum produto encontrado.</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-outline btn-sm">Ver todos os produtos</RouterLink>
    </div>

    <template v-else-if="list.data.value">
      <div class="grid-products" :aria-busy="list.loading.value">
        <ProductCard v-for="p in list.data.value.items" :key="p.id" :product="p" />
      </div>

      <nav v-if="list.data.value.pagination.totalPages > 1" class="pager" aria-label="Paginação">
        <button type="button" class="btn btn-outline btn-sm" :disabled="query.page <= 1" @click="goToPage(query.page - 1)">Anterior</button>
        <span>Página {{ list.data.value.pagination.page }} de {{ list.data.value.pagination.totalPages }}</span>
        <button type="button" class="btn btn-outline btn-sm" :disabled="!list.data.value.pagination.hasMore" @click="goToPage(query.page + 1)">Próxima</button>
      </nav>
    </template>
  </div>
</template>

<style scoped>
.toolbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin: 12px 0 22px; }
.chips { display: flex; gap: 8px; flex-wrap: wrap; }
.chip { padding: 8px 16px; border-radius: 999px; border: 1.5px solid var(--navy); text-decoration: none; font-size: 92%; font-weight: 600; color: var(--navy); }
.chip.on, .chip:hover { background: var(--navy); color: #fff; }
.sort { margin: 0; min-width: 180px; }
.pager { display: flex; justify-content: center; align-items: center; gap: 16px; margin-top: 30px; }
</style>
