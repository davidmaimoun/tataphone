'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ShieldCheck, ArrowLeft } from 'lucide-react'
import settingsService from '@/services/settingsService'
import productService from '@/services/productService'
import ProductImage from '@/components/product/ProductImage'

const MLink = motion(Link)

export default function HeroBanner({ fillHeight = false }) {
  const [products, setProducts] = useState([])

  useEffect(() => {
    let alive = true
    ;(async () => {
      let list = await settingsService.getBanner()                     // produits choisis en admin
      if (!list || list.length === 0) {                                // fallback : produits récents
        try { const r = await productService.getAll({ limit: 6 }); list = r?.products || [] } catch { list = [] }
      }
      if (alive) setProducts((list || []).slice(0, 3))
    })()
    return () => { alive = false }
  }, [])

  const priceOf = (p) => {
    const v = p?.priceMin ?? p?.price
    return typeof v === 'number' ? `₪${v.toLocaleString()}` : null
  }
  const isDiscount = (p) => p?.discount || (p?.originalPrice && p?.originalPrice > (p?.price || 0))

  const Card = ({ p, big = false, i = 0 }) => {
    if (!p) return null
    return (
      <MLink href={`/products/${p._id}`}
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -8 }}
        className="group relative rounded-2xl bg-white/45 backdrop-blur-md border border-white/70 shadow-[0_12px_34px_rgba(2,6,23,0.14)] p-2.5 flex flex-col"
        style={{ width: big ? 182 : 144 }}>
        {p.isKosher !== false && (
          <span className="absolute top-3 right-3 z-10 bg-emerald-500/95 text-white text-[9px] font-black rounded-full px-1.5 py-0.5">כשר</span>
        )}
        {isDiscount(p) && (
          <span className="absolute top-3 left-3 z-10 bg-red-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.5">מבצע</span>
        )}
        <div className="w-full flex items-center justify-center" style={{ height: big ? 154 : 120 }}>
          <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={big ? 16 : 13} className="w-full h-full object-contain mix-blend-multiply" />
        </div>
        <p className="text-slate-800 text-[12px] font-semibold text-center truncate mt-1.5">{p.name}</p>
        {priceOf(p) && <p className="text-primary-700 text-[13px] font-black text-center mt-0.5">{priceOf(p)}</p>}
      </MLink>
    )
  }

  const mid = products[1] || products[0]

  return (
    <section className={`hero-animated-bg relative overflow-hidden rounded-3xl ${fillHeight ? 'h-full' : ''} min-h-[260px] sm:min-h-[300px]`}>
      <style jsx>{`
        .hero-animated-bg {
          background: linear-gradient(90deg, #F4E1D2, #DBA575, #E0B088, #F4E4D6, #DBA575);
          background-size: 300% 100%;
          animation: heroDrift 7s ease-in-out infinite;
        }
        @keyframes heroDrift {
          0%, 100% { background-position: 0% 50%; }
          50%      { background-position: 100% 50%; }
        }
        @media (prefers-reduced-motion: reduce) { .hero-animated-bg { animation: none; } }
      `}</style>

      {/* grille subtile + halo */}
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px)', backgroundSize: '52px 52px' }} />
      <div className="absolute pointer-events-none" style={{ width: 520, height: 520, top: -160, right: -120, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, transparent 65%)' }} />

      <div dir="rtl" className="relative z-10 h-full min-h-[260px] sm:min-h-[300px] flex items-center justify-between gap-4 px-6 sm:px-10 py-8">
        {/* Texte */}
        <motion.div className="max-w-sm" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <span className="inline-flex items-center gap-1.5 bg-white/60 border border-white/80 text-emerald-700 text-[12px] font-semibold rounded-full px-3 py-1 mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />סמארטפונים כשרים
          </span>
          <h1 className="text-slate-900 text-[27px] sm:text-[36px] font-black leading-[1.08] mb-2.5">
            הטלפון הכשר{' '}
            <span style={{ WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', backgroundImage: 'linear-gradient(135deg,var(--primary-dark),var(--primary-deep))' }}>שחיפשת</span>
          </h1>
          <p className="text-slate-700/80 text-[13.5px] sm:text-[15px] mb-5 leading-relaxed">
            מגוון מכשירים מאושרים<br className="hidden sm:block" /> במחירים הטובים ביותר
          </p>
          <div className="flex items-center gap-3">
            <Link href="/products" className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-[14px] font-bold rounded-full px-5 py-2.5 hover:bg-slate-800 transition-colors shadow-lg">
              גלה מוצרים<ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/products?sale=true" className="inline-flex items-center text-slate-800 text-[14px] font-bold rounded-full px-4 py-2.5 border border-slate-800/25 hover:bg-white/40 transition-colors">
              מבצעים
            </Link>
          </div>
        </motion.div>

        {/* Cartes produits — desktop (3) */}
        <div className="hidden sm:flex items-end gap-4">
          <Card p={products[0]} i={0} />
          <Card p={mid} big i={1} />
          <Card p={products[2]} i={2} />
        </div>

        {/* Carte produit — mobile (1) */}
        <div className="sm:hidden">
          <Card p={mid} big i={0} />
        </div>
      </div>
    </section>
  )
}