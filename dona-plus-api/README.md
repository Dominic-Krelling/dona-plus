# Dona Plus — API

Back-end do e-commerce Dona Plus (Node.js, Express 5, Sequelize, MariaDB/MySQL, JWT).

## Como rodar
1. Crie o banco no HeidiSQL: `CREATE DATABASE donaplus_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
2. `cp .env.example .env` e ajuste `DB_*` e `JWT_SECRET`.
3. `npm install`
4. `npm run seed` (cria tabelas, categorias, 37 produtos de exemplo com ilustrações e 3 banners; pode rodar mais de uma vez sem duplicar). Para já criar a administradora:
   `SEED_ADMIN_EMAIL=admin@donaplus.com SEED_ADMIN_PASSWORD=Admin123 npm run seed`
5. `npm run dev` → http://localhost:3000/api/health

Promover alguém a admin: `node scripts/setAdmin.js email@exemplo.com` (`off` remove).

## Requisitos × rotas
| RF | Rota |
|---|---|
| RF01 cadastro | `POST /api/auth/register` |
| RF02 login | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| RF03 catálogo | `GET /api/products`, `GET /api/products/:id` |
| RF04 pesquisa | `GET /api/products?search=` (mín. 2 letras) |
| RF05 categorias | `GET /api/categories`, `GET /api/products?category=slug`, `?line=feminino\|plus` |
| RF06 favoritos | `GET /api/favorites`, `POST /api/favorites/:productId/toggle` |
| RF07 carrinho | `GET /api/cart`, `POST /api/cart/items`, `PATCH/DELETE /api/cart/items/:id` |
| RF08 promoções | `GET /api/products?promo=true` (preço anterior + `discountPercent`) |
| RF09 novidades | `GET /api/products/new`, `?isNew=true` |
| RF10 mais vendidos | `GET /api/products/best-sellers`, `?sort=best` |
| RF11 compra | `POST /api/orders/summary`, `POST /api/orders`, `GET /api/orders`, `GET /api/orders/:id` |
| RF12 admin | `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id` (só admin) |
| RF13 newsletter | `POST /api/newsletter` `{email, consent:true}` |
| Banner da home | `GET /api/banners` (público, só ativos) · admin: `GET/POST /api/admin/banners`, `PUT/DELETE /api/admin/banners/:id` |
| RF14 atendimento | `GET /api/support`, `GET /api/store-info` |

## Regras comerciais (config/constants.js)
Frete por região do CEP (grátis ≥ R$ 199; tabela em config/constants.js) · parcela mínima de R$ 50 (até 6x sem juros) · cupom BEMVINDA = 5% só na 1ª compra.

## Observações
- Dinheiro calculado em centavos; pedido guarda cópia de nome/preço dos itens.
- Compra em transação com trava de estoque; vendas alimentam "Mais vendidos".
- Papel de admin e bloqueio são lidos do banco a cada requisição (não do token).
- Imagens: upload (JPG/PNG/WEBP, 5 MB) em `public/uploads/products` ou URL externa.
- Testada com SQLite de laboratório (76 verificações); **não** testada em MariaDB real.
