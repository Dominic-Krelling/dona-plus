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
    SHIPPING_FEE: 19.9,
    MAX_INSTALLMENTS: 6,
    WELCOME_COUPON: 'BEMVINDA',
    WELCOME_DISCOUNT_PERCENT: 5
  },

  ORDER: {
    PAYMENT_METHODS: ['pix', 'credit_card', 'boleto'],
    STATUS: { CONFIRMED: 'confirmed' }
  },

  CATEGORIES: [
    { name: 'Vestidos', slug: 'vestidos', description: 'Beleza para todas as ocasiões.' },
    { name: 'Blusas', slug: 'blusas', description: 'Conforto e estilo no seu dia a dia.' },
    { name: 'Calças', slug: 'calcas', description: 'Modelagens que valorizam você.' },
    { name: 'Acessórios', slug: 'acessorios', description: 'Detalhes que completam o look.' }
  ]
}
