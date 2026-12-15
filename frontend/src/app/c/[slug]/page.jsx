import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, SlidersHorizontal } from 'lucide-react'
import productService from '@/services/productService'
import ProductCard from '@/components/product/ProductCard'
import { CATEGORIES, SITE, getCategoryBySlug, categoryHref, breadcrumbLd } from '@/lib/seo'
import { productHref } from '@/lib/seo'

// ════════════════════════════════════════════════════════════
// Page CATÉGORIE — SERVER COMPONENT : le HTML arrive complet
// (titre, H1, texte, produits) → Google peut l'indexer comme
// une vraie section du site (et la proposer en « sitelink »).
// ════════════════════════════════════════════════════════════
export const revalidate = 300

export async function generateStaticParams() {
  return CATEGORIES.map(c => ({ slug: c.slug }))
}

export async function generateMetadata({ params }) {
  const cat = getCategoryBySlug(params.slug)
  if (!cat) return {}
  const path = categoryHref(cat.name)
  return {
    title: cat.title,
    description: cat.description,
    alternates: { canonical: path },
    openGraph: { title: `${cat.title} | ${SITE.name}`, description: cat.description, url: `${SITE.url}${path}`, type: 'website', locale: 'he_IL', siteName: SITE.name },
  }
}

export default async function CategoryPage({ params }) {
  const cat = getCategoryBySlug(params.slug)
  if (!cat) notFound()

  const products = await productService.getAllInCategory(cat.name)
  const path = categoryHref(cat.name)

  const jsonLd = [
    breadcrumbLd([{ name: SITE.name, path: '/' }, { name: cat.h1, path }]),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: cat.title,
      numberOfItems: products.length,
      itemListElement: products.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE.url}${productHref(p)}`, name: p.name })),
    },
  ]

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Fil d'Ariane */}
      <nav aria-label="breadcrumb" className="flex items-center gap-2 text-[13px] text-slate-400 mb-5">
        <Link href="/" className="hover:text-primary-600">ראשי</Link>
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-slate-600 font-medium">{cat.h1}</span>
      </nav>

      {/* En-tête */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-7">
        <div className="flex items-start gap-3">
          <div className="w-1.5 h-10 rounded-full flex-shrink-0 mt-1" style={{ background: 'linear-gradient(180deg,#E8A882,#CC785C,#9D4B2E)' }} />
          <div>
            <h1 className="font-bold text-[26px] sm:text-[32px] text-slate-900 leading-tight">{cat.h1}</h1>
            {cat.intro && <p className="text-[14px] sm:text-[15px] text-slate-500 mt-1.5 max-w-2xl leading-relaxed">{cat.intro}</p>}
            <p className="text-[13px] text-slate-400 mt-1">{products.length} מוצרים</p>
          </div>
        </div>
        <Link href={`/products?category=${encodeURIComponent(cat.name)}`}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] font-semibold text-slate-700 hover:border-primary-300 transition-colors">
          <SlidersHorizontal className="w-4 h-4" />סינון ומיון
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-5xl mb-3">📦</p>
          <p className="font-semibold text-slate-600 mb-4">אין כרגע מוצרים בקטגוריה זו</p>
          <Link href="/products" className="btn btn-primary px-6 py-2.5">לכל המוצרים</Link>
        </div>
      ) : (
        <div className="products-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 items-stretch">
          {products.map(p => <ProductCard key={p._id} product={p} />)}
        </div>
      )}

      {/* Autres catégories : maillage interne (aide Google à comprendre la structure) */}
      <div className="mt-14 pt-8 border-t border-slate-100">
        <p className="text-[13px] font-semibold text-slate-500 mb-3">קטגוריות נוספות</p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.filter(c => c.name !== cat.name).map(c => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="px-4 py-2 rounded-full bg-white border border-slate-200 text-[14px] text-slate-700 hover:border-primary-300 hover:text-primary-700 transition-colors">{c.h1}</Link>
          ))}
          <Link href="/products" className="px-4 py-2 rounded-full bg-white border border-slate-200 text-[14px] text-slate-700 hover:border-primary-300 hover:text-primary-700 transition-colors">כל המוצרים</Link>
        </div>
      </div>
    </div>
  )
}
