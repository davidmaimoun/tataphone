import Link from 'next/link'
import { Award, Star, ArrowLeft } from 'lucide-react'
import ProductImage from '@/components/product/ProductImage'

// ════════════════════════════════════════════════════════════════════════════
//  Vitrine « רבי מכר » + « הכי מדורגים » — 2 panneaux côte à côte (desktop),
//  empilés (mobile). Dans chaque panneau : le n°1 en grand + 2 cartes compactes.
//  SERVER COMPONENT (SEO) — reçoit les produits déjà chargés par la home.
// ════════════════════════════════════════════════════════════════════════════

const discPct = (p) => (p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0)

function Price({ p, big = false }) {
  const pct = discPct(p)
  const from = p.hasVariants && p.priceMax > p.priceMin
  const price = p.priceMin != null ? p.priceMin : p.price
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      <span className={`font-black ${pct ? 'text-red-600' : 'text-slate-900'} ${big ? 'text-[22px] sm:text-[26px]' : 'text-[16px]'}`}>
        {from && <span className="text-[11px] font-semibold text-slate-400 ms-1">החל מ-</span>}
        ₪{price?.toLocaleString()}
      </span>
      {pct > 0 && <span className={`line-through text-slate-400 ${big ? 'text-[15px]' : 'text-[12px]'}`}>₪{p.originalPrice.toLocaleString()}</span>}
    </div>
  )
}

function Stars({ value = 0, count, size = 14 }) {
  if (!value) return null
  return (
    <div className="flex items-center gap-1">
      <div className="flex" dir="ltr">
        {[1, 2, 3, 4, 5].map(i => (
          <Star key={i} style={{ width: size, height: size }}
            className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
        ))}
      </div>
      <span className="text-[12px] font-bold text-slate-600">{value.toFixed(1)}</span>
      {count ? <span className="text-[11px] text-slate-400">({count})</span> : null}
    </div>
  )
}

// Grande carte : le produit n°1
function Featured({ p, kind }) {
  const pct = discPct(p)
  return (
    <Link href={`/products/${p._id}`}
      className="group relative flex flex-col h-full bg-white rounded-2xl border border-slate-200 hover:border-primary-300 hover:shadow-[0_10px_30px_rgba(0,0,0,0.08)] transition-all overflow-hidden">
      {/* Badge n°1 */}
      <span className="absolute top-3 right-3 z-10 flex items-center gap-1.5 text-white text-[12px] font-black px-3 py-1.5 rounded-full shadow-md"
        style={{ background: 'linear-gradient(135deg,var(--primary),var(--primary-deep))' }}>
        {kind === 'best' ? <Award className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5 fill-white" />}
        #1 {kind === 'best' ? 'הנמכר ביותר' : 'הכי מדורג'}
      </span>
      {pct > 0 && (
        <span className="absolute top-3 left-3 z-10 text-[12px] font-black text-white bg-red-600 px-2.5 py-1 rounded-full">−{pct}%</span>
      )}

      <div className="relative flex-1 min-h-[220px] sm:min-h-[300px] bg-gradient-to-b from-slate-50 to-white">
        <div className="absolute inset-0 p-8 sm:p-10">
          <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={26}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500" />
        </div>
      </div>

      <div className="p-4 sm:p-5 border-t border-slate-100">
        {p.brand && <p className="text-[11px] font-bold text-primary-500 uppercase tracking-wide mb-1">{p.brand}</p>}
        <p className="text-[14px] sm:text-[15px] font-bold text-slate-800 leading-snug line-clamp-3 mb-2">{p.name}</p>
        {kind === 'top'
          ? <div className="mb-2"><Stars value={p.rating} count={p.reviewCount} size={15} /></div>
          : p.salesCount ? <p className="text-[12px] text-slate-500 mb-2">🔥 נמכר {p.salesCount.toLocaleString()} פעמים</p> : null}
        <Price p={p} big />
      </div>
    </Link>
  )
}

// Carte compacte (image à droite, texte à gauche) : n°2, n°3
function Compact({ p, rank, kind }) {
  return (
    <Link href={`/products/${p._id}`}
      className="group flex items-center gap-3 h-full bg-white rounded-2xl border border-slate-200 hover:border-primary-300 hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)] transition-all p-3">
      <div className="relative w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] flex-shrink-0 rounded-xl bg-slate-50 overflow-hidden">
        <span className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black text-white"
          style={{ background: 'rgba(58,42,34,0.75)' }}>{rank}</span>
        <ProductImage src={p.images?.[0]} alt={p.name} label="" brandSize={13}
          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold text-slate-800 leading-snug line-clamp-3 mb-1.5">{p.name}</p>
        {kind === 'top' && <div className="mb-1.5"><Stars value={p.rating} size={12} /></div>}
        <Price p={p} />
      </div>
    </Link>
  )
}

function Panel({ title, icon: Icon, kind, products, href }) {
  const [first, ...rest] = products
  if (!first) return null
  return (
    <section className="flex flex-col bg-white rounded-3xl border border-slate-200 p-3 sm:p-4">
      <header className="flex items-center gap-2 px-1 pb-3">
        <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-primary-50"><Icon className="w-4 h-4 text-primary-600" /></span>
        <h2 className="font-black text-[17px] sm:text-[19px] text-slate-900">{title}</h2>
      </header>

      {/* Mobile : n°1 en haut, n°2-3 dessous. Desktop : n°1 à droite, n°2-3 empilés à gauche */}
      <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr] gap-3 flex-1">
        <Featured p={first} kind={kind} />
        {rest.length > 0 && (
          <div className="grid grid-rows-2 gap-3">
            {rest.slice(0, 2).map((p, i) => <Compact key={p._id} p={p} rank={i + 2} kind={kind} />)}
          </div>
        )}
      </div>

      <Link href={href} className="mt-3 flex items-center justify-center gap-1.5 py-2 text-[14px] font-bold text-primary-600 hover:text-primary-700">
        הצג את כל הפריטים <ArrowLeft className="w-4 h-4" />
      </Link>
    </section>
  )
}

export default function ShowcasePanels({ bestSellers = [], topRated = [] }) {
  if (!bestSellers.length && !topRated.length) return null
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      {bestSellers.length > 0 && (
        <Panel title="רבי מכר" icon={Award} kind="best" products={bestSellers} href="/products?sort=-salesCount" />
      )}
      {topRated.length > 0 && (
        <Panel title="הכי מדורגים" icon={Star} kind="top" products={topRated} href="/products?sort=-rating" />
      )}
    </div>
  )
}
