import api from './api'

const settingsService = {
  get: async () => (await api.get('/settings')).data,
  update: async (data) => (await api.put('/settings', data)).data,
  // Produits du hero banner (peuplés, dans l'ordre choisi en admin) — legacy
  getBanner: async () => {
    try { return (await api.get('/settings/banner')).data?.products || [] }
    catch { return [] }
  },
  // Config complète du hero banner : { products, slides:[{tag,title,highlight,sub,type,image,products}] }
  getBannerConfig: async () => {
    try { return (await api.get('/settings/banner')).data || { products: [], slides: [] } }
    catch { return { products: [], slides: [] } }
  },
  // Upload d'une image de banner vers R2 → renvoie l'URL
  uploadBannerImage: async (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return (await api.post('/settings/banner-image', fd)).data?.url
  },
}

export default settingsService

// Helper partagé : calcule la livraison selon les settings (même logique que le backend)
// Prix de livraison selon le mode choisi : 'pickup' (איסוף עצמי) ou 'home' (עד הבית)
// (livraison offerte au-dessus du seuil si activé en admin)
export function deliveryPrice(method, productsTotal, settings) {
  if (!method) return 0
  if (settings?.freeShippingEnabled && productsTotal >= Number(settings.freeShippingThreshold || 0)) return 0
  if (method === 'pickup') return Number(settings?.pickupPrice ?? 10)
  return Number(settings?.homeDeliveryPrice ?? 30)
}

export function computeShipping(productsTotal, settings) {
  if (!settings || productsTotal <= 0) return 0
  if (settings.freeShippingEnabled && productsTotal >= Number(settings.freeShippingThreshold || 0)) return 0
  if (settings.shippingType === 'percent') {
    return Math.round((productsTotal * Number(settings.shippingValue || 0) / 100) * 100) / 100
  }
  return Number(settings.shippingValue || 0)
}