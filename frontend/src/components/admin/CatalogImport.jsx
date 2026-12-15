'use client'
// Import du catalogue Excel du client : upload → aperçu (produits, variantes, avertissements) → validation.
import { useState, useRef, useMemo } from 'react'
import { FileSpreadsheet, Upload, Loader2, AlertTriangle, XCircle, Info, CheckCircle2, ChevronDown, ChevronUp, RotateCcw, Sparkles, RefreshCw, Package } from 'lucide-react'
import api from '@/services/api'
import toast from 'react-hot-toast'

const LEVEL = {
  error:   { Icon: XCircle,       cls: 'text-rose-700 bg-rose-50 border-rose-200',    label: 'Error' },
  warning: { Icon: AlertTriangle, cls: 'text-amber-800 bg-amber-50 border-amber-200', label: 'Warning' },
  info:    { Icon: Info,          cls: 'text-sky-800 bg-sky-50 border-sky-200',       label: 'Info' },
}
const money = n => `₪${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`

function Stat({ label, value, tone = 'slate' }) {
  const tones = { slate: 'text-slate-900', green: 'text-emerald-600', blue: 'text-blue-600', red: 'text-rose-600', amber: 'text-amber-600' }
  return (
    <div className="bg-white rounded-xl border border-slate-200 px-4 py-3">
      <p className={`text-[22px] font-black leading-tight ${tones[tone]}`}>{value}</p>
      <p className="text-[12px] text-slate-500 font-semibold">{label}</p>
    </div>
  )
}

function ProductRow({ p }) {
  const [open, setOpen] = useState(false)
  const worst = p.warnings.some(w => w.level === 'error') ? 'error' : p.warnings.some(w => w.level === 'warning') ? 'warning' : null
  return (
    <div className={`border rounded-xl bg-white ${worst === 'error' ? 'border-rose-300' : worst === 'warning' ? 'border-amber-300' : 'border-slate-200'}`}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
        <span className={`px-2 py-0.5 rounded-md text-[11px] font-black uppercase ${p.action === 'create' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'}`}>
          {p.action === 'create' ? 'New' : 'Update'}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[14px] text-slate-900 truncate">{p.nameEn}</p>
          <p className="text-[12.5px] text-slate-500 truncate" dir="rtl" style={{ textAlign: 'left' }}>{p.name} · {p.brand} · {p.subCategory || p.category}</p>
        </div>
        {p.badges?.map(b => <span key={b} dir="rtl" className="hidden sm:inline px-2 py-0.5 rounded-md bg-blue-600 text-white text-[11px] font-bold">{b}</span>)}
        <span className="hidden md:block text-[12.5px] text-slate-500 w-28 text-right" dir="rtl">{p.colors.join(' · ') || '—'}</span>
        <span className="text-[13px] font-bold text-slate-900 w-24 text-right">{p.priceMin === p.priceMax ? money(p.priceMin) : `${money(p.priceMin)}–${money(p.priceMax)}`}</span>
        <span className="text-[12.5px] text-slate-500 w-16 text-right">{p.stock} pcs</span>
        <span className="w-16 flex justify-end gap-1">
          {p.warnings.filter(w => w.level !== 'info').length > 0 && (
            <span className={`px-1.5 py-0.5 rounded-md text-[11px] font-black ${worst === 'error' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
              {p.warnings.filter(w => w.level !== 'info').length}
            </span>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          {p.warnings.length > 0 && (
            <ul className="space-y-1.5">
              {p.warnings.map((w, i) => {
                const L = LEVEL[w.level]
                return <li key={i} className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-[12.5px] ${L.cls}`}><L.Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />{w.msg}</li>
              })}
            </ul>
          )}
          <table className="w-full text-[12.5px]">
            <thead><tr className="text-left text-slate-400 text-[11px] uppercase"><th className="py-1">SKU</th><th>Color</th><th className="text-right">Price</th><th className="text-right">Cost</th><th className="text-right">Margin</th><th className="text-right">Stock</th><th className="text-right">Excel row</th></tr></thead>
            <tbody>
              {p.variants.map(v => {
                const m = v.supplierPrice ? (v.price / v.supplierPrice - 1) * 100 : null
                return (
                  <tr key={v.sku} className="border-t border-slate-100">
                    <td className="py-1.5 font-mono">{v.sku}</td>
                    <td dir="rtl" className="text-left">{v.attributes?.['צבע'] || '—'}</td>
                    <td className="text-right font-bold">{money(v.price)}</td>
                    <td className="text-right text-slate-500">{v.supplierPrice ? money(v.supplierPrice) : '—'}</td>
                    <td className={`text-right font-semibold ${m === null ? 'text-slate-400' : m < 0 ? 'text-rose-600' : m < 10 ? 'text-amber-600' : 'text-emerald-600'}`}>{m === null ? '—' : `${m.toFixed(1)}%`}</td>
                    <td className={`text-right ${v.stock ? '' : 'text-rose-500 font-bold'}`}>{v.stock}</td>
                    <td className="text-right text-slate-400">{v.row}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {p.description && <p className="text-[12.5px] text-slate-600 bg-slate-50 rounded-lg p-3" dir="rtl">{p.description}</p>}
        </div>
      )}
    </div>
  )
}

export default function CatalogImport() {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [data, setData] = useState(null)
  const [filter, setFilter] = useState('all')
  const [ack, setAck] = useState(false)
  const [done, setDone] = useState(null)
  const [markNew, setMarkNew] = useState(false)

  const send = async (step, f = file) => {
    const fd = new FormData(); fd.append('file', f); fd.append('markNew', markNew ? 'true' : 'false')
    return (await api.post(`/products/import-catalog/${step}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data
  }

  const pick = async (f) => {
    if (!f) return
    setFile(f); setData(null); setDone(null); setAck(false); setFilter('all'); setBusy(true)
    try { setData(await send('preview', f)) }
    catch (e) { toast.error(e?.response?.data?.error || 'Could not read this file'); setFile(null) }
    finally { setBusy(false) }
  }

  const commit = async () => {
    setBusy(true)
    try {
      const r = await send('commit')
      setDone(r); toast.success(`Done — ${r.created} created, ${r.updated} updated`)
    } catch (e) { toast.error(e?.response?.data?.error || 'Import failed') }
    finally { setBusy(false) }
  }

  const reset = () => { setFile(null); setData(null); setDone(null); setAck(false); if (inputRef.current) inputRef.current.value = '' }

  const s = data?.summary
  const needsAck = s && (s.errors > 0 || s.warnings > 0 || s.skippedRows > 0)
  const shown = useMemo(() => {
    const ps = data?.products || []
    if (filter === 'issues') return ps.filter(p => p.warnings.some(w => w.level !== 'info'))
    if (filter === 'create') return ps.filter(p => p.action === 'create')
    if (filter === 'update') return ps.filter(p => p.action === 'update')
    return ps
  }, [data, filter])

  return (
    <section className="bg-gradient-to-b from-white to-slate-50 rounded-2xl border border-slate-200 p-5 lg:p-6 mb-6">
      <div className="flex items-start gap-3 mb-4">
        <span className="w-11 h-11 rounded-xl bg-emerald-50 flex items-center justify-center flex-shrink-0"><FileSpreadsheet className="w-6 h-6 text-emerald-600" /></span>
        <div>
          <h2 className="font-black text-[18px] text-slate-900">Import the product catalog (Excel)</h2>
          <p className="text-[13px] text-slate-500 leading-5">
            Upload the Excel as is. Rows with the same <b>English name</b> become one product, each <b>Color</b> becomes a variant.
            You&apos;ll see a full preview before anything is saved. Existing products (same SKU) are updated — their photos and promos are kept.
          </p>
        </div>
      </div>

      {!data && (
        <label onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files?.[0]) }}
          className="flex flex-col items-center justify-center gap-2 h-40 rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors cursor-pointer">
          {busy ? <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" /> : <Upload className="w-7 h-7 text-slate-400" />}
          <span className="font-bold text-[14px] text-slate-700">{busy ? 'Reading the file…' : 'Click or drop the .xlsx file here'}</span>
          <span className="text-[12px] text-slate-400">Columns: SKU · Hebrew name · English name · Brand · Color · Category · Subcategory · Badges · Prices · Stock · Descriptions · Specifications</span>
          <input ref={inputRef} type="file" accept=".xlsx" className="hidden" onChange={e => pick(e.target.files?.[0])} />
        </label>
      )}

      {data && !done && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[12.5px] text-slate-500">
            <span><b className="text-slate-700">{file?.name}</b> · sheet “{data.file.sheet}” · headers on row {data.file.headerRow}</span>
            <button onClick={reset} className="flex items-center gap-1 font-bold text-slate-600 hover:text-slate-900"><RotateCcw className="w-3.5 h-3.5" />Choose another file</button>
          </div>

          {data.file.missingColumns?.length > 0 && (
            <div className="mb-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-semibold">
              Missing required columns: {data.file.missingColumns.join(', ')} — fix the Excel and upload it again.
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-4">
            <Stat label="Excel rows" value={s.rows} />
            <Stat label="Products" value={s.products} />
            <Stat label="Variants (colors)" value={s.variants} />
            <Stat label="New" value={s.create} tone="green" />
            <Stat label="Updated" value={s.update} tone="blue" />
            <Stat label="Errors / skipped" value={s.errors + s.skippedRows} tone={s.errors + s.skippedRows ? 'red' : 'slate'} />
            <Stat label="Warnings" value={s.warnings} tone={s.warnings ? 'amber' : 'slate'} />
          </div>

          {data.rowErrors.length > 0 && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3">
              <p className="font-bold text-[13px] text-rose-700 mb-1.5 flex items-center gap-1.5"><XCircle className="w-4 h-4" />{data.rowErrors.length} row(s) will NOT be imported</p>
              <ul className="text-[12.5px] text-rose-700 space-y-0.5">
                {data.rowErrors.map((e, i) => <li key={i}>Row {e.row}{e.sku ? ` (SKU ${e.sku})` : ''} — {e.msg}</li>)}
              </ul>
            </div>
          )}

          {!needsAck && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />No problem found in this file.
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 mb-3">
            {[['all', `All (${s.products})`], ['issues', `With problems (${data.products.filter(p => p.warnings.some(w => w.level !== 'info')).length})`], ['create', `New (${s.create})`], ['update', `Updated (${s.update})`]].map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)} className={`px-3 py-1.5 rounded-lg text-[12.5px] font-bold ${filter === k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{l}</button>
            ))}
          </div>
          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1 mb-4">
            {shown.length ? shown.map(p => <ProductRow key={p.key} p={p} />) : <p className="text-center text-[13px] text-slate-400 py-6">Nothing here</p>}
          </div>

          <div className="sticky bottom-0 bg-white/95 backdrop-blur rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-3">
            {needsAck && (
              <label className="flex items-center gap-2 text-[13px] font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={ack} onChange={e => setAck(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                I checked the errors and warnings above
              </label>
            )}
            {s.create > 0 && (
              <label className="flex items-center gap-2 text-[13px] font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={markNew} onChange={e => setMarkNew(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                Show the green « חדש » badge on the {s.create} new products (30 days)
              </label>
            )}
            <div className="flex-1" />
            <button onClick={reset} className="px-4 h-10 rounded-xl border border-slate-200 text-[13px] font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
            <button onClick={commit} disabled={busy || (needsAck && !ack) || !s.products || data.file.missingColumns?.length > 0}
              className="px-5 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-[13.5px] font-black flex items-center gap-2">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Import {s.products} products ({s.create} new, {s.update} updated)
            </button>
          </div>
        </>
      )}

      {done && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
          <p className="font-black text-[17px] text-emerald-800">Import finished</p>
          <p className="text-[13.5px] text-emerald-700 mt-1 flex items-center justify-center gap-4">
            <span className="flex items-center gap-1"><Sparkles className="w-4 h-4" />{done.created} created</span>
            <span className="flex items-center gap-1"><RefreshCw className="w-4 h-4" />{done.updated} updated</span>
            {done.skippedRows > 0 && <span>{done.skippedRows} rows skipped</span>}
          </p>
          <div className="flex justify-center gap-2 mt-4">
            <a href="/admin/products" className="px-4 h-10 rounded-xl bg-white border border-emerald-200 text-[13px] font-bold text-emerald-700 flex items-center gap-1.5"><Package className="w-4 h-4" />See products</a>
            <a href="/admin/images" className="px-4 h-10 rounded-xl bg-emerald-600 text-white text-[13px] font-bold flex items-center gap-1.5"><Upload className="w-4 h-4" />Next: upload photos</a>
            <button onClick={reset} className="px-4 h-10 rounded-xl text-[13px] font-bold text-emerald-700">Import another file</button>
          </div>
        </div>
      )}
    </section>
  )
}
