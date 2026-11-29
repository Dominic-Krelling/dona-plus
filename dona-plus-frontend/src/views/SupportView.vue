<script setup>
import { onMounted } from 'vue'
import { useAsyncData } from '../composables/useAsyncData'
import { getSupport } from '../services/catalogService'

const support = useAsyncData(async () => (await getSupport()).data, null)
onMounted(() => support.load())
</script>

<template>
  <div class="container narrow">
    <header class="page-head"><h1>Central de atendimento</h1><p>Estamos aqui para ajudar você.</p></header>

    <div v-if="support.loading.value && !support.data.value" class="state-box">Carregando…</div>
    <div v-else-if="support.error.value" class="state-box" role="alert">
      {{ support.error.value }}
      <div><button type="button" class="btn btn-outline btn-sm" @click="support.load()">Tentar novamente</button></div>
    </div>

    <template v-else-if="support.data.value">
      <section id="contato" class="card block" aria-labelledby="h-contato">
        <h2 id="h-contato">Fale conosco</h2>
        <dl class="contacts">
          <div v-for="c in support.data.value.contacts" :key="c.label"><dt>{{ c.label }}</dt><dd>{{ c.value }}</dd></div>
        </dl>
      </section>

      <section id="faq" class="card block" aria-labelledby="h-faq">
        <h2 id="h-faq">Perguntas frequentes</h2>
        <details v-for="f in support.data.value.faq" :key="f.question" class="faq">
          <summary>{{ f.question }}</summary>
          <p>{{ f.answer }}</p>
        </details>
      </section>
    </template>
  </div>
</template>

<style scoped>
.narrow { width: 66%; }
@media (max-width: 860px) { .narrow { width: 88%; } }
.block { margin-bottom: 18px; scroll-margin-top: 140px; }
.contacts { margin: 0; display: grid; gap: 10px; }
.contacts div { display: flex; gap: 12px; }
.contacts dt { font-weight: 700; min-width: 90px; }
.contacts dd { margin: 0; }
.faq { border-bottom: 1px solid var(--line); padding: 10px 0; }
.faq summary { cursor: pointer; font-weight: 600; }
.faq p { margin: 8px 0 0; color: #444; }
</style>
