<script setup>
import { onMounted, watch } from 'vue'
import ProductCard from '../components/ProductCard.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getFavorites } from '../services/shopService'
import { useFavoritesStore } from '../stores/favorites'

const favorites = useFavoritesStore()
const list = useAsyncData(async () => (await getFavorites()).data, null)

onMounted(() => list.load())

// Desfavoritou aqui mesmo: o card sai da lista na hora (sem refazer a requisição).
watch(() => favorites.ids, (ids) => {
  if (list.data.value) list.data.value = list.data.value.filter((p) => ids.has(p.id))
})
</script>

<template>
  <div class="container">
    <header class="page-head"><h1>Meus favoritos</h1></header>

    <div v-if="list.loading.value && !list.data.value" class="state-box">Carregando…</div>
    <div v-else-if="list.error.value" class="state-box" role="alert">
      {{ list.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="list.load()">Tentar novamente</button></div>
    </div>
    <div v-else-if="list.data.value && !list.data.value.length" class="state-box">
      <p>Você ainda não favoritou nenhum produto.</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-primary">Explorar produtos</RouterLink>
    </div>
    <div v-else-if="list.data.value" class="grid-products">
      <ProductCard v-for="p in list.data.value" :key="p.id" :product="p" />
    </div>
  </div>
</template>
