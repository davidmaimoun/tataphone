'use client'
import { useState, useEffect, useRef } from 'react'
import { Plus, X, ChevronUp, ChevronDown, Trash2, Upload, Loader2, Check, Image as ImageIcon } from 'lucide-react'
import settingsService from '@/services/settingsService'
import toast from 'react-hot-toast'

const MAX = 8

// Tuiles du bloc promo « bento » de la home (image optionnelle → sinon design automatique)
const TILES = [
  { key: 'main',     label: 'תמונה ראשית — מבצעים',  hint: 'גדולה · מומלץ 1600×820px', ratio: 'aspect-[2/1]',  link: '/products?sale=true' },
  { key: 'kosher',   label: 'אריח כשרות',             hint: 'קטנה · מומלץ 1100×400px', ratio: 'aspect-[11/4]', link: '/products?isKosher=true' },
  { key: 'shipping', label: 'אריח משלוח חינם',        hint: 'קטנה · מומלץ 1100×400px', ratio: 'aspect-[11/4]', link: '/products' },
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
        setTiles({ ...EMPTY_TILES, ...Object.fromEntries(Object.entries(pt).map(([k, v]) => [k, { image: v?.image || '', link: v?.link || '' }])) })
      } catch { toast.error('שגיאה בטעינה') }
      finally { setLoading(false) }
    })()
  }, [])

  const patch = (i, d) => setSlides(s => s.map((x, idx) => idx === i ? { ...x, ...d } : x))
  const remove = (i) => setSlides(s => s.filter((_, idx) => idx !== i))
  const move = (i, dir) => setSlides(s => {
    const j = i + dir; if (j < 0 || j >= s.length) return s
    const n = [...s];[n[i], n[j]] = [n[j], n[i]]; return n
  })
  const addUrl = () => { if (slides.length >= MAX) return toast.error(`מקסימום ${MAX} תמונות`); setSlides(s => [...s, { image: '', link: '' }]) }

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
      else toast.error('העלאה נכשלה')
    } catch { toast.error('העלאה נכשלה') }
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
      if (url) patchTile(key, { image: url }); else toast.error('העלאה נכשלה')
    } catch { toast.error('העלאה נכשלה') }
    finally { setTileUploading(''); if (tileFileRef.current) tileFileRef.current.value = '' }
  }

  const save = async () => {
    setSaving(true)
    try {
      const heroSlides = slides.filter(x => x.image).map(x => ({ type: 'image', image: x.image, ctaTo: x.link || '' }))
      await settingsService.update({ heroSlides, promoTiles: tiles })
      toast.success('הבאנר נשמר ✓')
    } catch { toast.error('שגיאה בשמירה') }
    finally { setSaving(false) }
  }

  if (loading) return <div className="p-8 text-center text-slate-400">טוען...</div>

  return (
    <div className="p-6 lg:p-8 max-w-3xl" dir="rtl">
      <div className="flex items-center justify-between mb-2 gap-4 flex-wrap">
        <h1 className="text-2xl font-black text-slate-900">באנר ראשי</h1>
        <button onClick={save} disabled={saving} className="btn btn-primary gap-1.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}שמור
        </button>
      </div>
      <p className="text-[13px] text-slate-500 mb-6">העלה את תמונות הבאנר. כל תמונה = טאב אחד (עם חצים ונקודות). {slides.length}/{MAX} · מומלץ יחס רחב (1600×600px, יחס 8:3).</p>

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
              <input value={sl.image} onChange={e => patch(i, { image: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="כתובת תמונה (URL)" />
              <input value={sl.link} onChange={e => patch(i, { link: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="קישור בלחיצה (אופציונלי) — /products?category=..." />
            </div>
            <span className="text-[11px] font-black text-primary-500 bg-primary-50 rounded px-1.5 py-0.5">#{i + 1}</span>
            <button onClick={() => remove(i)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {!slides.length && <p className="text-center text-slate-400 text-[13px] py-6 border border-dashed border-slate-200 rounded-2xl">אין תמונות — יוצגו באנרי ברירת המחדל (סלולר, מבצעים, נגנים, טאבלטים)</p>}
      </div>

      <div className="flex gap-2">
        <button onClick={() => fileRef.current?.click()} disabled={uploading || slides.length >= MAX} className="btn btn-secondary gap-1.5 disabled:opacity-50">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}{uploading ? 'מעלה...' : 'העלה תמונות'}
        </button>
        <button onClick={addUrl} disabled={slides.length >= MAX} className="btn btn-secondary gap-1.5 disabled:opacity-50"><Plus className="w-4 h-4" />הוסף לפי URL</button>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={onFiles} className="hidden" />
      </div>

      {/* ── באנרים לקידום (bloc bento de la home) ── */}
      <div className="mt-10 pt-8 border-t border-slate-200">
        <h2 className="text-xl font-black text-slate-900 mb-1">באנרים לקידום</h2>
        <p className="text-[13px] text-slate-500 mb-5">שלושת האריחים שמעל אזור הכשרים בדף הבית. בלי תמונה → מוצג העיצוב האוטומטי (עם המבצעים האמיתיים).</p>
        <div className="space-y-4">
          {TILES.map(({ key, label, hint, ratio, link }) => {
            const t = tiles[key] || { image: '', link: '' }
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
                      : <span className="text-[11px] text-slate-400 text-center px-2">עיצוב אוטומטי</span>}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <input value={t.image} onChange={e => patchTile(key, { image: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder="כתובת תמונה (URL)" />
                    <input value={t.link} onChange={e => patchTile(key, { link: e.target.value })} dir="ltr" className="input w-full text-[12px] h-8" placeholder={`קישור (ברירת מחדל: ${link})`} />
                    <div className="flex gap-2 pt-0.5">
                      <button onClick={() => pickTileFile(key)} disabled={!!tileUploading} className="btn btn-secondary h-8 px-3 text-[12px] gap-1.5 disabled:opacity-50">
                        {tileUploading === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{tileUploading === key ? 'מעלה...' : 'העלה תמונה'}
                      </button>
                      {t.image && (
                        <button onClick={() => patchTile(key, { image: '' })} className="h-8 px-3 text-[12px] rounded-xl text-red-500 hover:bg-red-50 flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" />חזרה לעיצוב האוטומטי</button>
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
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{saving ? 'שומר...' : 'שמור הכל'}
        </button>
      </div>
    </div>
  )
}
