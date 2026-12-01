'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ShieldCheck, ArrowLeft } from 'lucide-react'
import settingsService from '@/services/settingsService'
import productService from '@/services/productService'
import ProductImage from '@/components/product/ProductImage'

export default function HeroBanner({ fillHeight = false }) {
  const [products, setProducts] = useState([])

  useEffect(() => {
    let alive = true
    ;(async () => {
      // 1) produits choisis en admin
      let list = await settingsService.getBanner()
      // 2) fallback : produits récents (tant que l'admin n'a rien choisi)
      if (!list || list.length === 0) {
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

  // ordre d'affichage : le produit du milieu est mis en avant (plus grand)
  const order = products.length === 3 ? [products[1], products[0], products[2]] : products

  return (
    <section className={`relative overflow-hidden rounded-3xl ${fillHeight ? 'h-full' : ''} min-h-[340px]`}>
      {/* Fond dégradé profond */}
      <div className="absolute inset-0 hero-bg" />

      {/* Vagues animées */}
      <svg className="wave wave-back" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#3a6df0" fillOpacity="0.20" d="M0,192 C240,120 480,256 720,208 C960,160 1200,256 1440,200 L1440,320 L0,320 Z" />
      </svg>
      <svg className="wave wave-front" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#4f7cf7" fillOpacity="0.34" d="M0,240 C260,180 500,296 760,256 C1000,220 1240,296 1440,250 L1440,320 L0,320 Z" />
      </svg>

      {/* Contenu */}
      <div dir="rtl" className="relative z-10 h-full min-h-[340px] flex items-center justify-between gap-4 px-6 sm:px-10 py-9">
        {/* Texte */}
        <div className="max-w-sm">
          <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 text-white/90 text-[12px] font-semibold rounded-full px-3 py-1 mb-4 backdrop-blur-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />סמארטפונים כשרים
          </span>
          <h1 className="text-white text-[28px] sm:text-[38px] font-black leading-[1.1] mb-3">
            הטלפון הכשר<br /><span className="text-primary-300">שחיפשת</span>
          </h1>
          <p className="text-slate-300 text-[14px] sm:text-[15px] mb-6 leading-relaxed">
            מגוון מכשירים מאושרים<br className="hidden sm:block" /> במחירים הטובים ביותר
          </p>
          <div className="flex items-center gap-3">
            <Link href="/products" className="inline-flex items-center gap-1.5 bg-white text-slate-900 text-[14px] font-bold rounded-full px-5 py-2.5 hover:bg-slate-100 transition-colors shadow-lg">
              גלה מוצרים<ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/products?sale=true" className="inline-flex items-center text-white/90 text-[14px] font-bold rounded-full px-4 py-2.5 border border-white/25 hover:bg-white/10 transition-colors">
              מבצעים
            </Link>
          </div>
        </div>

        {/* Produits flottant sur la vague */}
        <div className="hidden sm:flex items-end gap-4 relative">
          {order.map((p, i) => {
            if (!p) return null
            const big = products.length === 3 ? i === 1 : false   // milieu (après réordonnancement) = mis en avant
            return (
              <Link key={p._id} href={`/products/${p._id}`}
                className="float group relative rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-3 flex flex-col items-center transition-transform hover:-translate-y-1"
                style={{ width: big ? 150 : 118, animationDelay: `${i * 0.6}s` }}>
                {p.isKosher !== false && (
                  <span className="absolute top-2 right-2 z-10 bg-emerald-400 text-emerald-950 text-[9px] font-black rounded-full px-1.5 py-0.5">כשר</span>
                )}
                {isDiscount(p) && (
                  <span className="absolute top-2 left-2 z-10 bg-red-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.5">מבצע</span>
                )}
                <div className="w-full flex items-center justify-center" style={{ height: big ? 128 : 100 }}>
                  <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={big ? 16 : 13} className="w-full h-full object-contain" />
                </div>
                <p className="text-white text-[11px] font-semibold text-center line-clamp-1 w-full mt-1.5">{p.name}</p>
                {priceOf(p) && <p className="text-white/70 text-[11px] font-bold mt-0.5">{priceOf(p)}</p>}
              </Link>
            )
          })}
        </div>
      </div>

      <style jsx>{`
        .hero-bg {
          background:
            radial-gradient(130% 120% at 75% 10%, #26335c 0%, #1a2340 45%, #121831 100%);
        }
        .wave {
          position: absolute;
          left: -6%;
          bottom: 0;
          width: 112%;
          height: 58%;
        }
        .wave-back  { animation: drift 11s ease-in-out infinite alternate; }
        .wave-front { animation: drift 7.5s ease-in-out infinite alternate-reverse; }
        @keyframes drift { from { transform: translateX(-3.5%); } to { transform: translateX(3.5%); } }
        .float { animation: float 4.5s ease-in-out infinite; }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
        @media (prefers-reduced-motion: reduce) {
          .wave-back, .wave-front, .float { animation: none; }
        }
      `}</style>
    </section>
  )
}