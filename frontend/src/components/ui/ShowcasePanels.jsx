import Link from 'next/link'
import { Award, Star, ArrowLeft } from 'lucide-react'
import ProductImage from '@/components/product/ProductImage'
import AnimatedIcon from '@/components/ui/AnimatedIcon'
import { productHref } from '@/lib/seo'

// ════════════════════════════════════════════════════════════════════════════
//  Vitrine « רבי מכר » + « הכי מדורגים » — 2 panneaux côte à côte (desktop),
//  empilés (mobile). Dans chaque panneau : le n°1 en grand + 2 cartes compactes.
//  SERVER COMPONENT (SEO) — reçoit les produits déjà chargés par la home.
// ════════════════════════════════════════════════════════════════════════════

// Dégradés des badges
const GRAD = {
  gold:   'linear-gradient(135deg,#F7D774 0%,#E2A93B 45%,#B7791F 100%)',   // #1 רבי מכר
  green:  'linear-gradient(135deg,#6EE7B7 0%,#10B981 45%,#047857 100%)',   // #1 הכי מדורג
  silver: 'linear-gradient(135deg,#F1F5F9 0%,#B8C2CF 50%,#7D8A9A 100%)',   // n°2
  bronze: 'linear-gradient(135deg,#F3C9A0 0%,#C98A55 50%,#8C5A2E 100%)',   // n°3
  red:    'linear-gradient(135deg,#F87171 0%,#DC2626 60%,#991B1B 100%)',   // remise
}
const SHINE = 'inset 0 1px 0 rgba(255,255,255,0.45), 0 3px 10px rgba(0,0,0,0.15)'

const discPct = (p) => (p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0)

function Price({ p, big = false }) {
  const pct = discPct(p)
  const from = p.hasVariants && p.priceMax > p.priceMin
  const price = p.priceMin != null ? p.priceMin : p.price
  return (
    <div className="flex items-baseline gap-2 flex-wrap">
      {/* même dégradé terracotta que les cartes produit (.price-num) */}
      <span className={`card-price price-num ${big ? 'text-[24px] sm:text-[28px]' : 'text-[17px]'}`} style={{ lineHeight: 1.1 }}>
        {from && <span className="text-[11px] font-medium text-slate-400 ms-1" style={{ WebkitTextFillColor: '#94A3B8' }}>החל מ-</span>}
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
      <span className="text-[12px] font-semibold text-slate-600">{value.toFixed(1)}</span>
      {count ? <span className="text-[11px] text-slate-400">({count})</span> : null}
    </div>
  )
}

// Grande carte : le produit n°1
function Featured({ p, kind }) {
  const pct = discPct(p)
  return (
    <Link href={productHref(p)}
      className="sc-featured group relative flex flex-col h-full bg-white rounded-2xl shadow-[0_2px_12px_rgba(157,75,46,0.07)] hover:shadow-[0_12px_32px_rgba(157,75,46,0.12)] transition-all overflow-hidden">
      {/* Badge n°1 */}
      <span className="sc-badge absolute top-3 right-3 z-10 flex items-center gap-1.5 text-white text-[12px] font-semibold px-3 py-1.5 rounded-full"
        style={{ background: kind === 'best' ? GRAD.gold : GRAD.green, boxShadow: SHINE, textShadow: '0 1px 1px rgba(0,0,0,0.25)' }}>
        {kind === 'best' ? <Award className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5 fill-white" />}
        #1 {kind === 'best' ? 'הנמכר ביותר' : 'הכי מדורג'}
      </span>
      {pct > 0 && (
        <span className="absolute top-3 left-3 z-10 text-[12px] font-semibold text-white px-2.5 py-1 rounded-full" style={{ background: GRAD.red, boxShadow: SHINE }}>−{pct}%</span>
      )}

      <div className="relative flex-1 min-h-[220px] sm:min-h-[300px] bg-gradient-to-b from-slate-50 to-white">
        <div className="absolute inset-0 p-8 sm:p-10">
          <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={26}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500" />
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {p.brand && <p className="text-[11px] font-semibold text-primary-500 uppercase tracking-wide mb-1">{p.brand}</p>}
        <p className="text-[14px] sm:text-[15px] font-medium text-slate-800 leading-snug line-clamp-3 mb-2">{p.name}</p>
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
    <Link href={productHref(p)}
      className="sc-compact group flex items-center gap-3 h-full bg-white rounded-2xl shadow-[0_2px_12px_rgba(157,75,46,0.07)] hover:shadow-[0_8px_24px_rgba(157,75,46,0.10)] transition-all p-3">
      <div className="relative w-[96px] h-[96px] sm:w-[110px] sm:h-[110px] flex-shrink-0 rounded-xl bg-slate-50 overflow-hidden">
        <span className="absolute top-1.5 right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
          style={{ background: rank === 2 ? GRAD.silver : GRAD.bronze, boxShadow: SHINE, textShadow: '0 1px 1px rgba(0,0,0,0.3)' }}>{rank}</span>
        <ProductImage src={p.images?.[0]} alt={p.name} label="" brandSize={13}
          className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-normal text-slate-800 leading-snug line-clamp-3 mb-1.5">{p.name}</p>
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
    <section className="sc-panel flex flex-col bg-white/90 backdrop-blur-sm rounded-3xl border border-slate-200 p-3 sm:p-4 shadow-[0_10px_40px_rgba(157,75,46,0.08)]">
      <header className="flex items-center gap-2 px-1 pb-3">
        <AnimatedIcon icon={Icon} anim={kind === 'best' ? 'pulse' : 'twinkle'} className="w-9 h-9 rounded-xl bg-primary-50"
          iconClassName={`w-[18px] h-[18px] ${kind === 'best' ? 'text-primary-600' : 'text-amber-500 fill-amber-400'}`} />
        <h2 className="font-bold text-[17px] sm:text-[19px] text-slate-900">{title}</h2>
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

      <Link href={href} className="mt-3 flex items-center justify-center gap-1.5 py-2 text-[14px] font-semibold text-primary-600 hover:text-primary-700">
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
