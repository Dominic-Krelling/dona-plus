<template>
  <nav class="admin-nav" aria-label="Administração">
    <RouterLink :to="{ name: 'admin-products' }">Produtos</RouterLink>
    <RouterLink :to="{ name: 'admin-banners' }">Banners</RouterLink>
    <RouterLink :to="{ name: 'admin-users' }">Administradores</RouterLink>
  </nav>
</template>

<style scoped>
.admin-nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 0; }
.admin-nav a { padding: 8px 18px; border-radius: 999px; border: 1.5px solid var(--navy); text-decoration: none; font-weight: 600; color: var(--navy); }
.admin-nav a.router-link-active { background: var(--navy); color: #fff; }
</style>
