'use client'
import { useState, useEffect } from 'react'
import { Upload, FileJson, FileSpreadsheet, Check, Download, Database, Info, ChevronDown, ChevronUp, Plug, RefreshCw, Search, Loader2 } from 'lucide-react'
import { productAdmin } from '@/services/productService'
import api from '@/services/api'
import toast from 'react-hot-toast'
import CatalogImport from '@/components/admin/CatalogImport'

// Extensions et types acceptés par format
const FORMAT_EXT = { json: '.json', xlsx: '.xlsx / .xls', csv: '.csv', tsv: '.tsv' }
const FORMAT_ACCEPT = {
  json: '.json,application/json',
  xlsx: '.xlsx,.xls',
  csv:  '.csv,text/csv',
  tsv:  '.tsv,text/tab-separated-values',
}

// Parse un texte CSV/TSV en tableau d'objets (1re ligne = en-têtes).
// Gère les champs entre guillemets et les "" échappés.
function parseDelimited(text, delimiter) {
  const rows = []
  let field = '', row = [], inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"' && text[i+1] === '"') { field += '"'; i++ }
      else if (c === '"') inQuotes = false
      else field += c
    } else {
      if (c === '"') inQuotes = true
      else if (c === delimiter) { row.push(field); field = '' }
      else if (c === '\n') { row.push(field); rows.push(row); field = ''; row = [] }
      else if (c === '\r') { /* ignore */ }
      else field += c
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  if (rows.length < 2) return []
  const headers = rows[0].map(h => h.trim())
  return rows.slice(1).filter(r => r.some(c => c.trim())).map(r => {
    const obj = {}
    headers.forEach((h, i) => { obj[h] = (r[i] ?? '').trim() })
    // Reconvertir les champs structurés exportés par la sélection batch
    if (obj.tags != null && typeof obj.tags === 'string') obj.tags = obj.tags ? obj.tags.split('|') : []
    if (obj.specs != null && typeof obj.specs === 'string') { try { obj.specs = JSON.parse(obj.specs) } catch { obj.specs = {} } }
    return obj
  })
}

export default function AdminImport() {
  const [tab, setTab] = useState('files')        // 'api' | 'files' — défaut 'files' (l'API Priority n'est pas encore branchée)
  const [schema, setSchema] = useState(null)
  const [jsonText, setJsonText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [overwriteSku, setOverwriteSku] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [importFormat, setImportFormat] = useState('json')  // 'json' | 'xlsx' | 'csv' | 'tsv'
  const [fileName, setFileName] = useState('')
  const [advancedOpen, setAdvancedOpen] = useState(false)

  // ── État du tab API (Priority) ──
  const [priorityStatus, setPriorityStatus] = useState(null)
  const [priorityBusy, setPriorityBusy] = useState(false)
  const [preview, setPreview] = useState([])
  const [previewBusy, setPreviewBusy] = useState(false)

  useEffect(() => { productAdmin.getImportSchema().then(setSchema).catch(() => {}) }, [])

  const buildExample = () => {
    if (!schema) return '[]'
    const obj = {}
    ;(schema?.fields || []).forEach(f => { if (f.example !== undefined) obj[f.key] = f.example })
    return JSON.stringify([obj], null, 2)
  }
  const downloadExample = () => {
    const blob = new Blob([buildExample()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'tataphone-import-example.json'; a.click()
    URL.revokeObjectURL(url)
  }

  const importJson = async () => {
    let products
    try { products = JSON.parse(jsonText) } catch { return toast.error('Invalid JSON') }
    if (!Array.isArray(products)) return toast.error('Expected an array of products')
    setBusy(true)
    try { const r = await productAdmin.importJson(products, overwriteSku); setResult(r); toast.success(`Imported ${r.imported ?? products.length} products! 🎉`) }
    catch (e) { toast.error(e?.response?.data?.error || 'Import failed') } finally { setBusy(false) }
  }

  // Route le fichier uploadé selon le format sélectionné.
  const handleFile = async (file) => {
    if (!file) return
    setFileName('')
    setResult(null)

    // JSON → on charge dans la textarea pour relecture avant import
    if (importFormat === 'json') {
      try {
        const text = await file.text()
        const parsed = JSON.parse(text)
        if (!Array.isArray(parsed)) return toast.error('The file must contain an array of products')
        setJsonText(JSON.stringify(parsed, null, 2))
        setFileName(file.name)
        toast.success(`Loaded ${parsed.length} products — review and click Import`)
      } catch { toast.error('Invalid JSON file') }
      return
    }

    // Excel (.xlsx) → endpoint backend natif (openpyxl)
    if (importFormat === 'xlsx') {
      setFileName(file.name)
      setBusy(true)
      try {
        const fd = new FormData(); fd.append('file', file)
        const r = await productAdmin.importExcel(fd)
        setResult(r)
        toast.success(`File imported! ${r.imported ? `(${r.imported} products)` : ''} 🎉`)
      } catch (e) { toast.error(e?.response?.data?.error || 'Import failed') } finally { setBusy(false) }
      return
    }

    // CSV / TSV → on parse côté client puis on envoie via le endpoint JSON
    // (qui gère overwriteSku / mise à jour par SKU, contrairement au endpoint Excel).
    try {
      const text = await file.text()
      const delimiter = importFormat === 'tsv' ? '\t' : ','
      const products = parseDelimited(text, delimiter)
      if (products.length === 0) return toast.error('The file is empty or invalid')
      setFileName(file.name)
      setBusy(true)
      const r = await productAdmin.importJson(products, overwriteSku)
      setResult(r)
      toast.success(`Imported ${r.imported ?? products.length} products! 🎉`)
    } catch (e) { toast.error(e?.response?.data?.error || 'Failed to read the file') } finally { setBusy(false) }
  }

  // ── Priority API (placeholder — branché plus tard sur le backend) ──
  const testPriority = async () => {
    setPriorityBusy(true); setPriorityStatus(null)
    try {
      const { data } = await api.get('/integrations/priority/status')
      setPriorityStatus(data?.connected ? 'ok' : 'error')
      toast[data?.connected ? 'success' : 'error'](data?.connected ? 'Connected to Priority ✅' : 'Not connected')
    } catch {
      setPriorityStatus('error')
      toast.error('The Priority connection is not configured on the server yet')
    } finally { setPriorityBusy(false) }
  }
  const loadPreview = async () => {
    setPreviewBusy(true)
    try {
      const { data } = await api.get('/integrations/priority/products?preview=true')
      setPreview(data?.products || [])
      if (!data?.products?.length) toast('No products received', { icon: 'ℹ️' })
    } catch {
      toast.error('Could not load products from Priority (server not connected yet)')
    } finally { setPreviewBusy(false) }
  }

  const required = schema?.fields?.filter(f => f.required) || []
  const optional = schema?.fields?.filter(f => !f.required) || []

  return (
    <div className="p-6 lg:p-8 max-w-6xl">
      <h1 className="text-2xl font-black text-slate-900 mb-1">Import products</h1>
      {schema && <p className="text-[13px] text-slate-400 mb-5">Currently in the database: <strong className="text-slate-600">{schema.totalProducts}</strong> products</p>}

      {/* Import principal : l'Excel du catalogue, avec aperçu et avertissements */}
      <CatalogImport />

      <button type="button" onClick={() => setAdvancedOpen(o => !o)}
        className="flex items-center gap-1.5 text-[13px] font-bold text-slate-500 hover:text-slate-800 mb-4">
        {advancedOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}Other import formats (JSON / CSV / TSV — advanced)
      </button>
      {advancedOpen && <>
        <div className="grid grid-cols-1 gap-6">
          {/* Choix du format d'import */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="font-bold text-slate-800 mb-3">Choose an import format</h2>
            <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'json', label: 'JSON', icon: '📋' },
                  { id: 'xlsx', label: 'Excel', icon: '📊' },
                  { id: 'csv',  label: 'CSV',  icon: '📄' },
                  { id: 'tsv',  label: 'TSV',  icon: '📄' },
                ].map(f => (
                  <button key={f.id} type="button" onClick={() => setImportFormat(f.id)}
                    className={`py-3 rounded-xl text-[13px] font-bold border-2 transition-all ${importFormat === f.id ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-400 hover:border-primary-200'}`}>
                    <span className="block text-lg mb-0.5">{f.icon}</span>{f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Comportement si SKU déjà existant */}
            <div className="bg-white rounded-2xl border border-slate-100 p-4">
              <p className="text-[13px] font-bold text-slate-700 mb-1">If the SKU already exists in the database:</p>
              <p className="text-[11px] text-slate-400 mb-2">Matching is done by SKU — so every product needs a unique SKU.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setOverwriteSku(false)} className={`flex-1 py-2.5 rounded-xl text-[13px] font-bold border-2 transition-all ${!overwriteSku ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-400'}`}>➕ Create new (skip if exists)</button>
                <button type="button" onClick={() => setOverwriteSku(true)} className={`flex-1 py-2.5 rounded-xl text-[13px] font-bold border-2 transition-all ${overwriteSku ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-400'}`}>🔄 Update existing product</button>
              </div>
            </div>

            {/* Zone d'import selon le format choisi */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <div className="flex items-center gap-2 mb-3">
                {importFormat === 'json' ? <FileJson className="w-5 h-5 text-primary-600" /> : <FileSpreadsheet className="w-5 h-5 text-emerald-600" />}
                <h2 className="font-bold text-slate-800">Import from a {importFormat.toUpperCase()} file</h2>
              </div>

              {/* Upload fichier (tous formats) */}
              <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-primary-300 transition-colors mb-3">
                <Upload className="w-7 h-7 text-slate-300" />
                <span className="text-[13px] text-slate-500">Click to upload a {FORMAT_EXT[importFormat]} file</span>
                {fileName && <span className="text-[12px] font-bold text-primary-600 flex items-center gap-1"><Check className="w-3.5 h-3.5" />{fileName}</span>}
                <input type="file" accept={FORMAT_ACCEPT[importFormat]} className="hidden" onChange={e => handleFile(e.target.files[0])} disabled={busy} />
              </label>

              {/* Copy-paste : uniquement pour JSON */}
              {importFormat === 'json' && (
                <>
                  <p className="text-[11px] text-slate-400 mb-2">Or paste the JSON directly:</p>
                  <textarea value={jsonText} onChange={e => { setJsonText(e.target.value); setFileName('') }} rows={8} dir="ltr" placeholder={schema ? buildExample() : '[{"name":"...","price":100}]'} className="input font-mono text-[12px] resize-none w-full mb-3" />
                  <button onClick={importJson} disabled={busy || !jsonText.trim()} className="btn btn-primary px-6 py-2.5">{busy ? 'Importing...' : 'Import JSON'}</button>
                </>
              )}

              {importFormat !== 'json' && (
                <p className="text-[11px] text-slate-400">First row = column names (matching the fields above)</p>
              )}
            </div>

            {result && (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
                <div className="flex items-center gap-2 text-green-700 mb-1"><Check className="w-5 h-5" /><span className="text-[14px] font-bold">Import complete — {result.imported} added{result.updated ? `, ${result.updated} updated` : ''}</span></div>
                {result.errors?.length > 0 && <p className="text-[12px] text-amber-600">{result.errors.length} errors (rows skipped)</p>}
              </div>
            )}
          </div>
        </>}
    </div>
  )
}