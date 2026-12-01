'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import { Plus, X, Search, ChevronUp, ChevronDown, Trash2, Image as ImageIcon, Package, Check, Upload, Loader2, GripVertical } from 'lucide-react'
import productService from '@/services/productService'
import settingsService from '@/services/settingsService'
import ProductImage from '@/components/product/ProductImage'
import toast from 'react-hot-toast'

const MAX_TABS = 6
const MAX_PROD = 6

const newTab = () => ({
  _k: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  tag: 'חדש בחנות',
  title: 'הטלפון',
  highlight: 'הכשר',
  sub: 'מגוון מכשירים מאושרים במחירים הטובים ביותר',
  type: 'products',
  productIds: [],
  image: '',
  ctaTo: '/products',
  cta2To: '/products?sale=true',
})

export default function AdminBannerPage() {
  const [tabs, setTabs] = useState([])
  const [all, setAll] = useState([])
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
        const saved = (settings?.heroSlides || []).map(t => ({ ...newTab(), ...t, _k: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}` }))
        setTabs(saved.length ? saved : [newTab()])
      } catch { toast.error('שגיאה בטעינה'); setTabs([newTab()]) }
      finally { setLoading(false) }
    })()
  }, [])

  const byId = useMemo(() => Object.fromEntries(all.map(p => [p._id, p])), [all])

  const patch = (i, data) => setTabs(ts => ts.map((t, idx) => idx === i ? { ...t, ...data } : t))
  const addTab = () => { if (tabs.length >= MAX_TABS) return toast.error(`מקסימום ${MAX_TABS} טאבים`); setTabs(ts => [...ts, newTab()]) }
  const removeTab = (i) => setTabs(ts => ts.filter((_, idx) => idx !== i))
  const moveTab = (i, dir) => setTabs(ts => {
    const j = i + dir; if (j < 0 || j >= ts.length) return ts
    const next = [...ts];[next[i], next[j]] = [next[j], next[i]]; return next
  })

  const save = async () => {
    setSaving(true)
    try {
      const clean = tabs.map(({ _k, ...rest }) => rest)
      await settingsService.update({ heroSlides: clean })
      toast.success('הבאנר נשמר ✓')
    } catch { toast.error('שגיאה בשמירה') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="p-8 text-center text-slate-400">טוען...</div>

  return (
    <div className="p-6 lg:p-8 max-w-4xl" dir="rtl">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-slate-900">באנר ראשי</h1>
          <p className="text-[13px] text-slate-500 mt-1">נהל את הטאבים של הבאנר — כותרות, מוצרים או תמונה. {tabs.length}/{MAX_TABS} טאבים</p>
        </div>
        <div className="flex gap-2">
          <button onClick={addTab} className="btn btn-secondary gap-1.5"><Plus className="w-4 h-4" />טאב חדש</button>
          <button onClick={save} disabled={saving} className="btn btn-primary gap-1.5 disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}שמור
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {tabs.map((t, i) => (
          <TabEditor key={t._k} tab={t} index={i} total={tabs.length} byId={byId} all={all}
            onPatch={(d) => patch(i, d)} onRemove={() => removeTab(i)} onMove={(dir) => moveTab(i, dir)} />
        ))}
      </div>

      <div className="mt-6">
        <button onClick={save} disabled={saving} className="btn btn-primary w-full gap-2 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{saving ? 'שומר...' : 'שמור באנר'}
        </button>
      </div>
    </div>
  )
}

function TabEditor({ tab, index, total, byId, all, onPatch, onRemove, onMove }) {
  const [search, setSearch] = useState('')
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const selected = (tab.productIds || []).map(id => byId[id]).filter(Boolean)
  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return all.filter(p => !tab.productIds?.includes(p._id) && (
      p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q) || p.brand?.toLowerCase().includes(q)
    )).slice(0, 8)
  }, [search, all, tab.productIds])

  const addProd = (id) => { if ((tab.productIds || []).length >= MAX_PROD) return; onPatch({ productIds: [...(tab.productIds || []), id] }); setSearch('') }
  const removeProd = (id) => onPatch({ productIds: (tab.productIds || []).filter(x => x !== id) })
  const moveProd = (k, dir) => {
    const arr = [...(tab.productIds || [])]; const j = k + dir; if (j < 0 || j >= arr.length) return
    ;[arr[k], arr[j]] = [arr[j], arr[k]]; onPatch({ productIds: arr })
  }

  const onFile = async (e) => {
    const f = e.target.files?.[0]; if (!f) return
    setUploading(true)
    try { const url = await settingsService.uploadBannerImage(f); if (url) onPatch({ image: url }); else toast.error('העלאה נכשלה') }
    catch { toast.error('העלאה נכשלה') }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const price = (p) => (p?.priceMin ?? p?.price)?.toLocaleString?.() ?? '—'

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-primary-600 text-white text-[12px] font-black flex items-center justify-center">{index + 1}</span>
          <span className="text-[13px] font-bold text-slate-700">טאב {index + 1}</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => onMove(-1)} disabled={index === 0} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-200 text-slate-400 disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
          <button onClick={() => onMove(1)} disabled={index === total - 1} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-slate-200 text-slate-400 disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
          <button onClick={onRemove} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Textes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block"><span className="text-[11px] font-bold text-slate-500">תווית (badge)</span>
            <input value={tab.tag} onChange={e => onPatch({ tag: e.target.value })} className="input w-full mt-1" placeholder="חדש בחנות" /></label>
          <label className="block"><span className="text-[11px] font-bold text-slate-500">כפתור CTA → קישור</span>
            <input value={tab.ctaTo} onChange={e => onPatch({ ctaTo: e.target.value })} dir="ltr" className="input w-full mt-1" placeholder="/products" /></label>
          <label className="block"><span className="text-[11px] font-bold text-slate-500">כותרת</span>
            <input value={tab.title} onChange={e => onPatch({ title: e.target.value })} className="input w-full mt-1" placeholder="הטלפון" /></label>
          <label className="block"><span className="text-[11px] font-bold text-slate-500">מילה מודגשת (צבע)</span>
            <input value={tab.highlight} onChange={e => onPatch({ highlight: e.target.value })} className="input w-full mt-1" placeholder="הכשר" /></label>
          <label className="block sm:col-span-2"><span className="text-[11px] font-bold text-slate-500">תת-כותרת</span>
            <input value={tab.sub} onChange={e => onPatch({ sub: e.target.value })} className="input w-full mt-1" placeholder="מגוון מכשירים מאושרים..." /></label>
        </div>

        {/* Type */}
        <div className="flex items-center gap-2">
          <button onClick={() => onPatch({ type: 'products' })}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold transition-all ${tab.type !== 'image' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            <Package className="w-3.5 h-3.5" />מוצרים
          </button>
          <button onClick={() => onPatch({ type: 'image' })}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold transition-all ${tab.type === 'image' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
            <ImageIcon className="w-3.5 h-3.5" />תמונה
          </button>
        </div>

        {/* Mode produits */}
        {tab.type !== 'image' && (
          <div className="space-y-2">
            {selected.map((p, k) => (
              <div key={p._id} className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 pr-2.5">
                <div className="flex flex-col">
                  <button onClick={() => moveProd(k, -1)} disabled={k === 0} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronUp className="w-3 h-3" /></button>
                  <button onClick={() => moveProd(k, 1)} disabled={k === selected.length - 1} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronDown className="w-3 h-3" /></button>
                </div>
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-white flex-shrink-0">
                  <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={9} className="w-full h-full object-contain p-0.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold text-slate-800 truncate">{p.name}</p>
                  <p className="text-[10px] text-slate-400">{p.sku || '—'} · ₪{price(p)}</p>
                </div>
                <span className="text-[10px] font-black text-primary-500 bg-primary-50 rounded px-1.5 py-0.5">#{k + 1}</span>
                <button onClick={() => removeProd(p._id)} className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"><X className="w-3.5 h-3.5" /></button>
              </div>
            ))}
            {(tab.productIds || []).length < MAX_PROD && (
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder='הוסף מוצר (שם, מותג או מק"ט)...' className="input w-full pr-10" />
                {results.length > 0 && (
                  <div className="absolute z-20 top-full mt-1 w-full bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden max-h-64 overflow-y-auto">
                    {results.map(p => (
                      <button key={p._id} onClick={() => addProd(p._id)} className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-primary-50 text-right">
                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                          <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={8} className="w-full h-full object-contain p-0.5" />
                        </div>
                        <div className="flex-1 min-w-0"><p className="text-[12px] font-semibold text-slate-800 truncate">{p.name}</p><p className="text-[10px] text-slate-400">{p.sku || '—'} · ₪{price(p)}</p></div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode image */}
        {tab.type === 'image' && (
          <div className="space-y-2">
            {tab.image ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <img src={tab.image} alt="" className="w-full max-h-52 object-contain" />
                <button onClick={() => onPatch({ image: '' })} className="absolute top-2 left-2 w-7 h-7 flex items-center justify-center rounded-lg bg-white/90 shadow text-slate-500 hover:text-red-500"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="w-full h-28 flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 hover:border-primary-300 hover:text-primary-500 transition-colors">
                {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                <span className="text-[12px] font-bold">{uploading ? 'מעלה...' : 'העלה תמונה'}</span>
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
            <label className="block"><span className="text-[11px] font-bold text-slate-500">או הדבק כתובת תמונה (URL)</span>
              <input value={tab.image} onChange={e => onPatch({ image: e.target.value })} dir="ltr" className="input w-full mt-1" placeholder="https://..." /></label>
          </div>
        )}
      </div>
    </div>
  )
}