import api from './api'

// RF12 – o corpo é FormData (permite enviar a foto do produto junto)
export const listAdminProducts = (params) => api.get('/admin/products', { params })
export const createProduct = (formData) => api.post('/admin/products', formData, { silent: true })
export const updateProduct = (id, formData) => api.put(`/admin/products/${id}`, formData, { silent: true })
export const deleteProduct = (id) => api.delete(`/admin/products/${id}`)

// Banners da área inicial (corpo FormData: permite enviar a imagem junto)
export const listAdminBanners = () => api.get('/admin/banners')
export const createBanner = (formData) => api.post('/admin/banners', formData, { silent: true })
export const updateBanner = (id, formData) => api.put(`/admin/banners/${id}`, formData, { silent: true })
export const deleteBanner = (id) => api.delete(`/admin/banners/${id}`)

// Alteração rápida (só o que mudou): visibilidade e estoque direto na lista
export const patchProduct = (id, data) => api.put(`/admin/products/${id}`, data, { silent: true })

// Usuários e administradores
export const listAdminUsers = (params) => api.get('/admin/users', { params })
export const createAdminUser = (data) => api.post('/admin/users', data, { silent: true })
export const setUserAdmin = (id, isAdmin) => api.patch(`/admin/users/${id}/admin`, { isAdmin }, { silent: true })
