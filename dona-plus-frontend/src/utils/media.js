// Imagens enviadas pelo admin vêm como "/uploads/..." (servidas pela API);
// URLs completas (http...) passam direto.
const apiOrigin = String(import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/api\/?$/, '')

export function mediaUrl(path) {
  if (!path) return null
  return /^https?:\/\//i.test(path) ? path : apiOrigin + path
}
