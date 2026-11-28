<script setup>
import { computed, ref, watch } from 'vue'
import { mediaUrl } from '../utils/media'

const props = defineProps({
  image: { type: String, default: null },
  name: { type: String, required: true },
  id: { type: Number, default: 0 }
})

const failed = ref(false)
watch(() => props.image, () => { failed.value = false })

const src = computed(() => (failed.value ? null : mediaUrl(props.image)))
// Sem foto (ou foto quebrada): bloco colorido com a inicial — nunca um "ícone de imagem quebrada".
const hue = computed(() => (props.id * 47 + 330) % 360)
</script>

<template>
  <img v-if="src" class="pimg" :src="src" :alt="name" loading="lazy" @error="failed = true" />
  <div v-else class="pimg pimg--ph" :style="{ '--h': hue }" role="img" :aria-label="`${name} (sem foto)`">
    <span>{{ name.charAt(0).toUpperCase() }}</span>
  </div>
</template>

<style scoped>
.pimg { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: #efe9e0; }
.pimg--ph {
  display: grid; place-items: center;
  background: linear-gradient(160deg, hsl(var(--h) 45% 88%), hsl(var(--h) 40% 74%));
}
.pimg--ph span { font-family: var(--serif); font-size: 3.5rem; font-style: italic; color: hsl(var(--h) 35% 30%); opacity: .8; }
</style>
