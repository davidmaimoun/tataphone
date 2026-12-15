
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

async function apiGet(path, { revalidate = 60 } = {}) {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate } })
    if (!res.ok) throw new Error(`API ${res.status}`)
    return await res.json()
  } catch (err) {
    console.error('API error:', path, err.message)
    return null
  }
}

// Construit une query string en gardant le slash final avant le ?
function withQuery(base, params = {}) {
  const qs = new URLSearchParams(params).toString()
  return qs ? `${base}?${qs}` : base
}

const productService = {
  async getAll(params = {}) {
    const data = await apiGet(withQuery('/products/', params))
    return data || { products: [] }
  },

  async getById(id) {
    const data = await apiGet(`/products/${id}`)
    if (!data) return null
    // Robuste : accepte { product: {...} } OU le produit directement {...}
    return data.product || data
  },

  // Settings publics, lus CÔTÉ SERVEUR (home : tuiles promo). Le service settings client utilise axios.
  async getPublicSettings() {
    return (await apiGet('/settings/', { revalidate: 60 })) || {}
  },

  // Marques + logos (bande défilante de l'accueil)
  async getBrandLogos() {
    const data = await apiGet('/meta/brands/logos', { revalidate: 300 })
    return data?.items || []
  },

  // Promotions publiques (campagnes + prix spéciaux) — l'accueil affiche les campagnes en premier
  async getPromotions() {
    const data = await apiGet('/promotions/', { revalidate: 60 })
    return Array.isArray(data) ? data : []
  },

  async getBestsellers(limit = 10) {
    const data = await apiGet(withQuery('/products/bestsellers', { limit }))
    return data || { products: [] }
  },
 
  async getTopRated(limit = 12) {
    const data = await apiGet(withQuery('/products/top-rated', { limit }))
    return data || { products: [] }
  },

  async getRecommended(ids = []) {
    if (!ids.length) return { products: [] }
    const data = await apiGet(withQuery('/products/recommended/', { ids: ids.join(',') }))
    return data || { products: [] }
  },


  async getRelated(id) {
    const data = await apiGet(`/products/${id}/related`)
    return data || { products: [] }
  },

  // ⚠ L'API plafonne `limit` à 48 par page → on parcourt les pages.
  async getAllPaged(params = {}, { revalidate = 3600, maxPages = 200 } = {}) {
    const all = []
    for (let page = 1; page <= maxPages; page++) {
      const data = await apiGet(withQuery('/products/', { ...params, limit: 48, page }), { revalidate })
      const list = data?.products || []
      all.push(...list)
      if (list.length < 48) break
    }
    return all
  },

  async getAllIds() {
    return (await this.getAllPaged()).map(p => p._id)
  },

  // Tous les produits d'une catégorie (pages catégories /c/[slug])
  async getAllInCategory(name) {
    return this.getAllPaged({ cat: name, sort: '-salesCount' }, { revalidate: 300, maxPages: 20 })
  },

    async smartSearch(q, limit = 12) {
    const data = await apiGet(withQuery('/products/smart-search', { q, limit }))
    return data || { products: [], related: [], parsed: {} }
  },
}

export default productService

// ── Admin mutations (client-side, via axios api) ──
// Importé dynamiquement pour éviter d'inclure axios dans le bundle SSR.
export const productAdmin = {
  async getImportSchema() { const { default: api } = await import('./api'); return api.get('/products/import-schema').then(r => r.data) },
  async create(payload) { const { default: api } = await import('./api'); return api.post('/products/', payload).then(r => r.data) },
  async update(id, payload) { const { default: api } = await import('./api'); return api.put(`/products/${id}`, payload).then(r => r.data) },
  async remove(id) { const { default: api } = await import('./api'); return api.delete(`/products/${id}`).then(r => r.data) },
  async importJson(products, overwriteSku = false) { const { default: api } = await import('./api'); return api.post('/products/import-json', { products, overwriteSku }).then(r => r.data) },
  async importExcel(formData) { const { default: api } = await import('./api'); return api.post('/products/import', formData).then(r => r.data) },
  async uploadPhotos(id, formData) { const { default: api } = await import('./api'); return api.post(`/products/${id}/photos`, formData).then(r => r.data) },
}
