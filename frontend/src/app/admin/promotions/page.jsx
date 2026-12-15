'use client'
// Promotions : campagnes (nom, % ou ₪, plusieurs produits, affichées sur l'accueil) et prix spéciaux (un produit).
// Les prix sont réellement modifiés ; terminer une promo remet les prix normaux.
import { useState, useEffect, useMemo, useCallback } from 'react'
import { Search, Tag, Trash2, Megaphone, BadgePercent, Check, X, Loader2, Home, CalendarClock, ChevronDown, ChevronUp, Package } from 'lucide-react'
import api from '@/services/api'
import productService from '@/services/productService'
import toast from 'react-hot-toast'

const money = n => `₪${Math.round(Number(n) || 0).toLocaleString('en-US')}`
const STYLES = [
  { v: 'banner', l: 'A — Red banner', cls: 'bg-gradient-to-l from-orange-500 via-red-500 to-red-700 text-white' },
  { v: 'coupon', l: 'B — Coupon', cls: 'bg-white border border-dashed border-[#CC785C] text-[#2A1C16]' },
  { v: 'title', l: 'C — Big title', cls: 'bg-white text-red-600' },
]
// prix normal d'un produit (avant toute promo)
const regularOf = p => (p.promoId && p.originalPrice) ? p.originalPrice : (p.priceMin ?? p.price)

// Variantes (couleurs) d'un produit : prix normal de chacune (avant promo)
const varsOf = p => (p?.variants || []).filter(v => v.sku)
const vLabel = v => Object.values(v.attributes || {}).join(' · ') || v.sku
const vRegular = v => (v.promoId && v.originalPrice) ? v.originalPrice : v.price

// Pastilles de couleurs à cocher (toutes cochées = tout le produit)
function VariantPicker({ p, chosen, onChange, mode, value, tone = 'red' }) {
  const vs = varsOf(p)
  if (vs.length < 2) return null
  const all = vs.map(v => v.sku)
  const cur = chosen || all
  const toggle = sku => { const n = cur.includes(sku) ? cur.filter(x => x !== sku) : [...cur, sku]; onChange(n.length === all.length ? undefined : n) }
  return (
    <div className="flex flex-wrap gap-1.5 mt-1.5 ms-7">
      {vs.map(v => {
        const on = cur.includes(v.sku), np = compute(vRegular(v), mode, value)
        return (
          <button type="button" key={v.sku} onClick={e => { e.stopPropagation(); toggle(v.sku) }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[12px] font-semibold ${on ? (tone === 'red' ? 'border-red-300 bg-white text-slate-800' : 'border-emerald-300 bg-white text-slate-800') : 'border-slate-200 bg-slate-50 text-slate-400 line-through'}`}>
            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center ${on ? (tone === 'red' ? 'bg-red-500 border-red-500' : 'bg-emerald-600 border-emerald-600') : 'border-slate-300'}`}>{on && <Check className="w-2.5 h-2.5 text-white" />}</span>
            <span dir="rtl">{vLabel(v)}</span>
            <span className="text-slate-400 font-normal">{money(vRegular(v))}{on && np !== null ? ` → ` : ''}</span>
            {on && np !== null && <span className="text-red-600 font-black">{money(np)}</span>}
          </button>
        )
      })}
    </div>
  )
}

function compute(base, mode, value) {
  const v = Number(value)
  if (!base || !v || v <= 0) return null
  let n = mode === 'percent' ? base * (1 - v / 100) : mode === 'amount' ? base - v : v
  n = Math.round(n)
  return n > 0 && n < base ? n : null
}
const modeLabel = (m, v) => m === 'percent' ? `-${Math.round(v)}%` : m === 'amount' ? `-₪${Math.round(v)}` : `₪${Math.round(v)}`

function SearchBox({ value, onChange, placeholder = 'Search by name, brand or SKU…' }) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      {/* padding en style inline : la classe .input écrase pl-* */}
      <input value={value} onChange={e => onChange(e.target.value)} className="input text-sm" style={{ paddingLeft: 36 }} placeholder={placeholder} />
    </div>
  )
}

function useFilteredProducts(products) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [brand, setBrand] = useState('')
  const cats = useMemo(() => [...new Set(products.map(p => p.subCategory || p.category).filter(Boolean))], [products])
  const brands = useMemo(() => [...new Set(products.map(p => p.brand).filter(Boolean))].sort(), [products])
  const list = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean)
    return products.filter(p => {
      const t = `${p.name} ${p.nameEn || ''} ${p.brand} ${p.sku} ${(p.variants || []).map(v => v.sku).join(' ')}`.toLowerCase()
      return w.every(x => t.includes(x)) && (!cat || (p.subCategory || p.category) === cat) && (!brand || p.brand === brand)
    })
  }, [products, q, cat, brand])
  const bar = (
    <div className="flex gap-2 flex-wrap mb-3">
      <SearchBox value={q} onChange={setQ} />
      <select value={cat} onChange={e => setCat(e.target.value)} className="input text-sm" style={{ width: 'auto', minWidth: 170 }}><option value="">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select>
      <select value={brand} onChange={e => setBrand(e.target.value)} className="input text-sm" style={{ width: 'auto', minWidth: 150 }}><option value="">All brands</option>{brands.map(b => <option key={b}>{b}</option>)}</select>
    </div>
  )
  return { list, bar }
}

function Thumb({ p }) {
  return p.images?.[0]
    ? <img src={p.images[0]} alt="" className="w-9 h-9 rounded-lg object-contain bg-slate-50 border border-slate-100 flex-shrink-0" />
    : <span className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0"><Package className="w-4 h-4 text-slate-300" /></span>
}

function PName({ p }) {
  return (
    <span className="flex-1 min-w-0">
      <span className="block text-[13px] font-bold text-slate-800 truncate">{p.nameEn || p.name}</span>
      <span className="block text-[11.5px] text-slate-400 truncate" dir="rtl" style={{ textAlign: 'left' }}>{p.name}</span>
    </span>
  )
}

// ── Formulaire campagne ─────────────────────────────────────────────────────
function CampaignForm({ products, promos, onDone, onCancel }) {
  const [f, setF] = useState({ name: '', subtitle: '', mode: 'percent', value: 10, endDate: '', showOnHome: true, style: 'banner' })
  const [sel, setSel] = useState([])
  const [vsel, setVsel] = useState({})        // { productId: [sku…] } — absent = toutes les couleurs
  const [busy, setBusy] = useState(false)
  const { list, bar } = useFilteredProducts(products)
  const promoName = id => promos.find(x => x._id === id)?.name
  const toggle = id => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const allShown = list.length > 0 && list.every(p => sel.includes(p._id))
  const invalid = sel.filter(id => { const p = products.find(x => x._id === id); return p && compute(regularOf(p), f.mode, f.value) === null })

  const submit = async () => {
    if (!f.name.trim()) return toast.error('Give the campaign a name (shown on the home page)')
    if (!sel.length) return toast.error('Select at least one product')
    setBusy(true)
    try {
      const variantSkus = Object.fromEntries(Object.entries(vsel).filter(([id, v]) => sel.includes(id) && v?.length))
      const r = await api.post('/promotions/', { kind: 'campaign', ...f, productIds: sel, variantSkus })
      const sk = r.data.skipped?.length
      toast.success(`Campaign “${f.name}” is live on ${r.data.promotion.productCount} products${sk ? ` (${sk} skipped)` : ''}`)
      onDone()
    } catch (e) { toast.error(e?.response?.data?.error || 'Failed') } finally { setBusy(false) }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6 space-y-4">
      <div className="flex items-center justify-between"><h2 className="font-black text-[16px] text-slate-900 flex items-center gap-2"><Megaphone className="w-5 h-5 text-red-500" />New campaign</h2><button onClick={onCancel}><X className="w-5 h-5 text-slate-400" /></button></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div><label className="text-[12px] font-bold text-slate-500 mb-1 block">Campaign name * <span className="font-normal">(big title on the home page)</span></label><input dir="rtl" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} className="input" placeholder="מבצע חנוכה" /></div>
        <div><label className="text-[12px] font-bold text-slate-500 mb-1 block">Subtitle <span className="font-normal">(optional)</span></label><input dir="rtl" value={f.subtitle} onChange={e => setF({ ...f, subtitle: e.target.value })} className="input" placeholder="10% הנחה על נוקיה ושיאומי — עד גמר המלאי" /></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-[12px] font-bold text-slate-500 mb-1 block">Discount</label>
          <div className="flex gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100">
              {[['percent', '%'], ['amount', '₪ off']].map(([m, l]) => <button key={m} type="button" onClick={() => setF({ ...f, mode: m })} className={`px-3 py-1.5 rounded-lg text-[13px] font-bold whitespace-nowrap ${f.mode === m ? 'bg-white shadow text-slate-900' : 'text-slate-500'}`}>{l}</button>)}
            </div>
            <input type="number" min="1" value={f.value} onChange={e => setF({ ...f, value: e.target.value })} className="input w-24" />
          </div>
          <p className="text-[11.5px] text-slate-400 mt-1">{f.mode === 'percent' ? `${f.value || 0}% off every selected product` : `₪${f.value || 0} off every selected product`}</p>
        </div>
        <div><label className="text-[12px] font-bold text-slate-500 mb-1 block">Ends on <span className="font-normal">(optional — prices go back automatically)</span></label><input type="datetime-local" value={f.endDate} onChange={e => setF({ ...f, endDate: e.target.value })} className="input" /></div>
        <label className="flex items-center gap-2 text-[13px] font-semibold text-slate-700 mt-6 cursor-pointer"><input type="checkbox" checked={f.showOnHome} onChange={e => setF({ ...f, showOnHome: e.target.checked })} className="w-4 h-4 accent-red-500" />Show on the home page (first section)</label>
      </div>
      {f.showOnHome && (
        <div>
          <label className="text-[12px] font-bold text-slate-500 mb-1.5 block">Title style on the home page</label>
          <div className="flex gap-2 flex-wrap">
            {STYLES.map(s => (
              <button key={s.v} type="button" onClick={() => setF({ ...f, style: s.v })}
                className={`w-44 rounded-xl p-1 border-2 ${f.style === s.v ? 'border-slate-900' : 'border-transparent'}`}>
                <div className={`h-12 rounded-lg flex items-center justify-center font-black text-[15px] ${s.cls}`} dir="rtl">{f.name || 'מבצע חנוכה'}</div>
                <p className="text-[11.5px] font-bold text-slate-600 mt-1">{s.l}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border border-slate-200 rounded-xl p-3">
        {bar}
        <div className="flex items-center justify-between mb-2 text-[12.5px]">
          <span className="font-bold text-slate-700">{sel.length} selected</span>
          <span className="flex gap-3">
            <button type="button" onClick={() => setSel(s => allShown ? s.filter(id => !list.some(p => p._id === id)) : [...new Set([...s, ...list.map(p => p._id)])])} className="font-bold text-primary-600">{allShown ? 'Unselect shown' : `Select all shown (${list.length})`}</button>
            {sel.length > 0 && <button type="button" onClick={() => setSel([])} className="font-bold text-slate-500">Clear</button>}
          </span>
        </div>
        <div className="max-h-[360px] overflow-y-auto space-y-1">
          {list.map(p => {
            const on = sel.includes(p._id), base = regularOf(p), np = compute(base, f.mode, f.value)
            const nv = varsOf(p).length
            return (
              <div key={p._id} className={`p-2 rounded-lg border ${on ? 'border-red-300 bg-red-50/60' : 'border-slate-100 hover:border-slate-200'}`}>
              <button type="button" onClick={() => toggle(p._id)} className="w-full flex items-center gap-3 text-left">
                <span className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${on ? 'bg-red-500 border-red-500' : 'border-slate-300'}`}>{on && <Check className="w-3 h-3 text-white" />}</span>
                <Thumb p={p} /><PName p={p} />
                {nv > 1 && <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">{on && vsel[p._id] ? `${vsel[p._id].length}/${nv}` : nv} colors</span>}
                {p.promoId && <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md" title="Will move to this campaign">in “{promoName(p.promoId) || 'promo'}”</span>}
                <span className="text-right w-28 flex-shrink-0">
                  {np === null ? <span className="text-[12px] text-rose-500 font-bold">{money(base)} · n/a</span>
                    : <><span className="text-[12px] text-slate-400 line-through mr-1.5">{money(base)}</span><span className="text-[13.5px] font-black text-red-600">{money(np)}</span></>}
                </span>
              </button>
              {on && <VariantPicker p={p} chosen={vsel[p._id]} mode={f.mode} value={f.value}
                onChange={v => setVsel(m => { const n = { ...m }; if (v) n[p._id] = v; else delete n[p._id]; return n })} />}
              </div>
            )
          })}
        </div>
      </div>
      {invalid.length > 0 && <p className="text-[12.5px] text-rose-600 font-semibold">{invalid.length} selected product(s) can’t get this discount (price would be ≤ 0) — they will be skipped.</p>}
      <div className="flex justify-end gap-2">
        <button onClick={onCancel} className="px-4 h-10 rounded-xl border border-slate-200 text-[13px] font-bold text-slate-600">Cancel</button>
        <button onClick={submit} disabled={busy} className="px-5 h-10 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white text-[13.5px] font-black flex items-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}Launch campaign on {sel.length} products
        </button>
      </div>
    </div>
  )
}

// ── Prix spécial (un produit) ───────────────────────────────────────────────
function SingleForm({ products, onDone, onCancel }) {
  const [pick, setPick] = useState(null)
  const [skus, setSkus] = useState(undefined)   // couleurs choisies (undefined = toutes)
  const [mode, setMode] = useState('percent')
  const [value, setValue] = useState('')
  const [endDate, setEndDate] = useState('')
  const [busy, setBusy] = useState(false)
  const { list, bar } = useFilteredProducts(products)
  const chosenVars = varsOf(pick).filter(v => !skus || skus.includes(v.sku))
  const base = pick ? (chosenVars.length > 1 || (chosenVars.length && skus) ? Math.min(...chosenVars.map(vRegular)) : regularOf(pick)) : 0
  const np = pick ? compute(base, mode, value) : null
  const variantPrices = chosenVars.length > 1 ? [...new Set(chosenVars.map(vRegular))] : []

  const submit = async () => {
    if (!pick) return toast.error('Choose a product')
    if (np === null) return toast.error('The new price must be lower than the regular price')
    setBusy(true)
    try {
      if (skus && !skus.length) { setBusy(false); return toast.error('Choose at least one color') }
      await api.post('/promotions/', { kind: 'single', mode, value, endDate, productIds: [pick._id], name: pick.nameEn || pick.name,
        variantSkus: skus ? { [pick._id]: skus } : {} })
      toast.success(`${pick.nameEn || pick.name}: ${money(base)} → ${money(np)}`)
      onDone()
    } catch (e) { toast.error(e?.response?.data?.error || 'Failed') } finally { setBusy(false) }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6">
      <div className="flex items-center justify-between mb-4"><h2 className="font-black text-[16px] text-slate-900 flex items-center gap-2"><BadgePercent className="w-5 h-5 text-emerald-600" />Special price for one product</h2><button onClick={onCancel}><X className="w-5 h-5 text-slate-400" /></button></div>
      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5">
        <div>
          {bar}
          <div className="max-h-[340px] overflow-y-auto space-y-1">
            {list.map(p => (
              <button type="button" key={p._id} onClick={() => { setPick(p); setSkus(undefined) }}
                className={`w-full flex items-center gap-3 p-2 rounded-lg border text-left ${pick?._id === p._id ? 'border-emerald-400 bg-emerald-50/60' : 'border-slate-100 hover:border-slate-200'}`}>
                <Thumb p={p} /><PName p={p} />
                <span className="text-[13px] font-bold text-slate-700">{money(regularOf(p))}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 h-fit">
          {!pick ? <p className="text-[13px] text-slate-400 text-center py-10">← Choose a product in the list</p> : (
            <>
              <div className="flex items-center gap-3 mb-4"><Thumb p={pick} /><PName p={pick} /></div>
              <p className="text-[12px] font-bold text-slate-500">Regular price</p>
              <p className="text-[24px] font-black text-slate-900 mb-1">{money(base)}</p>
              {varsOf(pick).length > 1 && (
                <div className="mb-2">
                  <p className="text-[12px] font-bold text-slate-500">Colors on sale <span className="font-normal">(click to exclude)</span></p>
                  <div className="-ms-7"><VariantPicker p={pick} chosen={skus} onChange={setSkus} mode={mode} value={value} tone="green" /></div>
                </div>
              )}
              {variantPrices.length > 1 && <p className="text-[11.5px] text-amber-700 mb-2">Colors have different prices ({variantPrices.map(money).join(' / ')}) — the discount is applied to each one.</p>}
              <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 my-3">
                {[['percent', '% off'], ['price', 'New price']].map(([m, l]) => <button key={m} type="button" onClick={() => { setMode(m); setValue('') }} className={`px-3 py-1.5 rounded-lg text-[13px] font-bold ${mode === m ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>{l}</button>)}
              </div>
              <div className="flex items-center gap-2">
                <input type="number" min="1" value={value} onChange={e => setValue(e.target.value)} className="input w-32 text-[16px] font-bold" placeholder={mode === 'percent' ? '10' : String(Math.round(base * 0.9))} autoFocus />
                <span className="text-[14px] font-bold text-slate-500">{mode === 'percent' ? '%' : '₪'}</span>
              </div>
              <div className="mt-4 p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="text-[12.5px] font-bold text-slate-500">Customers will pay</span>
                {np === null ? <span className="text-[13px] font-bold text-slate-300">—</span>
                  : <span><span className="text-[13px] text-slate-400 line-through mr-2">{money(base)}</span><span className="text-[22px] font-black text-red-600">{money(np)}</span><span className="text-[12px] font-bold text-emerald-600 ml-2">-{Math.round((1 - np / base) * 100)}%</span></span>}
              </div>
              <label className="text-[12px] font-bold text-slate-500 mt-4 mb-1 block">Ends on (optional)</label>
              <input type="datetime-local" value={endDate} onChange={e => setEndDate(e.target.value)} className="input" />
              <button onClick={submit} disabled={busy || np === null} className="w-full mt-4 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[14px] font-black flex items-center justify-center gap-2">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}Apply special price
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Page ────────────────────────────────────────────────────────────────────
export default function AdminPromotions() {
  const [promos, setPromos] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(null)      // 'campaign' | 'single' | null
  const [open, setOpen] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [pr, ps] = await Promise.all([api.get('/promotions/').then(r => r.data), productService.getAllPaged()])
      setPromos(Array.isArray(pr) ? pr : []); setProducts(ps || [])
    } catch { toast.error('Could not load promotions') } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const byId = useMemo(() => Object.fromEntries(products.map(p => [p._id, p])), [products])
  const campaigns = promos.filter(p => p.kind === 'campaign')
  const singles = promos.filter(p => p.kind === 'single')
  const done = () => { setForm(null); load() }

  const end = async (p) => {
    if (!confirm(`End “${p.name}”? Regular prices will be restored on ${p.productCount} product(s).`)) return
    await api.delete(`/promotions/${p._id}`); toast.success('Promotion ended — prices restored'); load()
  }
  const removeOne = async (promo, pid) => { await api.delete(`/promotions/${promo._id}/products/${pid}`); toast.success('Product removed — regular price restored'); load() }
  const patch = async (promo, data) => { await api.put(`/promotions/${promo._id}`, data); load() }

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div><h1 className="text-2xl font-black text-slate-900">Promotions</h1><p className="text-[13px] text-slate-400">Prices change on the site right away. Ending a promotion puts the regular prices back.</p></div>
        <div className="flex gap-2">
          <button onClick={() => setForm('single')} className="px-4 h-10 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-700 flex items-center gap-2"><BadgePercent className="w-4 h-4 text-emerald-600" />Special price (1 product)</button>
          <button onClick={() => setForm('campaign')} className="px-4 h-10 rounded-xl bg-red-500 hover:bg-red-600 text-white text-[13px] font-black flex items-center gap-2"><Megaphone className="w-4 h-4" />New campaign</button>
        </div>
      </div>

      {form === 'campaign' && <CampaignForm products={products} promos={promos} onDone={done} onCancel={() => setForm(null)} />}
      {form === 'single' && <SingleForm products={products} onDone={done} onCancel={() => setForm(null)} />}

      {loading ? <div className="h-40 rounded-2xl bg-white border border-slate-100 animate-pulse" /> : (
        <>
          <h2 className="font-black text-[15px] text-slate-800 mb-2 flex items-center gap-2"><Megaphone className="w-4 h-4 text-red-500" />Campaigns ({campaigns.length})</h2>
          {!campaigns.length ? <div className="p-8 mb-6 text-center text-slate-400 bg-white rounded-2xl border border-slate-100"><Tag className="w-9 h-9 mx-auto mb-2 text-slate-200" />No campaign running</div> : (
            <div className="space-y-3 mb-8">
              {campaigns.map(c => (
                <div key={c._id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="flex flex-wrap items-center gap-3 p-4">
                    <span className="px-2.5 py-1 rounded-lg bg-red-500 text-white text-[13px] font-black" dir="ltr">{modeLabel(c.mode, c.value)}</span>
                    <div className="flex-1 min-w-[180px]">
                      <p className="font-black text-[16px] text-slate-900" dir="rtl" style={{ textAlign: 'left' }}>{c.name}</p>
                      <p className="text-[12px] text-slate-400 flex items-center gap-3 flex-wrap">
                        <span>{c.productCount} products</span>
                        {c.endDate ? <span className="flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" />ends {new Date(c.endDate + 'Z').toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> : <span>no end date</span>}
                      </p>
                    </div>
                    <label className="flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 cursor-pointer"><input type="checkbox" checked={c.showOnHome} onChange={e => patch(c, { showOnHome: e.target.checked })} className="accent-red-500" /><Home className="w-3.5 h-3.5" />On home</label>
                    <select value={c.style} onChange={e => patch(c, { style: e.target.value })} className="input text-[12.5px] py-1.5" style={{ width: 'auto' }}>{STYLES.map(s => <option key={s.v} value={s.v}>{s.l}</option>)}</select>
                    <button onClick={() => setOpen(o => ({ ...o, [c._id]: !o[c._id] }))} className="px-3 h-9 rounded-lg border border-slate-200 text-[12.5px] font-bold text-slate-600 flex items-center gap-1">Products{open[c._id] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}</button>
                    <button onClick={() => end(c)} className="px-3 h-9 rounded-lg bg-rose-50 text-rose-600 text-[12.5px] font-bold flex items-center gap-1"><Trash2 className="w-4 h-4" />End</button>
                  </div>
                  {open[c._id] && (
                    <div className="border-t border-slate-100 p-3 space-y-1">
                      {c.productIds.map(id => { const p = byId[id]; if (!p) return null
                        return (
                          <div key={id} className="flex items-center gap-3 p-1.5">
                            <Thumb p={p} /><PName p={p} />
                            {c.variantSkus?.[id] && <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md" dir="rtl">{varsOf(p).filter(v => c.variantSkus[id].includes(v.sku)).map(vLabel).join(', ')}</span>}
                            {(() => { const pv = varsOf(p).find(v => v.promoId === c._id); return <>
                            <span className="text-[12px] text-slate-400 line-through">{money(pv ? pv.originalPrice : p.originalPrice)}</span>
                            <span className="text-[13.5px] font-black text-red-600 w-16 text-right">{money(pv ? pv.price : (p.priceMin ?? p.price))}</span></> })()}
                            <button onClick={() => removeOne(c, id)} title="Remove from campaign" className="text-slate-300 hover:text-rose-500"><X className="w-4 h-4" /></button>
                          </div>
                        ) })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <h2 className="font-black text-[15px] text-slate-800 mb-2 flex items-center gap-2"><BadgePercent className="w-4 h-4 text-emerald-600" />Special prices ({singles.length})</h2>
          {!singles.length ? <div className="p-8 text-center text-slate-400 bg-white rounded-2xl border border-slate-100">No special price — use « Special price (1 product) »</div> : (
            <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100">
              {singles.map(s => { const p = byId[s.productIds[0]]; if (!p) return null
                const pv = varsOf(p).find(v => v.promoId === s._id)
                const was = pv ? pv.originalPrice : p.originalPrice, now = pv ? pv.price : (p.priceMin ?? p.price)
                return (
                  <div key={s._id} className="flex items-center gap-3 p-3">
                    <Thumb p={p} /><PName p={p} />
                    {s.variantSkus?.[p._id] && <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md" dir="rtl">{varsOf(p).filter(v => s.variantSkus[p._id].includes(v.sku)).map(vLabel).join(', ')}</span>}
                    {s.endDate && <span className="text-[11.5px] text-slate-400 flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" />{new Date(s.endDate + 'Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>}
                    <span className="text-[12px] text-slate-400 line-through">{money(was)}</span>
                    <span className="text-[15px] font-black text-red-600">{money(now)}</span>
                    <span className="text-[11.5px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">-{Math.round((1 - now / was) * 100)}%</span>
                    <button onClick={() => end({ ...s, name: p.nameEn || p.name })} title="Remove special price" className="text-slate-300 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ) })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
