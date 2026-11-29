<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

// Textos institucionais de exemplo (o conteúdo final é definido pela cliente).
const PAGES = {
  'quem-somos': ['Quem somos', 'A Dona Plus nasceu para vestir mulheres reais, com moda que valoriza todos os corpos e cabe no dia a dia.'],
  'nossas-lojas': ['Nossas lojas', 'Por enquanto atendemos pela loja online. Em breve divulgaremos os endereços das lojas físicas.'],
  'trocas-e-devolucoes': ['Trocas e devoluções', 'Você pode solicitar a troca ou devolução em até 7 dias após o recebimento. Fale com o atendimento para receber as instruções.'],
  'politica-de-privacidade': ['Política de privacidade', 'Usamos seus dados apenas para processar pedidos e, com o seu consentimento, enviar novidades. Você pode pedir a exclusão a qualquer momento.'],
  'termos-de-uso': ['Termos de uso', 'Ao usar a loja você concorda em fornecer informações verdadeiras e em usar o site de forma lícita.']
}

const route = useRoute()
const page = computed(() => PAGES[route.params.page] || null)
</script>

<template>
  <div class="container narrow">
    <template v-if="page">
      <header class="page-head"><h1>{{ page[0] }}</h1></header>
      <p class="card">{{ page[1] }}</p>
    </template>
    <div v-else class="state-box">
      <p>Página não encontrada.</p>
      <RouterLink :to="{ name: 'home' }" class="btn btn-outline btn-sm">Voltar ao início</RouterLink>
    </div>
  </div>
</template>

<style scoped>.narrow { width: 66%; }
@media (max-width: 860px) { .narrow { width: 88%; } }</style>
