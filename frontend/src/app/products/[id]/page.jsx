import { notFound, permanentRedirect } from 'next/navigation'
import productService from '@/services/productService'
import ProductDetailClient from './ProductDetailClient'
import ReviewSection from '@/components/product/ReviewSection'
import RelatedProducts from '@/components/product/RelatedProducts'
import ProductDetailTabs from '@/components/product/ProductDetailTabs'
import { SITE, categoryHref, breadcrumbLd, productHref, productSlug, idFromParam, subCategoryHref } from '@/lib/seo'

// ════════════════════════════════════════════════════════════
// SERVER COMPONENT — s'exécute sur le serveur.
// Génère le HTML complet (titre, meta, contenu) AVANT envoi au
// navigateur → Google voit tout, partages WhatsApp voient tout.
// ════════════════════════════════════════════════════════════

// 1) ISR : régénère la page toutes les 5 min si le produit change
export const revalidate = 300

// 2) Génère les pages statiques pour TOUS les produits au build
//    (les 2000 pages deviennent du HTML statique ultra-rapide)
//    Le paramètre d'URL = « nom-anglais-<id> » (ex. nokia-2660-flip-4g-6b0f…) → voir productHref()
export async function generateStaticParams() {
  const products = await productService.getAllPaged()
  return products.map((p) => ({ id: productSlug(p) }))
}

// 3) Metadata SEO PAR PRODUIT (titre, description, OG, Twitter)
export async function generateMetadata({ params }) {
  const product = await productService.getById(idFromParam(params.id))
  if (!product) return { title: 'מוצר לא נמצא' }

  const desc = product.description?.slice(0, 155)
    || `${product.name} מבית ${product.brand} — ₪${product.price?.toLocaleString()} בטאטעפון`

  return {
    // absolute : le layout /products casse le gabarit « %s | טאטעפון » hérité → on l'écrit nous-mêmes
    // Nom hébreu + anglais : plusieurs produits ont le même nom hébreu (« טלפון סלולרי נוקיה ») → le modèle les distingue
    title: { absolute: `${[product.name, product.nameEn].filter(Boolean).join(' ')} | טאטעפון` },
    description: desc,
    openGraph: {
      title: [product.name, product.nameEn].filter(Boolean).join(' '),
      description: desc,
      type: 'website',
      url: `${SITE.url}${productHref(product)}`,
      images: product.images?.[0] ? [{ url: product.images[0], width: 800, height: 800 }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: product.name,
      description: desc,
      images: product.images?.[0] ? [product.images[0]] : [],
    },
    alternates: { canonical: productHref(product) },
  }
}

// 4) La page elle-même
export default async function ProductPage({ params }) {
  const product = await productService.getById(idFromParam(params.id))
  if (!product) notFound()
  // Ancienne URL (id seul) ou nom anglais modifié → redirection 301 vers l'URL actuelle
  if (decodeURIComponent(params.id) !== productSlug(product)) permanentRedirect(productHref(product))

  // Rich snippet JSON-LD — fait apparaître étoiles/prix dans Google
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: [product.name, product.nameEn].filter(Boolean).join(' '),
    image: product.images || [],
    description: product.description || '',
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
    ...(product.category ? { category: product.category } : {}),
    offers: {
      '@type': 'Offer',
      url: `${SITE.url}${productHref(product)}`,
      priceCurrency: 'ILS',
      price: product.priceMin ?? product.price,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE.name },
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
    ...(product.rating ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewCount || 1,
      },
    } : {}),
  }

  return (
    <>
      {/* Rich snippet — invisible, lu par Google */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        jsonLd,
        breadcrumbLd([
          { name: SITE.name, path: '/' },
          ...(product.category ? [{ name: product.category, path: categoryHref(product.category) }] : [{ name: 'כל המוצרים', path: '/products' }]),
          ...(product.subCategory ? [{ name: product.subCategory, path: subCategoryHref(product.category, product.subCategory) }] : []),
          { name: product.name, path: productHref(product) },
        ]),
      ]) }} />
      {/* La partie interactive (galerie, panier) = client component */}
      <ProductDetailClient product={product} />
      <div id="product-tabs" className="w-full mx-auto pb-16" style={{ paddingLeft: '5%', paddingRight: '5%' }}>
        {/* Avis : pour l'instant dans le dernier onglet (après les infos techniques) */}
        <ProductDetailTabs details={product.details} specs={product.specs}
          reviews={<ReviewSection productId={product._id} />} reviewCount={product.reviewCount || 0} />
        <SectionDivider />
        <RelatedProducts productId={product._id} />
      </div>
    </>
  )
}

// Séparateur décoratif entre les grandes sections (trait dégradé + point terracotta)
function SectionDivider() {
  return (
    <div className="flex items-center gap-3 my-8" aria-hidden="true">
      <span className="flex-1 h-px" style={{ background:'linear-gradient(90deg, transparent, rgba(204,120,92,0.3))' }} />
      <span className="w-1.5 h-1.5 rounded-full" style={{ background:'#CC785C' }} />
      <span className="flex-1 h-px" style={{ background:'linear-gradient(90deg, rgba(204,120,92,0.3), transparent)' }} />
    </div>
  )
}