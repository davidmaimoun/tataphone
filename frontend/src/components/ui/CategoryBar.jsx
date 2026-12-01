'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import metaService from '@/services/metaService'
import productService from '@/services/productService'

// Dégradés doux qui tournent par index (pas de photos inventées)
const GRADIENTS = [
  ['#F4E1D2', '#DBA575'],
  ['#E0E7FF', '#A5B4FC'],
  ['#DCFCE7', '#86EFAC'],
  ['#FEE2E2', '#FCA5A5'],
  ['#FEF3C7', '#FCD34D'],
  ['#E0F2FE', '#7DD3FC'],
  ['#F3E8FF', '#D8B4FE'],
  ['#FCE7F3', '#F9A8D4'],
]

export default function CategoryBar() {
  const [cats, setCats] = useState([])

  useEffect(() => {
    let alive = true
    ;(async () => {
      // 1) catégories réelles depuis la méta
      let list = await metaService.get('categories')
      // 2) fallback : déduites des produits existants
      if (!list || list.length === 0) {
        try {
          const r = await productService.getAll({ limit: 9999 })
          const set = new Set((r?.products || []).map(p => (p.category || '').trim()).filter(Boolean))
          list = Array.from(set)
        } catch { list = [] }
      }
      if (alive) setCats((list || []).filter(Boolean))
    })()
    return () => { alive = false }
  }, [])

  if (!cats.length) return null

  return (
    <section className="relative z-0 py-2 bg-white border-b border-slate-100">
      <div className="w-full relative" style={{ paddingLeft: '3%', paddingRight: '3%' }}>
        <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1 justify-start lg:justify-center">
          {cats.map((name, i) => {
            const [a, b] = GRADIENTS[i % GRADIENTS.length]
            return (
              <Link key={name} href={`/products?category=${encodeURIComponent(name)}`}
                className="group flex flex-col items-center gap-1.5 flex-shrink-0" style={{ width: 'clamp(54px, 8vw, 72px)' }}>
                <div className="relative rounded-full overflow-hidden border-2 border-slate-100 group-hover:border-primary-400 transition-all duration-300 group-hover:shadow-lg w-full aspect-square flex items-center justify-center"
                  style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
                  <span className="font-black text-white/90 text-lg sm:text-xl group-hover:scale-110 transition-transform duration-500" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.15)' }}>
                    {name.trim().charAt(0)}
                  </span>
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 group-hover:text-primary-600 transition-colors text-center leading-tight line-clamp-2">{name}</span>
              </Link>
            )
          })}
        </div>
        {/* Fondu sur le bord gauche pour signaler le scroll horizontal (mobile) */}
        <div className="lg:hidden pointer-events-none absolute top-0 bottom-0 left-0 w-10" style={{ background: 'linear-gradient(90deg, #fff 20%, transparent)' }} />
      </div>
    </section>
  )
}