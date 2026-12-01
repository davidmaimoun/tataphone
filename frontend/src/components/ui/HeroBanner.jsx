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

  const Card = ({ p, big = false }) => {
    if (!p) return null
    return (
      <Link href={`/products/${p._id}`}
        className="group rounded-2xl bg-slate-900 p-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.18)] hover:-translate-y-2 transition-transform duration-300"
        style={{ width: big ? 200 : 158 }}>
        <div className="relative rounded-xl bg-white overflow-hidden" style={{ height: big ? 210 : 170 }}>
          {p.isKosher !== false && (
            <span className="absolute top-2 right-2 z-10 bg-emerald-500 text-white text-[10px] font-black rounded-full px-2 py-0.5">כשר</span>
          )}
          {isDiscount(p) && (
            <span className="absolute top-2 left-2 z-10 bg-red-500 text-white text-[10px] font-black rounded-full px-2 py-0.5">מבצע</span>
          )}
          <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={big ? 18 : 15} className="w-full h-full object-contain p-3" />
        </div>
        <div className="px-1 pt-2.5">
          <p className="text-white text-[12.5px] font-semibold truncate">{p.name}</p>
          {priceOf(p) && <p className="text-primary-300 text-[14px] font-black mt-0.5">{priceOf(p)}</p>}
        </div>
      </Link>
    )
  }

  const mid = products[1] || products[0]

  return (
    <section className={`relative overflow-hidden rounded-3xl ${fillHeight ? 'h-full' : ''} min-h-[340px] bg-gradient-to-br from-primary-50 via-white to-orange-50`}>
      {/* grille subtile */}
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px)', backgroundSize: '52px 52px' }} />

      <div dir="rtl" className="relative z-10 h-full min-h-[340px] flex items-center justify-between gap-4 px-6 sm:px-10 py-9">
        {/* Texte */}
        <div className="max-w-sm">
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[12px] font-semibold rounded-full px-3 py-1 mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />סמארטפונים כשרים
          </span>
          <h1 className="text-slate-900 text-[28px] sm:text-[38px] font-black leading-[1.1] mb-3">
            הטלפון הכשר<br />
            <span style={{ WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', backgroundImage: 'linear-gradient(135deg,var(--primary),var(--primary-dark))' }}>שחיפשת</span>
          </h1>
          <p className="text-slate-500 text-[14px] sm:text-[15px] mb-6 leading-relaxed">
            מגוון מכשירים מאושרים<br className="hidden sm:block" /> במחירים הטובים ביותר
          </p>
          <div className="flex items-center gap-3">
            <Link href="/products" className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-[14px] font-bold rounded-full px-5 py-2.5 hover:bg-slate-800 transition-colors shadow-lg">
              גלה מוצרים<ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/products?sale=true" className="inline-flex items-center text-slate-700 text-[14px] font-bold rounded-full px-4 py-2.5 border border-slate-300 hover:bg-slate-50 transition-colors">
              מבצעים
            </Link>
          </div>
        </div>

        {/* Cartes produits — desktop (3) */}
        <div className="hidden sm:flex items-end gap-4">
          <Card p={products[0]} />
          <Card p={mid} big />
          <Card p={products[2]} />
        </div>

        {/* Carte produit — mobile (1, la mise en avant) */}
        <div className="sm:hidden">
          <Card p={mid} big />
        </div>
      </div>
    </section>
  )
}