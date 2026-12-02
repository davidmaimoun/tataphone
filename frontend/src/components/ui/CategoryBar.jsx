'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { categoryHref } from '@/lib/seo'
import Image from 'next/image'
import metaService from '@/services/metaService'
import productService from '@/services/productService'

// Photos Unsplash adaptées, choisies par mot-clé hébreu (placeholders en attendant tes propres photos)
const IMG_MAP = [
  { kw: ['סמארטפון', 'סלולר', 'נייד'], id: 'photo-1592899677977-9c10ca588bbd' },
  { kw: ['טלפון'],                      id: 'photo-1511707171634-5f897ff02aa9' },
  { kw: ['מצלמ'],                       id: 'photo-1516035069371-29a1b244cc32' },
  { kw: ['אוזני'],                      id: 'photo-1505740420928-5e560c06d30e' },
  { kw: ['רמקול'],                      id: 'photo-1608043152269-423dbba4e7e1' },
  { kw: ['שעו'],                        id: 'photo-1523275335684-37898b6baf30' },
  { kw: ['טאבלט'],                      id: 'photo-1561154464-82e9adf32764' },
  { kw: ['סולל'],                       id: 'photo-1609091839311-d5365f9ff1c5' },
  { kw: ['מטען'],                       id: 'photo-1583394838336-acd977736f90' },
  { kw: ['כיסוי', 'כיסו'],             id: 'photo-1601593346740-925612772716' },
  { kw: ['נגן', 'mp3'],                id: 'photo-1445985543470-41fba5c3144a' },
  { kw: ['כשר'],                        id: 'photo-1580910051074-3eb694886505' },
  { kw: ['תומך'],                       id: 'photo-1601784551446-20c9e07cdbdb' },
]

const imgFor = (name) => {
  const n = (name || '').toLowerCase()
  const hit = IMG_MAP.find(m => m.kw.some(k => n.includes(k.toLowerCase())))
  return hit ? `https://images.unsplash.com/${hit.id}?w=200&h=200&fit=crop&q=80` : null
}

const GRADIENTS = [
  ['#F4E1D2', '#DBA575'], ['#E0E7FF', '#A5B4FC'], ['#DCFCE7', '#86EFAC'], ['#FEE2E2', '#FCA5A5'],
  ['#FEF3C7', '#FCD34D'], ['#E0F2FE', '#7DD3FC'], ['#F3E8FF', '#D8B4FE'], ['#FCE7F3', '#F9A8D4'],
]

export default function CategoryBar() {
  const [cats, setCats] = useState([])   // [{ name, image }]

  useEffect(() => {
    let alive = true
    ;(async () => {
      // 1) catégories avec image (méta)
      let list = await metaService.getCategoryImages()
      // 2) fallback : déduites des produits (sans image perso)
      if (!list || list.length === 0) {
        try {
          const r = await productService.getAll({ limit: 9999 })
          const set = new Set((r?.products || []).map(p => (p.category || '').trim()).filter(Boolean))
          list = Array.from(set).map(name => ({ name, image: '' }))
        } catch { list = [] }
      }
      if (alive) setCats((list || []).filter(c => c && c.name))
    })()
    return () => { alive = false }
  }, [])

  if (!cats.length) return null

  return (
    <section className="relative z-0 py-2 bg-white border-b border-slate-100">
      <div className="w-full relative" style={{ paddingLeft: '3%', paddingRight: '3%' }}>
        <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-1 justify-start lg:justify-center">
          {cats.map(({ name, image }, i) => {
            const img = image || imgFor(name)   // image perso > Unsplash par mot-clé > dégradé
            const [a, b] = GRADIENTS[i % GRADIENTS.length]
            return (
              <Link key={name} href={categoryHref(name)}
                className="group flex flex-col items-center gap-1.5 flex-shrink-0" style={{ width: 'clamp(54px, 8vw, 72px)' }}>
                <div className="relative rounded-full overflow-hidden border-2 border-slate-100 group-hover:border-primary-400 transition-all duration-300 group-hover:shadow-lg w-full aspect-square flex items-center justify-center"
                  style={img ? undefined : { background: `linear-gradient(135deg, ${a}, ${b})` }}>
                  {img ? (
                    <Image src={img} alt={name} fill sizes="72px" unoptimized className="object-cover group-hover:scale-110 transition-transform duration-500" />
                  ) : (
                    <span className="font-black text-white/90 text-lg sm:text-xl group-hover:scale-110 transition-transform duration-500" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.15)' }}>
                      {name.trim().charAt(0)}
                    </span>
                  )}
                </div>
                <span className="text-[10px] sm:text-[11px] font-semibold text-slate-600 group-hover:text-primary-600 transition-colors text-center leading-tight line-clamp-2">{name}</span>
              </Link>
            )
          })}
        </div>
        <div className="lg:hidden pointer-events-none absolute top-0 bottom-0 left-0 w-10" style={{ background: 'linear-gradient(90deg, #fff 20%, transparent)' }} />
      </div>
    </section>
  )
}
