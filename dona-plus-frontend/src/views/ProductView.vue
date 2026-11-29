<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ProductImage from '../components/ProductImage.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getProduct } from '../services/catalogService'
import { useCartStore } from '../stores/cart'
import { useFavoritesStore } from '../stores/favorites'
import { formatCurrency } from '../utils/format'
import { MAX_QUANTITY } from '../config/constants'

const route = useRoute()
const cart = useCartStore()
const favorites = useFavoritesStore()

const detail = useAsyncData(async (id) => (await getProduct(id)).data, null)
const quantity = ref(1)

watch(() => route.params.id, (id) => { quantity.value = 1; detail.load(id) }, { immediate: true })

const product = computed(() => detail.data.value)
const maxQty = computed(() => Math.max(1, Math.min(MAX_QUANTITY, product.value?.stock ?? 1)))
</script>

<template>
  <div class="container">
    <div v-if="detail.loading.value && !product" class="state-box">Carregando produto…</div>

    <div v-else-if="detail.error.value" class="state-box" role="alert">
      <p>{{ detail.error.value }}</p>
      <RouterLink :to="{ name: 'catalog' }" class="btn btn-outline btn-sm">Voltar aos produtos</RouterLink>
    </div>

    <article v-else-if="product" class="detail">
      <div class="detail-media"><ProductImage :image="product.image" :name="product.name" :id="product.id" /></div>

      <div class="detail-info">
        <p class="crumb">
          <RouterLink :to="{ name: 'catalog' }">Produtos</RouterLink>
          <template v-if="product.category"> / <RouterLink :to="{ name: 'catalog', query: { category: product.category.slug } }">{{ product.category.name }}</RouterLink></template>
        </p>
        <h1>{{ product.name }}</h1>

        <p class="detail-price">
          <span class="price big">{{ formatCurrency(product.price) }}</span>
          <template v-if="product.isPromotion">
            <span class="price-old">{{ formatCurrency(product.originalPrice) }}</span>
            <span class="badge badge-promo">-{{ product.discountPercent }}%</span>
          </template>
        </p>

        <p v-if="product.description" class="detail-desc">{{ product.description }}</p>
        <p class="stock" :class="{ low: product.stock > 0 && product.stock <= 5 }">
          {{ product.stock < 1 ? 'Produto esgotado' : product.stock <= 5 ? `Restam apenas ${product.stock} unidades` : 'Em estoque' }}
        </p>

        <div class="buy">
          <div class="field qty">
            <label for="qtd">Quantidade</label>
            <select id="qtd" v-model.number="quantity" class="select" :disabled="product.stock < 1">
              <option v-for="n in maxQty" :key="n" :value="n">{{ n }}</option>
            </select>
          </div>
          <button type="button" class="btn btn-primary" :disabled="product.stock < 1 || cart.busy" @click="cart.add(product.id, quantity)">Adicionar ao carrinho</button>
          <button type="button" class="btn btn-outline" :aria-pressed="favorites.isFavorite(product.id)" @click="favorites.toggle(product.id)">
            {{ favorites.isFavorite(product.id) ? '♥ Nos favoritos' : '♡ Favoritar' }}
          </button>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.detail { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); column-gap: 4%; padding-top: 2.5%; }
.detail-media { border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow); align-self: start; }
.crumb { color: var(--muted); font-size: 90%; margin: 0 0 8px; }
.detail-price { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.price.big { font-size: 180%; }
.detail-desc { color: #444; max-width: 60ch; }
.stock { color: var(--ok); font-weight: 600; }
.stock.low { color: var(--promo); }
.buy { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; margin-top: 18px; }
.qty { margin: 0; width: 110px; }
@media (max-width: 760px) { .detail { grid-template-columns: 1fr; } .detail-media { margin-bottom: 5%; } }
</style>
