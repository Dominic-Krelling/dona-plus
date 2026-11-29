<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getBanners } from '../services/catalogService'
import { mediaUrl } from '../utils/media'

// Banner de reserva: aparece enquanto carrega, se a API falhar ou se não houver banner ativo.
const FALLBACK = [{
  id: 0, kicker: 'Nova coleção', title: 'Vista a sua', highlight: 'melhor versão',
  text: 'Moda que valoriza você, em todos os momentos.',
  buttonText: 'Conheça a nova coleção', linkUrl: '/produtos?isNew=true', image: null
}]

const AUTOPLAY_MS = 6000

const remote = useAsyncData(async () => (await getBanners()).data, [])
const slides = computed(() => (remote.data.value.length ? remote.data.value : FALLBACK))

const index = ref(0)
const hovering = ref(false)
const userPaused = ref(false)
const reduceMotion = ref(false)
const imageFailed = ref({})
let timer = null

const current = computed(() => slides.value[index.value] ?? slides.value[0])
const many = computed(() => slides.value.length > 1)
const playing = computed(() => many.value && !userPaused.value && !hovering.value && !reduceMotion.value)
const imageSrc = computed(() => (imageFailed.value[current.value.id] ? null : mediaUrl(current.value.image)))

const isInternal = (url) => typeof url === 'string' && url.startsWith('/')

function go(i) {
  const n = slides.value.length
  index.value = (i + n) % n
}

function restartTimer() {
  clearInterval(timer)
  if (playing.value) timer = setInterval(() => go(index.value + 1), AUTOPLAY_MS)
}

watch([playing, () => slides.value.length], restartTimer)
// se a lista de banners mudar e o índice sair do intervalo, volta ao primeiro
watch(() => slides.value.length, (n) => { if (index.value >= n) index.value = 0 })

onMounted(() => {
  reduceMotion.value = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  remote.load()
  restartTimer()
})
onBeforeUnmount(() => clearInterval(timer))

function onKey(e) {
  if (e.key === 'ArrowLeft') go(index.value - 1)
  if (e.key === 'ArrowRight') go(index.value + 1)
}
</script>

<template>
  <section
    class="banner container"
    aria-roledescription="carousel"
    aria-label="Destaques da loja"
    tabindex="-1"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
    @focusin="hovering = true"
    @focusout="hovering = false"
    @keydown="onKey"
  >
    <div :key="current.id" class="slide" role="group" :aria-label="`${index + 1} de ${slides.length}`">
      <div class="slide-text">
        <p v-if="current.kicker" class="kicker">{{ current.kicker }}</p>
        <h1>
          {{ current.title }}
          <em v-if="current.highlight">{{ current.highlight }}</em>
        </h1>
        <p v-if="current.text" class="lead">{{ current.text }}</p>

        <template v-if="current.buttonText && current.linkUrl">
          <RouterLink v-if="isInternal(current.linkUrl)" :to="current.linkUrl" class="btn btn-primary">{{ current.buttonText }} →</RouterLink>
          <a v-else :href="current.linkUrl" class="btn btn-primary" target="_blank" rel="noopener noreferrer">{{ current.buttonText }} →</a>
        </template>
      </div>

      <div class="slide-media">
        <img v-if="imageSrc" :src="imageSrc" :alt="[current.title, current.highlight].filter(Boolean).join(' ')" @error="imageFailed[current.id] = true" />
        <div v-else class="slide-ph" aria-hidden="true"><span>D</span></div>
      </div>
    </div>

    <template v-if="many">
      <button type="button" class="arrow arrow-prev" aria-label="Banner anterior" @click="go(index - 1)">‹</button>
      <button type="button" class="arrow arrow-next" aria-label="Próximo banner" @click="go(index + 1)">›</button>

      <div class="controls">
        <button
          v-for="(s, i) in slides"
          :key="s.id"
          type="button"
          class="dot"
          :class="{ on: i === index }"
          :aria-label="`Ir para o banner ${i + 1}`"
          :aria-current="i === index"
          @click="go(i)"
        ></button>
        <button v-if="!reduceMotion" type="button" class="pause" :aria-label="userPaused ? 'Retomar rotação' : 'Pausar rotação'" @click="userPaused = !userPaused">
          {{ userPaused ? '▶' : '❚❚' }}
        </button>
      </div>
    </template>
  </section>
</template>

<style scoped>
.banner { position: relative; margin: 2% auto; border-radius: 20px; overflow: hidden; background: #eddfd4; }
.slide { display: grid; grid-template-columns: 1fr 1fr; aspect-ratio: 1200 / 440; animation: fade .5s ease; }
@keyframes fade { from { opacity: 0; } to { opacity: 1; } }

.slide-text { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: 5% 8% 5% 14%; }
.kicker { margin: 0 0 2%; text-transform: uppercase; letter-spacing: .14em; font-size: 80%; color: var(--muted); }
.slide-text h1 { margin: 0 0 2%; font-size: 300%; font-family: inherit; font-weight: 800; color: var(--navy); line-height: 1.1; }
.slide-text h1 em { display: block; font-family: var(--serif); font-weight: 400; color: #e0a400; }
.lead { margin: 0 0 4%; color: #4b4f60; max-width: 85%; }

.slide-media { position: relative; background: #d8c3b3; }
.slide-media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.slide-ph { position: absolute; inset: 0; display: grid; place-items: center; background: linear-gradient(150deg, #e8cdb8, #c9a68e); }
.slide-ph span { font-family: var(--serif); font-style: italic; font-size: 600%; color: rgba(31, 42, 68, .35); }

.arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 4.2%; aspect-ratio: 1 / 1; padding: 0; border-radius: 50%; border: 0; background: rgba(255,255,255,.95); box-shadow: var(--shadow); font-size: 170%; line-height: 1; cursor: pointer; color: var(--navy); }
.arrow-prev { left: 1.5%; }
.arrow-next { right: 1.5%; }
.arrow:hover { background: #fff; }

.controls { position: absolute; left: 50%; bottom: 3%; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,.75); padding: 6px 12px; border-radius: 999px; }
.dot { width: 12px; height: 12px; padding: 0; border-radius: 50%; border: 0; background: #b9b3ab; cursor: pointer; transition: width .2s; }
.dot.on { width: 28px; border-radius: 6px; background: var(--gold); }
.pause { border: 0; background: transparent; cursor: pointer; font-size: 70%; color: var(--navy); padding: 4px 6px; margin-left: 4px; }

@media (max-width: 1100px) { .slide-text h1 { font-size: 230%; } }
@media (max-width: 760px) {
  .slide { grid-template-columns: 1fr; aspect-ratio: auto; }
  .slide-media { order: -1; aspect-ratio: 16 / 9; }
  .slide-text { padding: 6% 6% 14%; }
  .slide-text h1 { font-size: 200%; }
  .arrow { width: 11%; top: 16%; }
}
</style>
