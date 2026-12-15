'use client'
import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem('tataphone-auth')
    if (raw) {
      const parsed = JSON.parse(raw)
      const token = parsed?.state?.token
      // n'envoie le header QUE si le token ressemble à un JWT (3 segments)
      if (token && typeof token === 'string' && token.split('.').length === 3) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
  } catch {}
  if (config.data instanceof FormData) delete config.headers['Content-Type']
  return config
})

// Après une modification faite dans l'admin (produits, import, photos, bannières, réglages…),
// on demande à Next de régénérer les pages → le site affiche les changements tout de suite
// (sinon : jusqu'à 2–5 min de cache). Regroupé : 1 seul appel même après 30 modifications d'affilée.
const CONTENT_PATHS = /^\/?(products|settings|promotions|meta|categories|banner|images)/
let revalidateTimer = null
function scheduleRevalidate(config) {
  try {
    const method = (config?.method || 'get').toLowerCase()
    if (method === 'get' || !CONTENT_PATHS.test(config?.url || '')) return
    if (typeof window === 'undefined' || !window.location.pathname.startsWith('/admin')) return
    const auth = config.headers?.Authorization
    if (!auth) return
    clearTimeout(revalidateTimer)
    revalidateTimer = setTimeout(() => {
      fetch('/revalidate', { method: 'POST', headers: { Authorization: auth } }).catch(() => {})
    }, 1500)
  } catch {}
}

api.interceptors.response.use(
  r => { scheduleRevalidate(r.config); return r },
  (error) => {
    const status = error?.response?.status
    // 401/422 = token invalide/expiré → on nettoie sans crasher
    if (status === 401 || status === 422) {
      try {
        const raw = localStorage.getItem('tataphone-auth')
        if (raw) {
          const parsed = JSON.parse(raw)
          // garde le user mais purge le token cassé
          parsed.state = { ...(parsed.state || {}), token: null }
          localStorage.setItem('tataphone-auth', JSON.stringify(parsed))
        }
      } catch {}
    }
    return Promise.reject(error)
  }
)

export default api
