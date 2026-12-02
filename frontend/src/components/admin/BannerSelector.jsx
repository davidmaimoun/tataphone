'use client'
import { useState, useEffect, useMemo } from 'react'
import { Images, Search, X, GripVertical, ChevronDown, ChevronUp, Check } from 'lucide-react'
import productService from '@/services/productService'
import settingsService from '@/services/settingsService'
import ProductImage from '@/components/product/ProductImage'
import toast from 'react-hot-toast'

const MAX = 3

export default function BannerSelector() {
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState([])
  const [ids, setIds] = useState([])          // IDs sélectionnés, dans l'ordre
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const [prodRes, settings] = await Promise.all([
          productService.getAll({ limit: 9999 }),
          settingsService.get(),
        ])
        setAll(prodRes?.products || [])
        setIds((settings?.bannerProductIds || []).slice(0, MAX))
      } catch { toast.error('Failed to load data') }
      finally { setLoading(false) }
    })()
  }, [])

  const byId = useMemo(() => Object.fromEntries(all.map(p => [p._id, p])), [all])
  const selected = ids.map(id => byId[id]).filter(Boolean)

  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return all.filter(p =>
      !ids.includes(p._id) && (
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q)
      )
    ).slice(0, 8)
  }, [search, all, ids])

  const add = (id) => { if (ids.length >= MAX || ids.includes(id)) return; setIds([...ids, id]); setSearch('') }
  const remove = (id) => setIds(ids.filter(x => x !== id))
  const move = (i, dir) => {
    const j = i + dir
    if (j < 0 || j >= ids.length) return
    const next = [...ids];[next[i], next[j]] = [next[j], next[i]]; setIds(next)
  }

  const save = async () => {
    setSaving(true)
    try {
      await settingsService.update({ bannerProductIds: ids })
      toast.success('Banner saved ✓')
    } catch { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const price = (p) => (p?.priceMin ?? p?.price)?.toLocaleString?.() ?? '—'

  return (
    <div className="bg-indigo-50/60 border border-indigo-200 rounded-2xl mb-6 overflow-hidden" dir="auto">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-indigo-50 transition-colors">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-indigo-500 flex items-center justify-center"><Images className="w-4 h-4 text-white" /></div>
          <div className="text-left">
            <p className="font-black text-slate-800 text-[14px]">Main banner products</p>
            <p className="text-[11px] text-slate-500">Choose up to {MAX} products to show at the top of the page ({selected.length}/{MAX})</p>
          </div>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-indigo-200 pt-4">
          {loading ? (
            <p className="text-center text-slate-400 text-sm py-6">Loading...</p>
          ) : (
            <>
              {/* Sélection actuelle */}
              <div className="space-y-2 mb-4">
                {selected.length === 0 && (
                  <p className="text-[13px] text-slate-400 text-center py-4 border border-dashed border-slate-200 rounded-xl">
                    No products selected — the banner will show best sellers by default
                  </p>
                )}
                {selected.map((p, i) => (
                  <div key={p._id} className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-2 pl-3">
                    <div className="flex flex-col gap-0.5">
                      <button onClick={() => move(i, -1)} disabled={i === 0} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronUp className="w-3.5 h-3.5" /></button>
                      <button onClick={() => move(i, 1)} disabled={i === selected.length - 1} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronDown className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="w-11 h-11 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                      <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={10} className="w-full h-full object-contain p-1" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-slate-800 truncate">{p.name}</p>
                      <p className="text-[11px] text-slate-400">{p.sku || '—'} · ₪{price(p)}</p>
                    </div>
                    <span className="text-[11px] font-black text-indigo-500 bg-indigo-50 rounded-lg px-2 py-1">#{i + 1}</span>
                    <button onClick={() => remove(p._id)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"><X className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              {/* Ajout par recherche */}
              {ids.length < MAX && (
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder='Add a product (name, brand or SKU)...'
                    className="input w-full pl-10" />
                  {results.length > 0 && (
                    <div className="absolute z-20 top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden max-h-72 overflow-y-auto">
                      {results.map(p => (
                        <button key={p._id} onClick={() => add(p._id)} className="w-full flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 transition-colors text-left">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                            <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={9} className="w-full h-full object-contain p-1" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-slate-800 truncate">{p.name}</p>
                            <p className="text-[11px] text-slate-400">{p.sku || '—'} · ₪{price(p)}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button onClick={save} disabled={saving} className="btn btn-primary w-full gap-2 disabled:opacity-50">
                <Check className="w-4 h-4" />{saving ? 'Saving...' : 'Save banner'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
