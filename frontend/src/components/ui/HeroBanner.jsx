'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react'
import { useState, useEffect } from 'react'
import Link from 'next/link'

const SLIDES = [
  {
    tag: 'חנות הטכנולוגיה הכשרה', title: 'הטלפון', highlight: 'הכשר', end: '\nשחיפשת',
    sub: 'מכשירים מאושרים במחירים הטובים ביותר — משלוח מהיר לכל הארץ',
    accent: 'var(--primary-dark)',
  },
  {
    tag: 'מבצעים חמים', title: 'מחירים', highlight: 'משתלמים', end: '\nבאמת',
    sub: 'המחירים הטובים בשוק על מגוון מכשירים כשרים ואביזרים',
    accent: 'var(--primary)',
  },
]
const N = SLIDES.length

function priceOf(p) {
  const v = (p?.priceMin ?? p?.price)
  return v != null ? `₪${Number(v).toLocaleString()}` : ''
}
function badgeOf(p) {
  if (p?.isKosher === true) return '✡ כשר'
  if (p?.discount && p?.originalPrice > p?.price) return `-${Math.round((1 - p.price / p.originalPrice) * 100)}%`
  return null
}

// Placeholder gris élégant (pas d'image / image en erreur) : mot-marque
function Brandmark({ label, size = 22 }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-3" style={{ background: 'linear-gradient(135deg,#F5F3F1,#E7E1DB)' }}>
      <span className="font-black tracking-tight" style={{ fontSize: size, color: '#C7BAAE', letterSpacing: '-0.02em' }}>טאטעפון</span>
      {label && <span className="text-[11px] font-semibold text-slate-400 text-center line-clamp-1">{label}</span>}
    </div>
  )
}

function HeroCard({ p, big = false }) {
  const [err, setErr] = useState(false)
  if (!p) return null
  const badge = badgeOf(p)
  const img = p.images?.[0]
  const showImg = img && !err
  return (
    <Link href={`/products/${p._id}`}
      className="rounded-2xl overflow-hidden bg-white cursor-pointer group hover:-translate-y-2 transition-transform duration-300 block"
      style={{ width: big ? 220 : 185, flexShrink: 0, boxShadow: big ? '0 16px 48px rgba(0,0,0,0.14)' : '0 8px 32px rgba(0,0,0,0.09)', border: big ? '2px solid var(--primary-border)' : '1px solid rgba(0,0,0,0.06)', marginBottom: big ? 24 : 0 }}>
      {badge && <div className="text-center py-1.5 text-[11px] font-black text-white" style={{ background: 'linear-gradient(135deg,var(--primary),var(--primary-dark))' }}>{badge}</div>}
      <div className="overflow-hidden bg-slate-50 flex items-center justify-center" style={{ height: big ? 260 : 210 }}>
        {showImg
          ? <img src={img} alt={p.name} onError={() => setErr(true)} className="w-full h-full object-contain p-3 transition-transform duration-500 group-hover:scale-105" />
          : <Brandmark label={p.name} size={big ? 24 : 20} />}
      </div>
      <div className="p-3.5">
        <p dir="ltr" className="text-[12px] font-semibold text-slate-700 truncate text-right">{p.name}</p>
        <p className="price-num mt-1" style={{ fontSize: big ? 17 : 15 }}>{priceOf(p)}</p>
      </div>
    </Link>
  )
}

export default function HeroBanner({ products: propProducts, fillHeight = false }) {
  const [products, setProducts] = useState(Array.isArray(propProducts) ? propProducts : [])
  const [cur, setCur] = useState(0)

  // Va chercher les produits lui-même si aucun n'est passé en prop
  useEffect(() => {
    if (Array.isArray(propProducts) && propProducts.length) { setProducts(propProducts); return }
    let alive = true
    ;(async () => {
      try {
        const { default: productService } = await import('@/services/productService')
        const [best, fresh] = await Promise.all([
          (productService.getBestsellers ? productService.getBestsellers(9) : productService.getAll({ limit: 9 })).catch(() => ({ products: [] })),
          productService.getAll({ sort: '-createdAt', limit: 9 }).catch(() => ({ products: [] })),
        ])
        const merged = Array.from(
          new Map([...(best?.products || []), ...(fresh?.products || [])].map(p => [p._id, p])).values()
        ).slice(0, 9)
        if (alive) setProducts(merged)
      } catch {}
    })()
    return () => { alive = false }
  }, [propProducts])

  useEffect(() => {
    const t = setInterval(() => setCur(c => (c + 1) % N), 6500)
    return () => clearInterval(t)
  }, [])
  const prev = () => setCur(c => (c - 1 + N) % N)
  const next = () => setCur(c => (c + 1) % N)
  const s = SLIDES[cur]

  const n = products.length
  const win = []
  if (n > 0) for (let k = 0; k < Math.min(3, n); k++) win.push(products[(cur * 3 + k) % n])
  const hasCards = win.length > 0

  return (
    <section className="hero-animated-bg relative overflow-hidden transition-all duration-700 flex-1 flex items-center">
      <style>{`
        .hero-animated-bg { background: linear-gradient(90deg,#F4E1D2,#DBA575,#E0B088,#F4E4D6,#DBA575); background-size:300% 100%; animation:heroGradientDrift 7s ease-in-out infinite; }
        @keyframes heroGradientDrift { 0%,100% { background-position:0% 50% } 50% { background-position:100% 50% } }
        @media (prefers-reduced-motion: reduce) { .hero-animated-bg { animation:none } }
      `}</style>
      <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage:'linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px)', backgroundSize:'52px 52px' }} />
      <div className="absolute pointer-events-none transition-all duration-700" style={{ width:600, height:600, top:-180, right:-120, borderRadius:'50%', background:`radial-gradient(circle, ${s.accent}20 0%, transparent 65%)` }} />

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-8 py-12 lg:py-20 w-full">
        <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-14 lg:min-h-[420px]">
          <div className="flex-1 text-right w-full lg:max-w-lg z-10">
            <AnimatePresence mode="wait">
              <motion.div key={`text-${cur}`} initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }} transition={{ duration:0.38, ease:[0.22,1,0.36,1] }}>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5 text-[12px] font-semibold" style={{ background:'rgba(255,255,255,0.6)', color:s.accent, border:'1px solid rgba(255,255,255,0.8)' }}>
                  <Zap className="w-3.5 h-3.5" style={{ fill: s.accent }} />{s.tag}
                </div>
                <h1 className="font-black leading-[1.04] tracking-tight mb-5 text-slate-900 whitespace-pre-line" style={{ fontSize:'clamp(34px,5vw,62px)' }}>
                  {s.title}{' '}
                  <span style={{ WebkitTextFillColor:'transparent', WebkitBackgroundClip:'text', backgroundClip:'text', backgroundImage:`linear-gradient(135deg,${s.accent},${s.accent}88)` }}>{s.highlight}</span>
                  {s.end}
                </h1>
                <p className="text-base lg:text-lg text-slate-500 leading-7 lg:min-h-[56px] max-w-md">{s.sub}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {hasCards && (
            <div className="flex lg:hidden justify-center w-full">
              <AnimatePresence mode="wait">
                <motion.div key={`mob-${cur}`} initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:0.97 }} transition={{ duration:0.3 }}>
                  <HeroCard p={win[0]} big />
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {hasCards && (
            <div className="hidden lg:block shrink-0" style={{ minWidth:600 }}>
              <AnimatePresence mode="wait">
                <motion.div key={`cards-${cur}`} initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:20 }} transition={{ duration:0.35, ease:[0.22,1,0.36,1] }} className="flex items-end justify-center gap-4">
                  {win.map((p, i) => <HeroCard key={p?._id || i} p={p} big={i === 1} />)}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {[{ fn:prev, icon:ChevronRight, pos:'right-3' }, { fn:next, icon:ChevronLeft, pos:'left-3' }].map(({ fn, icon:Icon, pos }, idx) => (
        <button key={idx} onClick={fn} className={`absolute ${pos} top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 hover:bg-white rounded-full shadow border border-slate-200 flex items-center justify-center transition-all z-20`}>
          <Icon className="w-4 h-4 text-slate-600" />
        </button>
      ))}

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
        {SLIDES.map((_, i) => (
          <button key={i} onClick={() => setCur(i)} className="rounded-full transition-all duration-300" style={{ width:i===cur?24:8, height:8, background:i===cur?s.accent:'#CBD5E1' }} />
        ))}
      </div>
    </section>
  )
}