<script setup>
import { nextTick, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, required: true },
  message: { type: String, default: '' },
  confirmText: { type: String, default: 'Confirmar' },
  danger: { type: Boolean, default: false },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'confirm'])

const dialog = ref(null)

function close() {
  if (!props.busy) emit('update:modelValue', false)
}

watch(() => props.modelValue, async (open) => {
  if (open) {
    await nextTick()
    dialog.value?.querySelector('.btn-outline')?.focus()
  }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="modelValue" class="overlay" @click.self="close" @keydown.esc="close">
      <div ref="dialog" class="dialog" role="dialog" aria-modal="true" :aria-label="title">
        <h2>{{ title }}</h2>
        <p v-if="message">{{ message }}</p>
        <slot />
        <div class="actions">
          <button type="button" class="btn btn-outline" :disabled="busy" @click="close">Cancelar</button>
          <button type="button" class="btn" :class="danger ? 'btn-danger' : 'btn-primary'" :disabled="busy" @click="emit('confirm')">
            {{ busy ? 'Aguarde…' : confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay { position: fixed; inset: 0; background: rgba(21, 29, 49, .6); display: grid; place-items: center; z-index: 3000; padding: 16px; overflow-y: auto; }
.dialog { background: #fff; border-radius: 16px; padding: 24px; width: min(520px, 100%); max-height: 92vh; overflow-y: auto; }
.dialog h2 { font-size: 1.4rem; }
.actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
</style>
