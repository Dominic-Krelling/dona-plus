import api from './api'

// RF12 – o corpo é FormData (permite enviar a foto do produto junto)
export const listAdminProducts = (params) => api.get('/admin/products', { params })
export const createProduct = (formData) => api.post('/admin/products', formData, { silent: true })
export const updateProduct = (id, formData) => api.put(`/admin/products/${id}`, formData, { silent: true })
export const deleteProduct = (id) => api.delete(`/admin/products/${id}`)
