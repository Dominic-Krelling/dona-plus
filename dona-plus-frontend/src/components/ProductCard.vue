<script setup>
import { useCartStore } from '../stores/cart'
import { useFavoritesStore } from '../stores/favorites'
import { formatCurrency } from '../utils/format'
import ProductImage from './ProductImage.vue'

defineProps({ product: { type: Object, required: true } })

const cart = useCartStore()
const favorites = useFavoritesStore()
</script>

<template>
  <article class="pcard">
    <div class="pcard-media">
      <RouterLink :to="{ name: 'product', params: { id: product.id } }" :aria-label="`Ver ${product.name}`">
        <ProductImage :image="product.image" :name="product.name" :id="product.id" />
      </RouterLink>

      <span v-if="product.isPromotion" class="badge badge-promo pcard-badge">-{{ product.discountPercent }}%</span>
      <span v-else-if="product.isNew" class="badge badge-new pcard-badge">Novo</span>

      <button
        type="button"
        class="pcard-fav"
        :class="{ 'is-on': favorites.isFavorite(product.id) }"
        :aria-pressed="favorites.isFavorite(product.id)"
        :aria-label="favorites.isFavorite(product.id) ? `Remover ${product.name} dos favoritos` : `Favoritar ${product.name}`"
        @click="favorites.toggle(product.id)"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 5 6 5c2 0 3.4 1.1 4 2.2h4C14.6 6.1 16 5 18 5c3.4 0 5.100 3.400 3.600 6.800C19.500 16.400 12 21 12 21z" />
        </svg>
      </button>
    </div>

    <div class="pcard-body">
      <h3 class="pcard-name">
        <RouterLink :to="{ name: 'product', params: { id: product.id } }">{{ product.name }}</RouterLink>
      </h3>
      <p class="pcard-price">
        <span class="price">{{ formatCurrency(product.price) }}</span>
        <span v-if="product.isPromotion" class="price-old">{{ formatCurrency(product.originalPrice) }}</span>
      </p>
      <button
        type="button"
        class="btn btn-dark btn-sm btn-block"
        :disabled="product.stock < 1 || cart.busy"
        @click="cart.add(product.id)"
      >
        {{ product.stock < 1 ? 'Esgotado' : 'Adicionar' }}
      </button>
    </div>
  </article>
</template>

<style scoped>
.pcard { background: var(--white); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow); display: flex; flex-direction: column; }
.pcard-media { position: relative; }
.pcard-badge { position: absolute; top: 10px; left: 10px; }
.pcard-fav {
  position: absolute; top: 8px; right: 8px; width: 40px; height: 40px; border-radius: 50%;
  border: 0; background: rgba(255,255,255,.92); display: grid; place-items: center; cursor: pointer;
}
.pcard-fav svg { fill: none; stroke: var(--navy); stroke-width: 1.8; }
.pcard-fav.is-on svg { fill: var(--promo); stroke: var(--promo); }
.pcard-body { padding: 12px 14px 16px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.pcard-name { font-size: 100%; margin: 0; font-family: inherit; font-weight: 600; }
.pcard-name a { text-decoration: none; }
.pcard-name a:hover { text-decoration: underline; }
.pcard-price { margin: 0 0 6px; flex: 1; }
</style>
