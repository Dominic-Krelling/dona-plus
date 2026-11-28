export const STORAGE_KEYS = {
  TOKEN: 'donaplus_token',
  USER: 'donaplus_user'
}

export const MESSAGES = {
  REQUEST_ERROR: 'Não foi possível concluir a operação. Tente novamente.',
  NETWORK_ERROR: 'Sem conexão com o servidor. Verifique sua internet.',
  LOGIN_REQUIRED: 'Entre na sua conta para continuar.'
}

export const TOAST_DURATION = { SUCCESS: 3000, ERROR: 5000, INFO: 3500 }

export const PAYMENT_METHODS = [
  { value: 'pix', label: 'Pix' },
  { value: 'credit_card', label: 'Cartão de crédito' },
  { value: 'boleto', label: 'Boleto bancário' }
]

export const MAX_QUANTITY = 10

// Menu principal (Interface 1 do relatório)
export const MENU = [
  { label: 'Início', to: { name: 'home' } },
  { label: 'Feminino', to: { name: 'catalog', query: { line: 'feminino' } } },
  { label: 'Plus Size', to: { name: 'catalog', query: { line: 'plus' } } },
  { label: 'Acessórios', to: { name: 'catalog', query: { category: 'acessorios' } } },
  { label: 'Promoções', to: { name: 'catalog', query: { promo: 'true' } } },
  { label: 'Novidades', to: { name: 'catalog', query: { isNew: 'true' } } }
]
