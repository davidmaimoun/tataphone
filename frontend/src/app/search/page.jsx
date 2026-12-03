'use client'
import { Suspense, useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Sparkles, Search } from 'lucide-react'
import productService from '@/services/productService'
import ProductCard from '@/components/product/ProductCard'
import { track } from '@/lib/analytics'

// Chips des entités comprises dans la requête (marque, kosher, prix...)
function ParsedChips({ parsed }) {
  if (!parsed || Object.keys(parsed).length === 0) return null
  const chips = []
  if (parsed.brands?.length) parsed.brands.forEach(b => chips.push(b))
  if (parsed.kosher) chips.push('✡ כשר')
  if (parsed.categories?.length) parsed.categories.forEach(c => chips.push(c))
  if (parsed.maxPrice) chips.push(`עד ₪${parsed.maxPrice}`)
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 mb-6">
      <span className="text-[12px] text-slate-400 font-bold">הבנתי:</span>
      {chips.map((c, i) => (
        <span key={i} className="px-3 py-1 rounded-full text-[12px] font-bold bg-primary-50 text-primary-700 border border-primary-100">{c}</span>
      ))}
    </div>
  )
}

function Grid({ items }) {
  return (
    <div className="products-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 items-stretch">
      {items.map(p => <ProductCard key={p._id} product={p} />)}
    </div>
  )
}

function SearchInner() {
  const params = useSearchParams()
  const q = params.get('q') || ''
  const smart = params.get('mode') === 'voice'      // recherche vocale → analyse « intelligente »
  const [data, setData] = useState({ products: [], related: [], parsed: {} })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!q.trim()) { setLoading(false); return }
    setLoading(true)
    ;(async () => {
      try {
        if (smart) {
          const d = await productService.smartSearch(q, 24)
          // Rien trouvé par l'analyse → on retombe sur la recherche normale
          if (d?.products?.length) { setData(d); track('search', { q, results: d.products.length, voice: true }); return }
          const n = await productService.getAll({ q, limit: 48 })
          setData({ products: n?.products || [], related: d?.related || [], parsed: d?.parsed || {} })
          track('search', { q, results: n?.products?.length || 0, voice: true })
        } else {
          // Recherche normale : la même que les suggestions du menu déroulant
          const n = await productService.getAll({ q, limit: 48 })
          setData({ products: n?.products || [], related: [], parsed: {} })
          track('search', { q, results: n?.products?.length || 0 })
        }
      } catch {} finally { setLoading(false) }
    })()
  }, [q, smart])

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-6">
      <div className="flex items-center gap-2 mb-1">
        {smart ? <Sparkles className="w-5 h-5 text-primary-500" /> : <Search className="w-5 h-5 text-primary-500" />}
        <h1 className="font-black text-2xl sm:text-3xl text-slate-900">{smart ? 'חיפוש קולי חכם' : 'תוצאות חיפוש'}</h1>
      </div>
      <p className="text-[14px] text-slate-500 mb-5">תוצאות עבור "<span className="font-semibold text-slate-700">{q}</span>"</p>

      <ParsedChips parsed={data.parsed} />

      {loading ? (
        <div className="products-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="bg-white/60 rounded-2xl animate-pulse" style={{ height: 300 }} />)}
        </div>
      ) : data.products.length === 0 && data.related.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-6xl mb-4">🔍</p>
          <p className="font-black text-xl text-slate-800 mb-2">לא נמצאו תוצאות</p>
          <p className="text-slate-500 text-[14px]">נסו מילה אחרת, למשל שם המותג או הדגם</p>
        </div>
      ) : (
        <>
          {data.products.length > 0 && (
            <>
              <p className="text-[13px] font-bold text-slate-400 mb-3">{data.products.length} מוצרים מתאימים</p>
              <Grid items={data.products} />
            </>
          )}

          {data.related.length > 0 && (
            <div className="mt-12">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h2 className="font-black text-xl text-slate-900">אולי יעניין אותך גם</h2>
              </div>
              <Grid items={data.related} />
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-slate-400"><Search className="w-6 h-6 mx-auto animate-pulse" /></div>}>
      <SearchInner />
    </Suspense>
  )
}