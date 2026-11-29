import api from './api'

// params só com valores preenchidos (não manda ?search= vazio)
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))

export const getProducts = (params) => api.get('/products', { params: clean(params) })
export const getProduct = (id) => api.get(`/products/${id}`)
export const getNewProducts = () => api.get('/products/new')
export const getBestSellers = () => api.get('/products/best-sellers')
export const getCategories = () => api.get('/categories')
export const getStoreInfo = () => api.get('/store-info')
export const getSupport = () => api.get('/support')
export const subscribeNewsletter = (payload) => api.post('/newsletter', payload, { silent: true })

// Banners ativos da área inicial (carrossel da home)
export const getBanners = () => api.get('/banners')

// Cotação de frete pelo CEP de destino
export const quoteShipping = (cep) => api.post('/shipping/quote', { cep }, { silent: true })
