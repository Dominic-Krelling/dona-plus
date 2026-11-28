# Dona Plus — Front-end

Vue 3 + Vite + Pinia + Vue Router + Axios. CSS próprio (sem CDN), responsivo e acessível.

## Como rodar
1. Suba a API (veja o README da API).
2. `cp .env.example .env` (`VITE_API_URL=http://localhost:3000/api`)
3. `npm install` e `npm run dev` → http://localhost:5173

## Telas
Início (banner, benefícios, categorias, novidades, mais vendidos) · Catálogo com busca, categorias, promoções, ordenação e paginação · Produto · Favoritos · Carrinho · Checkout (revisão, endereço, pagamento, cupom) · Meus pedidos · Atendimento/FAQ · Institucional · Login/Cadastro · Admin de produtos (`/admin/produtos`) · Newsletter no rodapé.

## Logo
O novo logo aprovado na validação (16/10/2026) não veio no PDF. Substitua `src/assets/logo.svg` e `public/logo.svg` (mesmo nome) e o site inteiro atualiza.

## Imagens
Produtos sem foto mostram um bloco colorido com a inicial. Cadastre fotos pelo painel admin.
