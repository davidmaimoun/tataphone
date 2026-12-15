'use client'
import { useState, useEffect, useRef } from 'react'
import { Upload, Loader2, X, Plus, Eye, EyeOff } from 'lucide-react'
import metaService from '@/services/metaService'
import settingsService from '@/services/settingsService'
import toast from 'react-hot-toast'

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState([])        // [{ name, image }]
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null)      // name en cours d'upload
  const [newCat, setNewCat] = useState('')
  const fileRefs = useRef({})

  const load = async () => {
    try { setCats(await metaService.getCategoryImages()) }
    catch { toast.error('Failed to load') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const saveImage = async (name, image) => {
    try {
      await metaService.setCategoryImage(name, image)
      setCats(cs => cs.map(c => c.name === name ? { ...c, image } : c))
      toast.success('Saved ✓')
    } catch { toast.error('Failed to save') }
  }

  const onFile = async (name, e) => {
    const f = e.target.files?.[0]; if (!f) return
    setBusy(name)
    try {
      const url = await settingsService.uploadBannerImage(f)
      if (url) await saveImage(name, url)
      else toast.error('Upload failed')
    } catch { toast.error('Upload failed') }
    finally { setBusy(null); if (fileRefs.current[name]) fileRefs.current[name].value = '' }
  }

  const addCat = async () => {
    const name = newCat.trim(); if (!name) return
    try { await metaService.add('categories', name); setNewCat(''); setLoading(true); await load() }
    catch { toast.error('Error') }
  }

  if (loading) return <div className="p-8 text-center text-slate-400">Loading...</div>

  return (
    <div className="p-6 lg:p-8 max-w-4xl" dir="auto">
      <BrandLogos />
      <h1 className="text-2xl font-black text-slate-900 mb-1">Categories — images</h1>
      <p className="text-[13px] text-slate-500 mb-6">Upload an image for each category (shown in the category bar). A square image is recommended.</p>

      <div className="flex gap-2 mb-6">
        <input value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCat()} className="input flex-1" placeholder="Add a new category..." />
        <button onClick={addCat} className="btn btn-secondary gap-1.5"><Plus className="w-4 h-4" />Add</button>
      </div>

      {!cats.length && <p className="text-center text-slate-400 text-[13px] py-8 border border-dashed border-slate-200 rounded-2xl">No categories yet</p>}

      <div className="space-y-2.5">
        {cats.map(({ name, image }) => (
          <div key={name} className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl p-2.5">
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center">
              {image ? <img src={image} alt={name} className="w-full h-full object-cover" /> : <span className="text-slate-300 text-xs">None</span>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 truncate">{name}</p>
              <input value={image || ''} onChange={e => setCats(cs => cs.map(c => c.name === name ? { ...c, image: e.target.value } : c))}
                onBlur={e => saveImage(name, e.target.value.trim())}
                dir="ltr" className="input w-full text-[12px] h-8 mt-1" placeholder="or image URL" />
            </div>
            <button onClick={() => fileRefs.current[name]?.click()} disabled={busy === name} className="btn btn-secondary gap-1.5 flex-shrink-0 disabled:opacity-50">
              {busy === name ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}Upload
            </button>
            {image && <button onClick={() => saveImage(name, '')} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 flex-shrink-0"><X className="w-4 h-4" /></button>}
            <input ref={el => (fileRefs.current[name] = el)} type="file" accept="image/*" onChange={e => onFile(name, e)} className="hidden" />
          </div>
        ))}
      </div>
    </div>
  )
}


// ── Logos des marques : bande défilante de l'accueil ────────────────────────
function BrandLogos() {
  const [brands, setBrands] = useState([])
  const [busy, setBusy] = useState(null)
  const refs = useRef({})
  const load = async () => setBrands(await metaService.getBrandLogos())
  useEffect(() => { load() }, [])

  const save = async (name, data, msg = 'Saved ✓') => {
    try { await metaService.setBrandLogo(name, data); setBrands(bs => bs.map(b => b.name === name ? { ...b, ...data } : b)); toast.success(msg) }
    catch { toast.error('Failed to save') }
  }
  const onFile = async (name, e) => {
    const f = e.target.files?.[0]; if (!f) return
    setBusy(name)
    try { const url = await settingsService.uploadBannerImage(f); url ? await save(name, { logo: url }, 'Logo uploaded ✓') : toast.error('Upload failed') }
    catch { toast.error('Upload failed') }
    finally { setBusy(null); if (refs.current[name]) refs.current[name].value = '' }
  }

  return (
    <section className="mb-10">
      <h1 className="text-2xl font-black text-slate-900 mb-1">Brand logos</h1>
      <p className="text-[13px] text-slate-500 mb-4">
        The scrolling brand strip on the home page shows every brand that has products. Upload each brand’s logo
        (transparent PNG, wide format, about 300×100 px). Without a logo, the brand name is shown in letters.
      </p>
      {!brands.length && <p className="text-center text-slate-400 text-[13px] py-8 border border-dashed border-slate-200 rounded-2xl">No brands yet — import products first</p>}
      <div className="grid sm:grid-cols-2 gap-2.5">
        {brands.map(b => (
          <div key={b.name} className={`flex items-center gap-3 bg-white border rounded-2xl p-2.5 ${b.hidden ? 'border-slate-100 opacity-60' : 'border-slate-200'}`}>
            <div className="w-28 h-14 rounded-xl bg-slate-50 border border-slate-100 flex-shrink-0 flex items-center justify-center p-1.5">
              {b.logo ? <img src={b.logo} alt={b.name} className="max-w-full max-h-full object-contain" /> : <span className="text-[13px] font-black text-slate-300">{b.name}</span>}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 truncate">{b.name}</p>
              <p className="text-[11.5px] text-slate-400">{b.products} product{b.products === 1 ? '' : 's'}{b.hidden ? ' · hidden from the strip' : ''}</p>
            </div>
            <button onClick={() => refs.current[b.name]?.click()} disabled={busy === b.name} title="Upload logo"
              className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-primary-600 disabled:opacity-50">
              {busy === b.name ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            </button>
            {b.logo && <button onClick={() => save(b.name, { logo: '' }, 'Logo removed')} title="Remove logo" className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50"><X className="w-4 h-4" /></button>}
            <button onClick={() => save(b.name, { hidden: !b.hidden }, b.hidden ? 'Shown in the strip' : 'Hidden from the strip')} title={b.hidden ? 'Show in the strip' : 'Hide from the strip'}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50">
              {b.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <input ref={el => (refs.current[b.name] = el)} type="file" accept="image/png,image/webp,image/jpeg" onChange={e => onFile(b.name, e)} className="hidden" />
          </div>
        ))}
      </div>
    </section>
  )
}
