import api from './api'

export const register = (payload) => api.post('/auth/register', payload, { silent: true })
export const login = (payload) => api.post('/auth/login', payload, { silent: true })
export const logout = () => api.post('/auth/logout', undefined, { silent: true })
export const me = () => api.get('/auth/me', { silent: true })
