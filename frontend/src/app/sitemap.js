// Next génère automatiquement /sitemap.xml à partir de ce fichier.
// Contient : pages principales, pages catégories (/c/...), TOUTES les fiches produits.
// Pas d'URL avec « ?paramètre » : Google les traite comme des doublons.
import productService from '@/services/productService'
import { SITE, CATEGORIES } from '@/lib/seo'
import { productHref } from '@/lib/seo'

export const revalidate = 3600   // régénéré au plus une fois par heure

export default async function sitemap() {
  const base = SITE.url
  const now = new Date()

  const staticPages = [
    { url: `${base}/`,         lastModified: now, changeFrequency: 'daily',   priority: 1.0 },
    { url: `${base}/products`, lastModified: now, changeFrequency: 'daily',   priority: 0.9 },
    { url: `${base}/about`,    lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/contact`,  lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/terms`,    lastModified: now, changeFrequency: 'yearly',  priority: 0.2 },
    { url: `${base}/privacy`,  lastModified: now, changeFrequency: 'yearly',  priority: 0.2 },
  ]

  const categoryPages = CATEGORIES.map(c => ({
    url: `${base}/c/${c.slug}`, lastModified: now, changeFrequency: 'daily', priority: 0.9,
  }))

  let productPages = []
  try {
    const products = await productService.getAllPaged()
    productPages = products.map(p => ({
      url: `${base}${productHref(p)}`,
      lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
      changeFrequency: 'weekly',
      priority: 0.7,
    }))
  } catch {}

  return [...staticPages, ...categoryPages, ...productPages]
}
