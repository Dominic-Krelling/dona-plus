import api from './api'

export const getPaymentConfig = () => api.get('/payments/config', { silent: true })
export const getOrderById = (id) => api.get(`/orders/${id}`, { silent: true })
export const cancelOrderById = (id) => api.post(`/orders/${id}/cancel`, undefined, { silent: true })
