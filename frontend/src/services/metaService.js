import api from './api'

const metaService = {
  get: (col) => api.get(`/meta/${col}`).then(r => { const v = r.data?.[col] ?? r.data; return Array.isArray(v) ? v : [] }).catch(() => []),
  add: (col, name) => api.post(`/meta/${col}`, { name }).then(r => r.data),
  delete: (col, name) => api.delete(`/meta/${col}/${encodeURIComponent(name)}`).then(r => r.data),
  getColors: () => api.get('/products/meta/colors').then(r => r.data.colors || r.data || []).catch(() => []),
  // Images de catégories
  getCategoryImages: () => api.get('/meta/categories/images').then(r => r.data.items || []).catch(() => []),
  setCategoryImage: (name, image) => api.put('/meta/categories/image', { name, image }).then(r => r.data),
  // Logos des marques (bande défilante de l'accueil)
  getBrandLogos: () => api.get('/meta/brands/logos').then(r => r.data.items || []).catch(() => []),
  setBrandLogo: (name, data) => api.put('/meta/brands/logo', { name, ...data }).then(r => r.data),
}
export default metaService
