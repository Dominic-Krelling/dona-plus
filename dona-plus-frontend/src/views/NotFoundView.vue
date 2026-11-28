<template>
  <div class="container state-box">
    <h1>Página não encontrada</h1>
    <p>O endereço que você tentou acessar não existe.</p>
    <RouterLink :to="{ name: 'home' }" class="btn btn-primary">Voltar ao início</RouterLink>
  </div>
</template>
