'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, ArrowLeft, ChevronDown } from 'lucide-react'
import settingsService from '@/services/settingsService'
import productService from '@/services/productService'
import ProductImage from '@/components/product/ProductImage'

const ACCENT = 'var(--primary-dark)'
const ACCENT_LIGHT = 'var(--primary-border)'
const DEFAULT_TEXTS = { tag: 'חדש בחנות', title: 'הטלפון', highlight: 'הכשר', sub: 'מגוון מכשירים מאושרים במחירים הטובים ביותר', ctaTo: '/products' }

const BG_CSS = `
  .hero-animated-bg {
    background: linear-gradient(90deg, #F4E1D2, #DBA575, #E0B088, #F4E4D6, #DBA575);
    background-size: 300% 100%;
    animation: heroGradientDrift 7s ease-in-out infinite;
  }
  @keyframes heroGradientDrift { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
  @media (prefers-reduced-motion: reduce) { .hero-animated-bg { animation: none; } }
`

const priceStr = (p) => {
  const v = p?.priceMin ?? p?.price
  return typeof v === 'number' ? `₪${v.toLocaleString()}` : null
}
const isDiscount = (p) => p?.discount || (p?.originalPrice && p?.originalPrice > (p?.price || 0))

// Carte produit — image contenue, sans marge, + pied nom/prix
function ProdCard({ p, featured = false }) {
  if (!p) return null
  return (
    <Link href={`/products/${p._id}`}
      className={`relative flex flex-col rounded-2xl overflow-hidden group transition-transform duration-300 hover:-translate-y-1.5 flex-shrink-0
        w-[31vw] max-w-[150px] sm:max-w-[176px] lg:w-[200px] lg:max-w-none aspect-[3/4]
        ${featured ? 'lg:w-[240px]' : ''}`}
      style={{
        background: 'rgba(255,255,255,0.38)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        border: featured ? '1px solid rgba(255,255,255,0.75)' : '1px solid rgba(255,255,255,0.4)',
        boxShadow: featured ? '0 18px 50px rgba(0,0,0,0.13)' : '0 10px 34px rgba(0,0,0,0.09)',
      }}>
      {p.isKosher !== false && <span className="absolute top-2.5 right-2.5 z-10 bg-emerald-500/95 text-white text-[8px] sm:text-[9px] font-black rounded-full px-1.5 py-0.5">כשר</span>}
      {isDiscount(p) && <span className="absolute top-2.5 left-2.5 z-10 bg-red-500 text-white text-[8px] sm:text-[9px] font-black rounded-full px-1.5 py-0.5">מבצע</span>}
      {/* Zone image — padding haut pour ne pas coller le bord */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center pt-4 px-2.5">
        <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={featured ? 22 : 16} className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105" />
      </div>
      {/* Pied */}
      <div className="px-2.5 pb-2.5 pt-1 text-center">
        <p className="text-slate-800 text-[11px] sm:text-[12px] font-semibold truncate">{p.name}</p>
        {priceStr(p) && <p className="text-primary-700 text-[12px] sm:text-[13px] font-black">{priceStr(p)}</p>}
      </div>
    </Link>
  )
}

// Carte image libre responsive
function ImageCard({ src }) {
  if (!src) return null
  return (
    <div className="relative rounded-2xl overflow-hidden w-full max-w-[520px]"
      style={{ aspectRatio: '16 / 10', border: `2px solid ${ACCENT_LIGHT}`, boxShadow: '0 16px 48px rgba(0,0,0,0.18)' }}>
      <img src={src} alt="" className="w-full h-full object-cover" />
    </div>
  )
}

export default function HeroBanner({ fillHeight = false }) {
  const [slides, setSlides] = useState([])
  const [cur, setCur] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const cfg = await settingsService.getBannerConfig()
      let s = []
      if (cfg?.slides?.length) s = cfg.slides
      else if (cfg?.products?.length) s = [{ ...DEFAULT_TEXTS, type: 'products', products: cfg.products }]
      else {
        try { const r = await productService.getAll({ limit: 6 }); s = [{ ...DEFAULT_TEXTS, type: 'products', products: (r?.products || []).slice(0, 3) }] } catch {}
      }
      s = (s || []).filter(sl => sl.type === 'image' ? !!sl.image : (sl.products?.length))
      if (alive) { setSlides(s); setCur(0) }
    })()
    return () => { alive = false }
  }, [])

  const N = slides.length
  useEffect(() => {
    if (N < 2) return
    const t = setInterval(() => setCur(c => (c + 1) % N), 6500)
    return () => clearInterval(t)
  }, [N])

  if (!N) return <section className="hero-animated-bg relative overflow-hidden min-h-[180px] lg:min-h-[420px]"><style>{BG_CSS}</style></section>

  const s = slides[cur]
  const prods = (s.products || []).slice(0, 3)
  const isImg = s.type === 'image'

  return (
    <section className="hero-animated-bg relative overflow-hidden min-h-0 lg:min-h-[420px] flex flex-col">
      <style>{BG_CSS}</style>
      <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: 'linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px)', backgroundSize: '52px 52px' }} />
      <div className="absolute pointer-events-none" style={{ width: 520, height: 520, top: -160, right: -120, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 65%)' }} />

      {/* Espace haut = contrôles du bas (points + flèche) → padding top = padding bottom */}
      <div aria-hidden="true" className="invisible pointer-events-none">
        {N > 1 && <div className="flex justify-center gap-2 pt-2"><span style={{ width: 8, height: 8, display: 'inline-block' }} /></div>}
        <div className="lg:hidden flex justify-center pt-2.5"><ChevronDown className="w-5 h-5" /></div>
      </div>

      <div className="relative z-10 flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-8 py-4 sm:py-8 flex items-center" dir="rtl">
        <div className="w-full flex flex-col lg:flex-row items-center gap-4 sm:gap-6 lg:gap-12">
          {/* Texte */}
          <div className="flex-1 text-center lg:text-right w-full lg:max-w-md z-10">
            <AnimatePresence mode="wait">
              <motion.div key={`text-${cur}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                {s.tag && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-2 sm:mb-3 text-[11px] sm:text-[12px] font-semibold" style={{ background: 'rgba(255,255,255,0.6)', color: ACCENT, border: '1px solid rgba(255,255,255,0.8)' }}>
                    <Zap className="w-3 h-3" style={{ fill: ACCENT }} />{s.tag}
                  </div>
                )}
                <h1 className="font-black leading-[1.05] tracking-tight mb-2 sm:mb-3 text-slate-900" style={{ fontSize: 'clamp(23px, 6vw, 48px)' }}>
                  {s.title}{' '}
                  <span style={{ WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', backgroundImage: 'linear-gradient(135deg,var(--primary-dark),var(--primary-deep))' }}>{s.highlight}</span>
                </h1>
                {s.sub && <p className="text-[13px] sm:text-[15px] lg:text-base text-slate-600 leading-relaxed max-w-md mx-auto lg:mx-0 mb-3.5 sm:mb-5">{s.sub}</p>}
                <Link href={s.ctaTo || '/products'} className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-[13px] sm:text-[14px] font-bold rounded-full px-4 sm:px-5 py-2 sm:py-2.5 hover:bg-slate-800 transition-colors shadow-lg">
                  גלה עכשיו<ArrowLeft className="w-4 h-4" />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Visuel — cartes côte à côte (responsive) */}
          <div className="w-full lg:w-auto lg:shrink-0 flex justify-center lg:justify-end">
            <AnimatePresence mode="wait">
              <motion.div key={`vis-${cur}`} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-end justify-center gap-2.5 sm:gap-4 w-full lg:w-auto">
                {isImg ? (
                  <ImageCard src={s.image} />
                ) : (
                  prods.map((p, i) => <ProdCard key={p._id || i} p={p} featured={prods.length === 3 && i === 1} />)
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Points (si plusieurs tabs) */}
      {N > 1 && (
        <div className="relative z-20 flex justify-center gap-2 pb-2">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setCur(i)} aria-label={`tab ${i + 1}`} className="rounded-full transition-all duration-300" style={{ width: i === cur ? 22 : 8, height: 8, background: i === cur ? ACCENT : 'rgba(0,0,0,0.18)' }} />
          ))}
        </div>
      )}

      {/* Invitation au scroll — mobile seulement */}
      <div className="lg:hidden relative z-20 flex justify-center pb-2.5">
        <ChevronDown className="w-5 h-5 text-slate-600/70 animate-bounce" />
      </div>
    </section>
  )
}