<script setup>
import { useToast } from '../composables/useToast'

const { toasts, remove } = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="toast-container" aria-live="polite">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`toast--${toast.type}`"
        :role="toast.type === 'error' ? 'alert' : 'status'"
        @click="remove(toast.id)"
      >
        <span class="toast-message">{{ toast.message }}</span>
        <button type="button" class="toast-close" aria-label="Fechar aviso" @click.stop="remove(toast.id)">×</button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-container { position: fixed; top: 16px; right: 16px; z-index: 4000; display: flex; flex-direction: column; gap: 10px; width: min(380px, calc(100vw - 32px)); pointer-events: none; }
.toast { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 10px; background: #fff; border-left: 5px solid var(--navy); box-shadow: 0 8px 24px rgba(0,0,0,.22); pointer-events: auto; cursor: pointer; }
.toast--success { border-left-color: var(--ok); }
.toast--error { border-left-color: var(--danger); }
.toast-message { flex: 1; overflow-wrap: anywhere; }
.toast-close { border: 0; background: transparent; font-size: 1.3rem; line-height: 1; color: #777; cursor: pointer; }
</style>
