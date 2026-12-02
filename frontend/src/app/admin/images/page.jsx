'use client'
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Check, AlertTriangle, ImageIcon, Loader2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'

// Parse "10-0201_2.jpg" -> { sku:'10-0201', order:2 }. Coupe sur le dernier _<chiffres>.
function parseName(filename) {
  let base = (filename || '').split('/').pop()
  base = base.replace(/\.[^.]+$/, '').trim()
  const m = base.match(/^(.+)_(\d+)$/)
  if (m) return { sku: m[1].trim(), order: parseInt(m[2]) }
  return { sku: base, order: 0 }
}

export default function AdminImagesUpload() {
  const [files, setFiles] = useState([])        // { file, sku, order, preview }
  const [skuSet, setSkuSet] = useState(new Set())
  const [loadingSkus, setLoadingSkus] = useState(true)
  const [mode, setMode] = useState('replace')    // replace | append
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)

  // Charge tous les SKU existants (produit + variantes) pour valider avant upload
  const loadSkus = async () => {
    setLoadingSkus(true)
    try {
      const { default: api } = await import('@/services/api')
      const r = await api.get('/products/admin/list')
      const set = new Set()
      for (const p of (r.data.products || [])) {
        if (p.sku) set.add(String(p.sku).toLowerCase())
        for (const v of (p.variants || [])) if (v.sku) set.add(String(v.sku).toLowerCase())
      }
      setSkuSet(set)
    } catch { toast.error('Failed to load products') }
    finally { setLoadingSkus(false) }
  }
  useEffect(() => { loadSkus() }, [])

  const onDrop = useCallback((accepted) => {
    const mapped = accepted.map(file => { const { sku, order } = parseName(file.name); return { file, sku, order, preview: URL.createObjectURL(file) } })
    setFiles(prev => [...prev, ...mapped])
    setResult(null)
  }, [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'image/*': [] } })

  // Regroupe par SKU + marque matché / non-matché
  const groups = useMemo(() => {
    const g = {}
    for (const f of files) { (g[f.sku] ||= []).push(f) }
    return Object.entries(g).map(([sku, items]) => ({
      sku,
      items: items.sort((a, b) => a.order - b.order),
      matched: skuSet.has(sku.toLowerCase()),
    })).sort((a, b) => Number(a.matched) - Number(b.matched))
  }, [files, skuSet])

  const matchedCount = groups.filter(g => g.matched).length
  const unmatchedCount = groups.length - matchedCount

  const removeSku = (sku) => setFiles(prev => prev.filter(f => f.sku !== sku))
  const clearAll = () => { setFiles([]); setResult(null) }

  const upload = async () => {
    const toSend = files.filter(f => skuSet.has(f.sku.toLowerCase()))
    if (toSend.length === 0) { toast.error('No files match an existing product'); return }
    setUploading(true); setResult(null)
    try {
      const { default: api } = await import('@/services/api')
      const fd = new FormData()
      fd.append('mode', mode)
      toSend.forEach(f => fd.append('images', f.file, f.file.name))
      const r = await api.post('/products/bulk-images', fd)
      setResult(r.data)
      toast.success(`${r.data.updated} products updated · ${r.data.totalImages} images`)
      setFiles([])
    } catch (e) { console.error(e); toast.error('Upload failed') }
    finally { setUploading(false) }
  }

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2"><ImageIcon className="w-6 h-6 text-primary-600" />Upload images by SKU</h1>
          <p className="text-[13px] text-slate-500 mt-1">File name = SKU. For several images: 10-0201_1, 10-0201_2, 10-0201_3</p>
        </div>
        <button onClick={loadSkus} className="btn btn-ghost px-3 py-2 text-[13px] gap-1.5"><RefreshCw className={`w-4 h-4 ${loadingSkus ? 'animate-spin' : ''}`} />Refresh products</button>
      </div>

      {/* Mode */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-[13px] font-bold text-slate-500">Mode:</span>
        {[{ v:'replace', l:'Replace existing images' }, { v:'append', l:'Add to existing' }].map(o => (
          <button key={o.v} onClick={() => setMode(o.v)} className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${mode === o.v ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-500 hover:border-primary-300'}`}>{o.l}</button>
        ))}
      </div>

      {/* Dropzone */}
      <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${isDragActive ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-primary-400 hover:bg-primary-50/40'}`}>
        <input {...getInputProps()} />
        <Upload className="w-9 h-9 text-slate-300 mx-auto mb-2" />
        <p className="text-[14px] font-semibold text-slate-600">Drag images here or click to choose</p>
        <p className="text-[12px] text-slate-400 mt-1">Each file name must be the product's SKU</p>
      </div>

      {/* Récap + preview */}
      {files.length > 0 && (
        <>
          <div className="flex items-center justify-between mt-6 mb-3">
            <div className="flex items-center gap-3 text-[13px]">
              <span className="font-bold text-slate-700">{files.length} files · {groups.length} SKUs</span>
              <span className="text-emerald-600 font-bold flex items-center gap-1"><Check className="w-3.5 h-3.5" />{matchedCount} found</span>
              {unmatchedCount > 0 && <span className="text-amber-600 font-bold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />{unmatchedCount} not found</span>}
            </div>
            <button onClick={clearAll} className="text-[12px] font-bold text-red-500 hover:text-red-600">Clear all</button>
          </div>

          <div className="space-y-2 mb-6 max-h-[420px] overflow-y-auto pl-1">
            {groups.map(g => (
              <div key={g.sku} className={`rounded-xl border p-3 flex items-center gap-3 ${g.matched ? 'bg-white border-slate-100' : 'bg-amber-50 border-amber-200'}`}>
                <div className="flex -space-x-2 rtl:space-x-reverse flex-shrink-0">
                  {g.items.slice(0, 4).map((it, i) => <img key={i} src={it.preview} alt="" className="w-11 h-11 rounded-lg object-cover border-2 border-white bg-slate-50" />)}
                  {g.items.length > 4 && <div className="w-11 h-11 rounded-lg bg-slate-100 border-2 border-white flex items-center justify-center text-[11px] font-bold text-slate-400">+{g.items.length - 4}</div>}
                </div>
                <div className="flex-1 min-w-0">
                  <p dir="ltr" className="font-mono text-[13px] font-bold text-slate-800 text-left">{g.sku}</p>
                  <p className={`text-[11px] font-semibold ${g.matched ? 'text-emerald-600' : 'text-amber-600'}`}>{g.matched ? `${g.items.length} images · product found ✓` : 'SKU not found in the system'}</p>
                </div>
                <button onClick={() => removeSku(g.sku)} className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 flex items-center justify-center flex-shrink-0"><X className="w-4 h-4" /></button>
              </div>
            ))}
          </div>

          <button onClick={upload} disabled={uploading || matchedCount === 0} className="btn btn-primary w-full py-3 text-[15px] justify-center disabled:opacity-50">
            {uploading ? <><Loader2 className="w-4 h-4 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4" />Upload {matchedCount} products</>}
          </button>
        </>
      )}

      {/* Résultat */}
      {result && (
        <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-5">
          <p className="font-black text-slate-800 mb-2">✓ Upload complete</p>
          <p className="text-[13px] text-slate-600">{result.updated} products updated · {result.totalImages} images uploaded</p>
          {result.unmatched?.length > 0 && (
            <div className="mt-3 text-[12px] text-amber-700 bg-amber-50 rounded-lg p-3">
              <p className="font-bold mb-1">SKUs not found ({result.unmatched.length}):</p>
              <p dir="ltr" className="font-mono text-left break-words">{result.unmatched.join(', ')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
