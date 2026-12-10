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

---

## Pagamentos (Mercado Pago – Checkout Transparente)

Pix, cartão de crédito (até 6x, parcela mínima R$ 50) e boleto, via **Orders API** do Mercado Pago.

### Fluxo
1. `POST /api/orders` grava o pedido como `pending_payment`, **reserva o estoque** e esvazia o carrinho.
2. O servidor cria a cobrança no Mercado Pago (`POST /v1/orders`, com `X-Idempotency-Key`).
3. Cartão aprovado → `paid`. Recusado → HTTP 402 com o motivo, estoque e carrinho voltam. Pix/boleto → `pending_payment` com QR/linha digitável.
4. O status final chega por **webhook** (`POST /api/payments/webhook`, assinatura validada) e, como reserva, por consulta ao Mercado Pago quando a tela do pedido é aberta (`GET /api/orders/:id`) e por uma varredura a cada 10 min (pedidos vencidos são cancelados e o estoque devolvido).
5. Status: `pending_payment → paid | failed | canceled`, `paid → refunded`. Pix pago depois de cancelado volta a `paid` e reserva o estoque de novo.

### Configuração (.env da API)
```
MP_ACCESS_TOKEN=   # painel Mercado Pago > Suas integrações > Credenciais (SENHA: só no servidor)
MP_PUBLIC_KEY=     # chave pública (o front a recebe em GET /api/payments/config)
MP_WEBHOOK_SECRET= # painel > Webhooks > assinatura secreta
```
Webhook: em Suas integrações > Webhooks, URL `https://SEU-DOMINIO/api/payments/webhook`, evento **Order**. Em desenvolvimento use um túnel HTTPS (ex.: cloudflared/ngrok).
Comece com as credenciais de **teste**, depois troque pelas de produção.

### Sem conta (modo simulado)
`npm run fake-mp` sobe um Mercado Pago falso em :4000. No `.env`: `MP_API_URL=http://localhost:4000`, `MP_ACCESS_TOKEN=fake`, `MP_WEBHOOK_STRICT=false`.
Pagar um Pix/boleto: `curl -X POST http://localhost:4000/_sim/<id>/pay` (`/expire` para vencer). Cartão terminado em `0000` é recusado.

### Banco (se as tabelas já existem) — ALTER
```sql
USE donaplus_db;
ALTER TABLE orders
  ADD COLUMN cpf VARCHAR(11) NULL,
  ADD COLUMN mp_order_id VARCHAR(40) NULL,
  ADD COLUMN mp_payment_id VARCHAR(40) NULL,
  ADD COLUMN payment_status_detail VARCHAR(60) NULL,
  ADD COLUMN pix_qr_code TEXT NULL,
  ADD COLUMN pix_qr_code_base64 MEDIUMTEXT NULL,
  ADD COLUMN ticket_url VARCHAR(500) NULL,
  ADD COLUMN boleto_digitable_line VARCHAR(120) NULL,
  ADD COLUMN boleto_barcode VARCHAR(120) NULL,
  ADD COLUMN payment_expires_at DATETIME NULL,
  ADD COLUMN paid_at DATETIME NULL,
  ADD COLUMN stock_released TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN idempotency_key VARCHAR(36) NULL,
  MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending_payment',
  ADD INDEX idx_orders_mp (mp_order_id),
  ADD INDEX idx_orders_status (status);
```
(Se faltarem `cep`, `shipping_uf`, `shipping_region`, adicione-as também.) Pedidos antigos com status `confirmed` são tratados como pagos.

---

## Importar a listagem de estoque da loja

O arquivo `scripts/data/estoque.json` vem da listagem de estoque em PDF (código, nome, tamanho, estoque, custo e preço de venda).

```
npm run import-estoque                 # publica só o que tem estoque > 0
npm run import-estoque -- --todos      # publica todos (sem estoque aparece "Esgotado")
npm run import-estoque -- --sem-demo   # oculta os produtos de demonstração
npm run import-estoque -- --simular    # só mostra o resumo
```
- Cada item é identificado pelo código (`sku`), então pode rodar de novo: em produtos existentes só **estoque e preço** são atualizados.
- Estoque negativo no sistema da loja vira 0. O custo não é gravado.
- Categorias são deduzidas pelo nome (Vestidos, Blusas, Calças, Conjuntos, Macacões, Saias, Shorts e Bermudas, Casacos e Jaquetas, Acessórios).
- Produtos entram sem foto (aparece a inicial colorida). Envie as fotos pelo painel `/admin/produtos`.
- Antes da primeira importação, rode no banco:
```sql
USE donaplus_db;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku VARCHAR(30) NULL, ADD UNIQUE INDEX IF NOT EXISTS sku (sku);
```

## Administradores e catálogo (painel)

- `GET /api/admin/users?search=&role=admin` lista usuários; `POST /api/admin/users` cria um administrador novo (nome, e-mail, senha); `PATCH /api/admin/users/:id/admin` com `{ "isAdmin": true|false }` promove ou remove o acesso de quem já tem conta.
- Regras: ninguém altera o próprio acesso, sempre deve restar ao menos um administrador ativo, conta bloqueada não vira administradora, e-mail repetido retorna 409.
- `GET /api/admin/products` lista TODOS os produtos (visíveis, ocultos e sem estoque) com `?search=` (nome ou código), `status=active|inactive`, `stock=out|in`, `category=` e devolve `summary` (total/visíveis/ocultos/sem estoque).
- Para publicar uma peça oculta: Painel → Produtos → "Mostrar" (ou ajuste o estoque direto na linha). Não precisa de ALTER no banco.
- O primeiro administrador continua sendo criado por `npm run seed` (SEED_ADMIN_EMAIL/PASSWORD) ou `npm run set-admin`.

### Criar administrador no Railway (sem terminal)
No serviço da API → Variables, adicione `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD`. No próximo deploy a API cria (ou promove) esse administrador; o log mostra "Administrador criado: ...". Depois pode apagar as variáveis. Não altera a senha de contas existentes.
