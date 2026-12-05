// Regras fixas da Dona Plus. As regras comerciais (frete, parcelas, cupom) vêm do
// relatório validado com o cliente (Interface 1: faixa de benefícios).
module.exports = {
  VALIDATION: {
    FULL_NAME_MIN: 3,
    FULL_NAME_MAX: 100,
    PASSWORD_MIN: 6,
    PRODUCT_NAME_MIN: 3,
    PRODUCT_NAME_MAX: 150,
    PRODUCT_DESCRIPTION_MAX: 2000,
    PRICE_MAX: 100000,
    STOCK_MAX: 100000,
    IMAGE_MAX_BYTES: 5 * 1024 * 1024
  },

  SEARCH: {
    MIN_LENGTH: 2,
    MAX_LENGTH: 100
  },

  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 12,
    MAX_LIMIT: 50
  },

  PRODUCT: {
    // novidades = ordenar pela data de cadastro; "isNew" vale por NEW_DAYS dias
    SORTS: ['new', 'best', 'price_asc', 'price_desc'],
    DEFAULT_SORT: 'new',
    // "feminino" = todas as categorias de roupa (menos acessórios); "plus" = Plus Size
    LINES: ['feminino', 'plus'],
    ACCESSORIES_SLUG: 'acessorios',
    NEW_DAYS: 30,
    DEFAULT_STOCK: 50
  },

  CART: {
    MAX_QUANTITY_PER_ITEM: 10
  },

  STORE: {
    FREE_SHIPPING_MIN: 199,
    MAX_INSTALLMENTS: 6,
    // Parcela mínima: R$ 50 → 1x; R$ 100 → até 2x; R$ 150 → até 3x ... (limitado a MAX_INSTALLMENTS)
    MIN_INSTALLMENT_VALUE: 50,
    WELCOME_COUPON: 'BEMVINDA',
    WELCOME_DISCOUNT_PERCENT: 5
  },

  // Frete por região do CEP de destino (valores de exemplo: ajuste conforme a loja).
  // Compras a partir de STORE.FREE_SHIPPING_MIN têm frete grátis em qualquer região.
  SHIPPING: {
    REGIONS: {
      Sudeste: { fee: 19.9, minDays: 3, maxDays: 6 },
      Sul: { fee: 24.9, minDays: 4, maxDays: 8 },
      Nordeste: { fee: 29.9, minDays: 5, maxDays: 9 },
      'Centro-Oeste': { fee: 29.9, minDays: 5, maxDays: 9 },
      Norte: { fee: 39.9, minDays: 7, maxDays: 12 }
    }
  },

  PAYMENT: {
    // validade da cobrança (ISO 8601): Pix de 30 min a 30 dias; boleto de 1 a 30 dias
    PIX_EXPIRATION: 'PT2H',
    PIX_EXPIRATION_MS: 2 * 60 * 60 * 1000,
    BOLETO_EXPIRATION: 'P3D',
    BOLETO_EXPIRATION_MS: 3 * 24 * 60 * 60 * 1000,
    // tolerância antes de a varredura cancelar sozinha um pedido vencido (o Mercado Pago avisa antes)
    PIX_GRACE_MS: 30 * 60 * 1000,
    BOLETO_GRACE_MS: 4 * 24 * 60 * 60 * 1000,
    // cobrança que nunca chegou a ser criada no gateway é encerrada depois deste tempo
    ORPHAN_AFTER_MS: 15 * 60 * 1000,
    SWEEP_EVERY_MS: 10 * 60 * 1000,
    RECONCILE_MIN_INTERVAL_MS: 5000
  },

  ORDER: {
    PAYMENT_METHODS: ['pix', 'credit_card', 'boleto'],
    // pending_payment → paid | failed | canceled (expirou/cancelado) ; paid → refunded
    // ('confirmed' = pedidos antigos de antes da integração: tratados como pagos)
    STATUS: {
      PENDING: 'pending_payment',
      PAID: 'paid',
      FAILED: 'failed',
      CANCELED: 'canceled',
      REFUNDED: 'refunded'
    }
  },

  CATEGORIES: [
    { name: 'Vestidos', slug: 'vestidos', description: 'Beleza para todas as ocasiões.' },
    { name: 'Blusas', slug: 'blusas', description: 'Conforto e estilo no seu dia a dia.' },
    { name: 'Calças', slug: 'calcas', description: 'Modelagens que valorizam você.' },
    { name: 'Acessórios', slug: 'acessorios', description: 'Detalhes que completam o look.' },
    { name: 'Conjuntos', slug: 'conjuntos', description: 'Peças que combinam entre si.' },
    { name: 'Macacões', slug: 'macacoes', description: 'Macacões e macaquinhos.' },
    { name: 'Saias', slug: 'saias', description: 'Do midi ao mini, para cada ocasião.' },
    { name: 'Shorts e Bermudas', slug: 'shorts-bermudas', description: 'Frescor e conforto.' },
    { name: 'Casacos e Jaquetas', slug: 'casacos-jaquetas', description: 'Blazers, jaquetas e casacos.' },
    { name: 'Outros', slug: 'outros', description: 'Outras peças.' }
  ]
}
