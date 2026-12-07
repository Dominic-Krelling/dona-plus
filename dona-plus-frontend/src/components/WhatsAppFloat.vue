<script setup>
// Botão flutuante: abre a conversa direto no WhatsApp da loja.
const NUMBER = '5547997822660' // +55 (47) 99782-2660
const MESSAGE = 'Olá! Vim pelo site da Dona Plus e gostaria de atendimento.'
const href = `https://wa.me/${NUMBER}?text=${encodeURIComponent(MESSAGE)}`
</script>

<template>
  <a class="wa-float" :href="href" target="_blank" rel="noopener noreferrer" aria-label="Falar com a Dona Plus no WhatsApp" title="Fale conosco no WhatsApp">
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M16.04 3C9.4 3 4 8.4 4 15.03c0 2.12.55 4.18 1.6 6L4 29l8.17-1.56a12 12 0 0 0 3.87.64C22.68 28.08 28 22.68 28 16.04 28 9.4 22.68 3 16.04 3Zm0 22.05c-1.2 0-2.37-.2-3.46-.6l-.5-.18-4.85.93.97-4.72-.2-.5a9.9 9.9 0 0 1-1.5-5.3c0-5.5 4.5-10 10.03-10 5.5 0 9.96 4.5 9.96 10.02 0 5.52-4.47 10.35-9.95 10.35Zm5.5-7.5c-.3-.15-1.78-.88-2.05-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.95 1.18-.18.2-.35.22-.65.08-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.18-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.5-.5-.67-.5h-.58c-.2 0-.52.08-.8.38-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.08 4.5.7.3 1.26.5 1.7.62.72.23 1.37.2 1.88.12.57-.08 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.12-.28-.2-.58-.35Z"/>
    </svg>
  </a>
</template>

<style scoped>
.wa-float {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 900;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #25d366;
  color: #fff;
  display: grid;
  place-items: center;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.wa-float:hover { transform: scale(1.08); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.34); }
.wa-float:focus-visible { outline: 3px solid var(--navy, #1f2a4a); outline-offset: 3px; }
@media (max-width: 520px) { .wa-float { right: 14px; bottom: 14px; width: 54px; height: 54px; } }
@media (prefers-reduced-motion: reduce) { .wa-float { transition: none; } }
</style>
