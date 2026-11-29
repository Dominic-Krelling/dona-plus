import api from './api'

// favoritos (RF06)
export const getFavorites = () => api.get('/favorites')
export const toggleFavorite = (productId) => api.post(`/favorites/${productId}/toggle`, undefined, { silent: true })

// carrinho (RF07)
export const getCart = () => api.get('/cart')
export const addToCart = (productId, quantity = 1) => api.post('/cart/items', { productId, quantity })
export const setCartQuantity = (itemId, quantity) => api.patch(`/cart/items/${itemId}`, { quantity })
export const removeCartItem = (itemId) => api.delete(`/cart/items/${itemId}`)

// pedidos (RF11)
export const getOrderSummary = (couponCode, cep) => api.post('/orders/summary', { couponCode, cep }, { silent: true })
export const createOrder = (payload) => api.post('/orders', payload, { silent: true })
export const getOrders = (params) => api.get('/orders', { params })
