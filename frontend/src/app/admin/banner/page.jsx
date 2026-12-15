'use client'
import { useState, useEffect, useRef } from 'react'
import { Plus, X, ChevronUp, ChevronDown, Trash2, Upload, Loader2, Check, Image as ImageIcon } from 'lucide-react'
import settingsService from '@/services/settingsService'
import PromoSmallTile, { TILE_THEMES, TILE_ICONS, resolveTile, DEFAULT_SMALL_TILES } from '@/components/ui/PromoSmallTile'
import toast from 'react-hot-toast'

const MAX = 8

// Tuiles du bloc promo « bento » de la home (image optionnelle → sinon design automatique)
const TILES = [
  { key: 'main',     label: 'Main tile — promotions',  hint: 'Large · recommended 1600×820px', ratio: 'aspect-[2/1]',  link: '/products?sale=true' },
  { key: 'kosher',   label: 'Small tile 1 (top)',      hint: 'Small · image 1100×400px', ratio: 'aspect-[11/4]', link: '/products', small: true },
  { key: 'shipping', label: 'Small tile 2 (bottom)',   hint: 'Small · image 1100×400px', ratio: 'aspect-[11/4]', link: '/products', small: true },
]
const EMPTY_TILES = { main: { image: '', link: '' }, kosher: { image: '', link: '' }, shipping: { image: '', link: '' } }

export default function AdminBannerPage() {
  const [slides, setSlides] = useState([])   // [{ image, link }]
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)
  const [tiles, setTiles] = useState(EMPTY_TILES)
  const [tileUploading, setTileUploading] = useState('')
  const tileFileRef = useRef(null)
  const tileKeyRef = useRef('')

  useEffect(() => {
    ;(async () => {
      try {
        const settings = await settingsService.get()
        const s = (settings?.heroSlides || [])
          .filter(x => x.image)
          .map(x => ({ image: x.image, link: x.ctaTo || x.link || '' }))
        setSlides(s)
        const pt = settings?.promoTiles || {}
        // petites tuiles : on part des valeurs actuelles affichées (défauts compris) → l'admin modifie ce qu'il voit
        setTiles({ ...EMPTY_TILES, ...Object.fromEntries(Object.entries(pt).map(([k, v]) => [k, k === 'main' ? { image: v?.image || '', link: v?.link || '' } : { ...resolveTile(k, v || {}), image: v?.image || '' }])),
          ...Object.fromEntries(['kosher', 'shipping'].filter(k => !pt[k]).map(k => [k, resolveTile(k, {})])) })
      } catch { toast.error('Failed to load') }
      finally { setLoading(false) }
    })()
  }, [])

  const patch = (i, d) => setSlides(s => s.map((x, idx) => idx === i ? { ...x, ...d } : x))
  const remove = (i) => setSlides(s => s.filter((_, idx) => idx !== i))
  const move = (i, dir) => setSlides(s => {
    const j = i + dir; if (j < 0 || j >= s.length) return s
    const n = [...s];[n[i], n[j]] = [n[j], n[i]]; return n
  })
  const addUrl = () => { if (slides.length >= MAX) return toast.error(`Maximum ${MAX} images`); setSlides(s => [...s, { image: '', link: '' }]) }

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploading(true)
    try {
      const added = []
      for (const f of files) {
        if (slides.length + added.length >= MAX) break
        const url = await settingsService.uploadBannerImage(f)
        if (url) added.push({ image: url, link: '' })
      }
      if (added.length) setSlides(s => [...s, ...added])
      else toast.error('Upload failed')
    } catch { toast.error('Upload failed') }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const patchTile = (key, d) => setTiles(t => ({ ...t, [key]: { ...t[key], ...d } }))
  const pickTileFile = (key) => { tileKeyRef.current = key; tileFileRef.current?.click() }
  const onTileFile = async (e) => {
    const f = e.target.files?.[0]; const key = tileKeyRef.current
    if (!f || !key) return
    setTileUploading(key)
    try {
      const url = await settingsService.uploadBannerImage(f)
      if (url) patchTile(key, { image: url }); else toast.error('Upload failed')
    } catch { toast.error('Upload failed') }
    finally { setTileUploading(''); if (tileFileRef.current) tileFileRef.current.value = '' }
  }

  const save = async () => {
    setSaving(true)
    try {
      const heroSlides = slides.filter(x => x.image).map(x => ({ type: 'image', image: x.image, ctaTo: x.link || '' }))
      await settingsService.update({ heroSlides, promoTiles: tiles })
      toast.success('Banners saved ✓')
    } catch { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="p-8 text-center text-slate-400">Loading...</div>

  return (
    <div className="p-6 lg:p-8 max-w-3xl" dir="auto">
      <div className="flex items-center justify-between mb-2 gap-4 flex-wrap">
        <h1 className="text-2xl font-black text-slate-900">Main banner</h1>
        <button onClick={save} disabled={saving} className="btn btn-primary gap-1.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}Save
        </button>
      </div>
      <p className="text-[13px] text-slate-500 mb-6">Upload the banner images. Each image = one slide (with arrows and dots). {slides.length}/{MAX} · recommended wide format (1600×600px, 8:3 ratio).</p>

      <div className="space-y-3 mb-5">
        {slides.map((sl, i) => (
          <div key={i} className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl p-2.5">
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} disabled={i === 0} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronUp className="w-4 h-4" /></button>
              <button onClick={() => move(i, 1)} disabled={i === slides.length - 1} className="text-slate-300 hover:text-slate-600 disabled:opacity-30"><ChevronDown className="w-4 h-4" /></button>
            </div>
            <div className="w-28 h-16 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center">
              {sl.image ? <img src={sl.image} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-slate-300" />}
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <input value={sl.image} onChange={e => patch(i, { image: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="Image URL" />
              <input value={sl.link} onChange={e => patch(i, { link: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="Link on click (optional) — /products?category=..." />
            </div>
            <span className="text-[11px] font-black text-primary-500 bg-primary-50 rounded px-1.5 py-0.5">#{i + 1}</span>
            <button onClick={() => remove(i)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {!slides.length && <p className="text-center text-slate-400 text-[13px] py-6 border border-dashed border-slate-200 rounded-2xl">No images — the default banners will be shown (phones, promotions, players, tablets)</p>}
      </div>

      <div className="flex gap-2">
        <button onClick={() => fileRef.current?.click()} disabled={uploading || slides.length >= MAX} className="btn btn-secondary gap-1.5 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{uploading ? 'Uploading...' : 'Upload images'}
        </button>
        <button onClick={addUrl} disabled={slides.length >= MAX} className="btn btn-secondary gap-1.5 disabled:opacity-50"><Plus className="w-4 h-4" />Add by URL</button>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} className="hidden" />
      </div>

      {/* ── Promo tiles (bloc bento de la home) ── */}
      <div className="mt-10 pt-8 border-t border-slate-200">
        <h2 className="text-xl font-black text-slate-900 mb-1">Promo tiles</h2>
        <p className="text-[13px] text-slate-500 mb-5">The three tiles of the home page promo block. Main tile: no image → automatic design with your real promotions. Small tiles: write your own text, pick a color and an icon — or upload an image. Each small tile can be hidden.</p>
        <div className="space-y-4">
          {TILES.map(({ key, label, hint, ratio, link, small }) => {
            const t = tiles[key] || { image: '', link: '' }
            if (small) return (
              <SmallTileEditor key={key} label={label} hint={hint} t={t} uploading={tileUploading === key}
                onChange={patch => patchTile(key, patch)} onUpload={() => pickTileFile(key)}
                onReset={() => patchTile(key, { ...DEFAULT_SMALL_TILES[key], image: '', hidden: false })} />
            )
            return (
              <div key={key} className="bg-white border border-slate-200 rounded-2xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-bold text-[14px] text-slate-800">{label}</p>
                  <span className="text-[11px] text-slate-400">{hint}</span>
                </div>
                <div className="flex gap-3 items-start">
                  <div className={`w-44 ${ratio} rounded-xl overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center border border-dashed border-slate-200`}>
                    {t.image
                      ? <img src={t.image} alt="" className="w-full h-full object-cover" />
                      : <span className="text-[11px] text-slate-400 text-center px-2">Automatic design</span>}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input value={t.image} onChange={e => patchTile(key, { image: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="Image URL" />
                    <input value={t.link} onChange={e => patchTile(key, { link: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder={`Link (default: ${link})`} />
                    <div className="flex gap-2 pt-0.5">
                      <button onClick={() => pickTileFile(key)} disabled={!!tileUploading} className="btn btn-secondary h-8 px-3 text-[12px] gap-1.5 disabled:opacity-50">
                        {tileUploading === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{tileUploading === key ? 'Uploading...' : 'Upload image'}
                      </button>
                      {t.image && (
                        <button onClick={() => patchTile(key, { image: '' })} className="h-8 px-3 text-[12px] rounded-xl text-red-500 hover:bg-red-50 flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" />Back to automatic design</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <input ref={tileFileRef} type="file" accept="image/*" onChange={onTileFile} className="hidden" />
      </div>

      <div className="mt-6">
        <button onClick={save} disabled={saving} className="btn btn-primary w-full gap-2 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{saving ? 'Saving...' : 'Save all'}
        </button>
      </div>
    </div>
  )
}


// ── Éditeur d'une petite tuile (texte libre + couleur + icône, ou image ; masquable) ──
function SmallTileEditor({ label, hint, t, uploading, onChange, onUpload, onReset }) {
  const tile = resolveTile('kosher', t)
  const set = k => e => onChange({ [k]: e.target.value })
  return (
    <div className={`bg-white border rounded-2xl p-3 ${t.hidden ? 'border-slate-100' : 'border-slate-200'}`}>
      <div className="flex items-center justify-between mb-3">
        <p className="font-bold text-[14px] text-slate-800">{label} <span className="text-[11px] font-normal text-slate-400 ml-1">{hint}</span></p>
        <label className="flex items-center gap-2 text-[12.5px] font-semibold text-slate-600 cursor-pointer">
          <input type="checkbox" checked={!t.hidden} onChange={e => onChange({ hidden: !e.target.checked })} className="accent-primary-600" />Show on the home page
        </label>
      </div>
      {t.hidden ? <p className="text-[12.5px] text-slate-400 px-1 pb-1">Hidden — the other tiles take the space.</p> : (
        <div className="grid lg:grid-cols-[1fr_440px] gap-4">
          <div className="space-y-2">
            {t.image ? (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 text-[12.5px] text-slate-600">
                <ImageIcon className="w-4 h-4" />Image mode — the text below is not shown
                <button onClick={() => onChange({ image: '' })} className="ml-auto text-red-500 font-bold flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" />Remove image</button>
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[11.5px] font-bold text-slate-500">Badge</label><input dir="rtl" value={t.badge || ''} onChange={set('badge')} className="input text-[13px] h-9" placeholder="משלוח חינם" /></div>
              <div><label className="text-[11.5px] font-bold text-slate-500">Link text</label><input dir="rtl" value={t.cta || ''} onChange={set('cta')} className="input text-[13px] h-9" placeholder="להתחיל לקנות" /></div>
            </div>
            <div><label className="text-[11.5px] font-bold text-slate-500">Title <span className="font-normal">(Enter = new line, 2 lines max recommended)</span></label>
              <textarea dir="rtl" rows={2} value={t.title || ''} onChange={set('title')} className="input text-[14px] font-bold" style={{ height: 'auto' }} placeholder={'מעל ₪500\nעד הבית'} /></div>
            <div><label className="text-[11.5px] font-bold text-slate-500">Link</label><input dir="ltr" value={t.link || ''} onChange={set('link')} className="input text-[12.5px] h-9" placeholder="/products?sale=true" /></div>
            <div>
              <label className="text-[11.5px] font-bold text-slate-500 block mb-1">Color</label>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(TILE_THEMES).map(([k, th]) => (
                  <button key={k} type="button" title={th.label} onClick={() => onChange({ theme: k })}
                    className={`w-8 h-8 rounded-full border-2 ${tile.theme === k ? 'border-slate-900 scale-110' : 'border-white shadow'} transition-transform`} style={{ background: th.bg }} />
                ))}
              </div>
            </div>
            <div>
              <label className="text-[11.5px] font-bold text-slate-500 block mb-1">Icon</label>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(TILE_ICONS).map(([k, Ic]) => (
                  <button key={k} type="button" title={k} onClick={() => onChange({ icon: k })}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center border ${tile.icon === k ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}><Ic className="w-4 h-4" /></button>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={onUpload} disabled={uploading} className="btn btn-secondary h-8 px-3 text-[12px] gap-1.5 disabled:opacity-50">
                {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{uploading ? 'Uploading...' : 'Use an image instead'}
              </button>
              <button onClick={onReset} className="h-8 px-3 text-[12px] rounded-xl text-slate-500 hover:bg-slate-50">Reset to original</button>
            </div>
          </div>
          <div>
            <p className="text-[11.5px] font-bold text-slate-500 mb-1">Preview</p>
            <div dir="rtl"><PromoSmallTile tile={tile} preview className="min-h-[150px]" /></div>
          </div>
        </div>
      )}
    </div>
  )
}
