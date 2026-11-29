# Dona Plus — Front-end

Vue 3 + Vite + Pinia + Vue Router + Axios. CSS próprio (sem CDN), responsivo e acessível.

## Como rodar
1. Suba a API (veja o README da API).
2. `cp .env.example .env` (`VITE_API_URL=http://localhost:3000/api`)
3. `npm install` e `npm run dev` → http://localhost:5173

## Telas
Início (banner, benefícios, categorias, novidades, mais vendidos) · Catálogo com busca, categorias, promoções, ordenação e paginação · Produto · Favoritos · Carrinho · Checkout (revisão, endereço, pagamento, cupom) · Meus pedidos · Atendimento/FAQ · Institucional · Login/Cadastro · Admin de produtos (`/admin/produtos`) · Newsletter no rodapé.

## Banner da área inicial
O carrossel do topo da home lê `GET /api/banners`. A administradora cadastra, ordena, ativa/desativa e troca a imagem em `/admin/banners` (imagem recomendada 1200×760 px). Sem nenhum banner ativo, aparece um banner padrão.

## Logo
O logo oficial (vertical, branco) já está aplicado: `src/assets/logo.png` (usado no cabeçalho e no rodapé) e `public/logo.png`. Para trocar, substitua esses dois arquivos mantendo o nome.

## Imagens
Produtos sem foto mostram um bloco colorido com a inicial. Cadastre fotos pelo painel admin.
