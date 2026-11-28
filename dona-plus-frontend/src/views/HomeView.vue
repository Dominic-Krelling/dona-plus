<script setup>
import { onMounted } from 'vue'
import ProductCard from '../components/ProductCard.vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getBestSellers, getNewProducts, getStoreInfo } from '../services/catalogService'
import { formatCurrency } from '../utils/format'

const news = useAsyncData(async () => (await getNewProducts()).data, [])
const best = useAsyncData(async () => (await getBestSellers()).data, [])
const info = useAsyncData(async () => (await getStoreInfo()).data, null)

const categories = [
  { name: 'Vestidos', slug: 'vestidos', text: 'Beleza para todas as ocasiões.' },
  { name: 'Blusas', slug: 'blusas', text: 'Conforto e estilo no dia a dia.' },
  { name: 'Calças', slug: 'calcas', text: 'Modelagens que valorizam você.' },
  { name: 'Acessórios', slug: 'acessorios', text: 'Detalhes que completam o look.' }
]

onMounted(() => {
  news.load()
  best.load()
  info.load()
})
</script>

<template>
  <section class="hero">
    <div class="container hero-inner">
      <p class="hero-kicker">Nova coleção</p>
      <h1>Vista a sua <em>melhor versão</em></h1>
      <p class="hero-text">Moda feminina e plus size com caimento, conforto e a sua cara.</p>
      <RouterLink :to="{ name: 'catalog', query: { isNew: 'true' } }" class="btn btn-primary">Ver a coleção</RouterLink>
    </div>
  </section>

  <section class="benefits" aria-label="Benefícios">
    <ul class="container benefits-list">
      <li>
        <strong>Frete grátis</strong>
        <span>em compras acima de {{ info.data.value ? formatCurrency(info.data.value.freeShippingMin) : 'R$ 199,00' }}</span>
      </li>
      <li>
        <strong>Até {{ info.data.value?.maxInstallments ?? 6 }}x sem juros</strong>
        <span>no cartão de crédito</span>
      </li>
      <li>
        <strong>Compra segura</strong>
        <span>seus dados protegidos</span>
      </li>
      <li>
        <strong>{{ info.data.value?.welcomeDiscountPercent ?? 5 }}% de desconto</strong>
        <span>na 1ª compra com o cupom {{ info.data.value?.welcomeCoupon ?? 'BEMVINDA' }}</span>
      </li>
    </ul>
  </section>

  <div class="container">
    <section class="section" aria-labelledby="h-cat">
      <div class="section-head"><h2 id="h-cat">Compre por categoria</h2></div>
      <div class="cats">
        <RouterLink v-for="c in categories" :key="c.slug" :to="{ name: 'catalog', query: { category: c.slug } }" class="cat">
          <span class="cat-name">{{ c.name }}</span>
          <span class="cat-text">{{ c.text }}</span>
        </RouterLink>
      </div>
    </section>

    <section class="section" aria-labelledby="h-new">
      <div class="section-head">
        <h2 id="h-new">Novidades</h2>
        <RouterLink :to="{ name: 'catalog', query: { isNew: 'true' } }">Ver todas</RouterLink>
      </div>
      <div v-if="news.loading.value && !news.data.value.length" class="state-box">Carregando novidades…</div>
      <div v-else-if="news.error.value" class="state-box" role="alert">
        {{ news.error.value }}
        <div><button type="button" class="btn btn-outline btn-sm" @click="news.load()">Tentar novamente</button></div>
      </div>
      <div v-else-if="!news.data.value.length" class="state-box">Nenhuma novidade por aqui ainda.</div>
      <div v-else class="grid-products">
        <ProductCard v-for="p in news.data.value" :key="p.id" :product="p" />
      </div>
    </section>

    <section class="section" aria-labelledby="h-best">
      <div class="section-head">
        <h2 id="h-best">Mais vendidos</h2>
        <RouterLink :to="{ name: 'catalog', query: { sort: 'best' } }">Ver todos</RouterLink>
      </div>
      <div v-if="best.loading.value && !best.data.value.length" class="state-box">Carregando…</div>
      <div v-else-if="best.error.value" class="state-box" role="alert">
        {{ best.error.value }}
        <div><button type="button" class="btn btn-outline btn-sm" @click="best.load()">Tentar novamente</button></div>
      </div>
      <div v-else-if="!best.data.value.length" class="state-box">Os mais vendidos aparecem aqui assim que as vendas começarem.</div>
      <div v-else class="grid-products">
        <ProductCard v-for="p in best.data.value" :key="p.id" :product="p" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.hero { background: linear-gradient(120deg, var(--navy) 0%, #34436b 100%); color: #fff; padding: clamp(40px, 9vw, 96px) 0; }
.hero-inner { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.hero-kicker { color: var(--gold); text-transform: uppercase; letter-spacing: .18em; font-size: .85rem; margin: 0; font-weight: 700; }
.hero h1 { color: #fff; font-size: clamp(2rem, 6vw, 3.6rem); margin: 0; max-width: 14ch; }
.hero h1 em { color: var(--gold); }
.hero-text { margin: 0 0 8px; max-width: 46ch; opacity: .92; }

.benefits { background: var(--white); border-bottom: 1px solid var(--line); }
.benefits-list { list-style: none; padding: 14px 0; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.benefits-list li { display: flex; flex-direction: column; font-size: .9rem; padding: 4px 8px; border-left: 3px solid var(--gold); }
.benefits-list strong { color: var(--navy); }
.benefits-list span { color: var(--muted); font-size: .84rem; }

.cats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.cat { display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; min-height: 150px; padding: 18px; border-radius: var(--radius); text-decoration: none; color: #fff; background: linear-gradient(160deg, #34436b, var(--navy)); box-shadow: var(--shadow); transition: transform .15s; }
.cat:nth-child(2) { background: linear-gradient(160deg, #7a4f6d, #4a2c46); }
.cat:nth-child(3) { background: linear-gradient(160deg, #3d6b6a, #1f4443); }
.cat:nth-child(4) { background: linear-gradient(160deg, #b2863a, #7a5718); }
.cat:hover { transform: translateY(-3px); }
.cat-name { font-family: var(--serif); font-size: 1.4rem; }
.cat-text { font-size: .85rem; opacity: .9; }

@media (max-width: 860px) {
  .benefits-list, .cats { grid-template-columns: repeat(2, 1fr); }
}
</style>
