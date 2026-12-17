'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Loader2, Mic, Sparkles } from 'lucide-react'
import productService from '@/services/productService'
import { productHref } from '@/lib/seo'

// ── Reconnaissance vocale (Web Speech API, gratuite, hébreu he-IL) ──
function useVoice(setQ, onFinal) {
  const [listening, setListening] = useState(false)
  const recRef = useRef(null)
  // Calculé APRÈS le montage : sinon serveur (false) ≠ client (true) → erreur d'hydratation
  const [supported, setSupported] = useState(false)
  useEffect(() => { setSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition)) }, [])

  const start = () => {
    if (!supported || listening) return
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    const rec = new SR()
    rec.lang = 'he-IL'
    rec.interimResults = true
    rec.continuous = false
    rec.onresult = (e) => {
      const txt = Array.from(e.results).map(r => r[0].transcript).join('')
      setQ(txt)
      if (e.results[e.results.length - 1].isFinal) { setListening(false); onFinal?.(txt) }
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    recRef.current = rec
    setListening(true)
    try { rec.start() } catch { setListening(false) }
  }
  const stop = () => { try { recRef.current?.stop() } catch {} ; setListening(false) }
  return { supported, listening, start, stop }
}

function MicButton({ listening, onClick }) {
  const [tip, setTip] = useState(false)
  const handle = () => { setTip(true); setTimeout(() => setTip(false), 2800); onClick() }
  return (
    <div className="relative flex items-center">
      <button type="button" onClick={handle}
        onMouseEnter={() => setTip(true)} onMouseLeave={() => setTip(false)}
        aria-label="חיפוש קולי חכם"
        className="smart-mic relative flex items-center justify-center w-7 h-7 rounded-full flex-shrink-0">
        {listening && <><span className="smart-mic-ring" /><span className="smart-mic-ring smart-mic-ring2" /></>}
        <Mic className="w-3.5 h-3.5 relative z-10 text-white" />
      </button>

      {/* Tooltip BETA */}
      <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-2 z-[80] transition-all duration-200 ${tip ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
        <div className="whitespace-nowrap rounded-xl bg-slate-900 text-white text-[11px] font-medium px-3 py-2 shadow-xl flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-300 flex-shrink-0" />
          <span><b className="text-amber-300">בטא</b> · אמרו שם מוצר או קטגוריה בבירור</span>
        </div>
      </div>

      <style jsx>{`
        .smart-mic {
          background: linear-gradient(135deg, #E8A882 0%, #CC785C 50%, #9D4B2E 100%);
          background-size: 200% 200%;
          animation: smartGrad 4s ease infinite;
          box-shadow: 0 2px 10px rgba(204, 120, 92, 0.45);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .smart-mic:hover { transform: scale(1.1); box-shadow: 0 3px 14px rgba(204,120,92,0.6); }
        .smart-mic:active { transform: scale(0.95); }
        @keyframes smartGrad {
          0% { background-position: 0% 50% }
          50% { background-position: 100% 50% }
          100% { background-position: 0% 50% }
        }
        .smart-mic-ring {
          position: absolute; inset: 0; border-radius: 9999px;
          border: 2px solid rgba(204, 120, 92, 0.6);
          animation: smartPing 1.4s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .smart-mic-ring2 { animation-delay: .6s; }
        @keyframes smartPing {
          0% { transform: scale(1); opacity: .7 }
          100% { transform: scale(2.2); opacity: 0 }
        }
      `}</style>
    </div>
  )
}

// Placeholder qui change toutes les 3,5 s : donne des idées de recherche « intelligente »
const HINTS = ['חפשו מוצר, מותג או קטגוריה…', 'נסו: "נוקיה כשר"', 'נסו: "סמארטפון עד 800"', 'נסו: "נגן MP3"', 'נסו: "טאבלט כשר"']
function useRotatingHint() {
  const [i, setI] = useState(0)
  useEffect(() => { const t = setInterval(() => setI(n => (n + 1) % HINTS.length), 3500); return () => clearInterval(t) }, [])
  return HINTS[i]
}

// Hook de recherche (suggestions rapides pendant la frappe)
function useSearch() {
  const [q, setQ] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!q.trim() || q.trim().length < 2) { setSuggestions([]); return }
    setLoading(true)
    timerRef.current = setTimeout(async () => {
      try {
        const data = await productService.getAll({ q: q.trim(), limit: 8 })
        setSuggestions(data.products || [])
      } catch { setSuggestions([]) }
      finally { setLoading(false) }
    }, 250)
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [q])

  return { q, setQ, suggestions, setSuggestions, loading }
}

// Met en évidence le texte tapé dans un nom (insensible à la casse)
function Hl({ text, q }) {
  if (!text) return null
  const t = String(q || '').trim()
  if (!t) return text
  const i = text.toLowerCase().indexOf(t.toLowerCase())
  if (i < 0) return text
  return <>{text.slice(0, i)}<mark className="sg-mark">{text.slice(i, i + t.length)}</mark>{text.slice(i + t.length)}</>
}

const sgPrice = p => p.priceMin ?? p.price
const sgColors = p => (p.variants || []).length

// Ligne de suggestion — variant : 'a' | 'b' | 'c' | 'd' (aperçus) ; SUGGEST_VARIANT = celle du site
export const SUGGEST_VARIANT = 'a'
function SuggestionRow({ p, q, active, onClick, onHover, variant = SUGGEST_VARIANT }) {
  const sale = p.originalPrice > sgPrice(p)
  const img = p.images?.[0]
    ? <img src={p.images[0]} alt="" className="sg-img" />
    : <div className="sg-img sg-img-ph">📱</div>
  const price = (
    <div className="sg-price-col">
      <bdi dir="ltr" className={`sg-price ${sale ? 'is-sale' : ''}`}>₪&#8239;{sgPrice(p)?.toLocaleString()}</bdi>
      {sale && <bdi dir="ltr" className="sg-was">₪&#8239;{p.originalPrice?.toLocaleString()}</bdi>}
    </div>
  )
  const en = p.nameEn || p.name
  return (
    <button onClick={onClick} onMouseEnter={onHover} className={`sg-row sg-${variant} ${active ? 'is-active' : ''}`}>
      {variant !== 'c' && img}
      <div className="flex-1 min-w-0">
        {variant === 'a' && <>
          <p className="sg-en" dir="ltr"><Hl text={en} q={q} /></p>
          {p.nameEn && <p className="sg-he"><Hl text={p.name} q={q} /></p>}
        </>}
        {variant === 'b' && <>
          {p.brand && <p className="sg-brand">{p.brand}</p>}
          <p className="sg-en" dir="ltr"><Hl text={en} q={q} /></p>
          {p.nameEn && <p className="sg-he"><Hl text={p.name} q={q} /></p>}
        </>}
        {variant === 'c' && (
          <p className="sg-line"><span className="sg-en" dir="ltr"><Hl text={en} q={q} /></span>
            {p.nameEn && <span className="sg-he"> · <Hl text={p.name} q={q} /></span>}</p>
        )}
        {variant === 'd' && <>
          <p className="sg-en" dir="ltr"><Hl text={en} q={q} /></p>
          {p.nameEn && <p className="sg-he"><Hl text={p.name} q={q} /></p>}
          <div className="sg-chips">
            {p.brand && <span className="sg-chip">{p.brand}</span>}
            {p.subCategory && <span className="sg-chip sg-chip-green">{p.subCategory}</span>}
            {sgColors(p) > 1 && <span className="sg-chip sg-chip-soft">{sgColors(p)} צבעים</span>}
            {sale && <span className="sg-chip sg-chip-red">מבצע</span>}
          </div>
        </>}
      </div>
      {variant === 'c' && p.brand && <span className="sg-chip">{p.brand}</span>}
      {price}
    </button>
  )
}

export function SuggestionList({ suggestions, q, onProduct, onSearchAll, active = -1, onHover, variant }) {
  return (
    <>
      {suggestions.map((p, i) => (
        <SuggestionRow key={p._id} p={p} q={q} variant={variant} active={active === i} onClick={() => onProduct(p)} onHover={() => onHover?.(i)} />
      ))}
      <button onClick={onSearchAll} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 text-[13px] font-bold text-primary-600 bg-slate-50 hover:bg-primary-50 transition-colors border-t border-slate-100">
        <Search className="w-4 h-4" />כל התוצאות עבור "{q}"
      </button>
    </>
  )
}

// ── SearchBar desktop (inline) ──
export function DesktopSearch() {
  const router = useRouter()
  const { q, setQ, suggestions, setSuggestions, loading } = useSearch()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef(null)
  // La loupe flottante (FloatingSearch) remonte en haut et place le curseur ici
  useEffect(() => {
    const f = () => { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => boxRef.current?.querySelector('input')?.focus(), 350) }
    window.addEventListener('focus-desktop-search', f); return () => window.removeEventListener('focus-desktop-search', f)
  }, [])
  const hint = useRotatingHint()

  // Tapé (Entrée / bouton) → recherche normale. Voix → recherche intelligente (&mode=voice).
  const goSearch = (term, voiceMode = false) => { const query = (term || q).trim(); if (!query) return; setOpen(false); setQ(''); router.push(`/search?q=${encodeURIComponent(query)}${voiceMode ? '&mode=voice' : ''}`) }
  const goProduct = (p) => { setOpen(false); setQ(''); router.push(productHref(p)) }
  const voice = useVoice(setQ, (txt) => goSearch(txt, true))

  useEffect(() => {
    const handler = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])
  useEffect(() => { setOpen(suggestions.length > 0) }, [suggestions])
  // Nouvelle frappe → plus de suggestion « active » : Entrée lance la recherche complète
  useEffect(() => { setActive(-1) }, [q])

  const onKeyDown = (e) => {
    if (!open || !suggestions.length) { if (e.key === 'Enter') goSearch(); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, suggestions.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)) }
    else if (e.key === 'Enter') { e.preventDefault(); active >= 0 && suggestions[active] ? goProduct(suggestions[active]) : goSearch() }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div ref={boxRef} className="relative w-full">
      <div className="search-shell relative flex items-center h-12 rounded-full bg-white ps-4 pe-1.5">
        <Search className="search-shell-icon w-[18px] h-[18px] flex-shrink-0 pointer-events-none transition-colors" />
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKeyDown} onFocus={() => suggestions.length && setOpen(true)}
          dir="rtl" placeholder={voice.listening ? 'מקשיב...' : hint}
          className="flex-1 min-w-0 h-full bg-transparent px-3 text-[14.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none" />
        <div className="flex items-center gap-2 flex-shrink-0">
          {loading ? <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
           : q ? <button onClick={() => { setQ(''); setSuggestions([]) }} aria-label="נקה"><X className="w-4 h-4 text-slate-400 hover:text-slate-600" /></button> : null}
          {voice.supported && <MicButton listening={voice.listening} onClick={() => voice.listening ? voice.stop() : voice.start()} />}
          <button type="button" onClick={() => goSearch()}
            className="h-9 px-5 rounded-full text-white text-[13.5px] font-semibold flex items-center gap-1.5 transition-all hover:shadow-[0_4px_14px_rgba(204,120,92,0.45)] hover:-translate-y-px active:translate-y-0"
            style={{ background: 'linear-gradient(135deg,#E8A882 0%,var(--primary) 45%,var(--primary-deep) 100%)' }}>
            <Search className="w-4 h-4" />חיפוש
          </button>
        </div>
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden z-[60] max-h-[70vh] overflow-y-auto">
          <SuggestionList suggestions={suggestions} q={q} onProduct={goProduct} onSearchAll={() => goSearch()} active={active} />
        </div>
      )}
    </div>
  )
}

// ── Bouton loupe mobile → drawer latéral qui glisse ──
export function MobileSearch() {
  const router = useRouter()
  const { q, setQ, suggestions, setSuggestions, loading } = useSearch()
  const [open, setOpen] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) { setTimeout(() => inputRef.current?.focus(), 250); document.body.style.overflow = 'hidden' }
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Le bouton loupe flottant (FloatingSearch) ouvre ce panneau
  useEffect(() => { const o = () => setOpen(true); window.addEventListener('open-mobile-search', o); return () => window.removeEventListener('open-mobile-search', o) }, [])
  const close = () => { setOpen(false); setQ(''); setSuggestions([]) }
  const goSearch = (term, voiceMode = false) => { const query = (term || q).trim(); if (!query) return; close(); router.push(`/search?q=${encodeURIComponent(query)}${voiceMode ? '&mode=voice' : ''}`) }
  const goProduct = (p) => { close(); router.push(productHref(p)) }
  const voice = useVoice(setQ, (txt) => goSearch(txt, true))

  return (
    <>
      {/* Bouton recherche (loupe + texte) dans la navbar */}
      <button onClick={() => setOpen(true)} className="search-shell flex items-center gap-2 w-full h-10 ps-3.5 pe-1 rounded-full bg-white text-slate-400" aria-label="חיפוש">
        <Search className="search-shell-icon w-4 h-4 flex-shrink-0" />
        <span className="flex-1 min-w-0 text-right text-[13px] truncate">חיפוש…</span>
        <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white" style={{ background: 'linear-gradient(135deg,#E8A882,var(--primary),var(--primary-deep))' }}>
          <Search className="w-3.5 h-3.5" />
        </span>
      </button>

      <div className={`fixed inset-0 z-[9999] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`} style={{ height: '100dvh' }}>
        <div className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={close} />

        <div className={`absolute right-0 top-0 bottom-0 w-[88vw] max-w-sm bg-white shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`} style={{ height: '100dvh' }}>
          <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-100 flex-shrink-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') goSearch(); if (e.key === 'Escape') close() }}
                dir="rtl" placeholder={voice.listening ? 'מקשיב...' : 'חיפוש'}
                className="w-full h-11 bg-white border-2 rounded-full pr-9 pl-20 text-[15px] text-slate-700 placeholder:text-slate-400 focus:outline-none transition-all" style={{ borderColor: 'var(--primary-border)' }} />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {loading ? <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                 : q ? <button onClick={() => { setQ(''); setSuggestions([]); inputRef.current?.focus() }}><X className="w-4 h-4 text-slate-400" /></button> : null}
                {voice.supported && <MicButton listening={voice.listening} onClick={() => voice.listening ? voice.stop() : voice.start()} />}
              </div>
            </div>
            <button onClick={close} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 flex-shrink-0" aria-label="סגור">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {q.trim().length >= 2 && suggestions.length === 0 && !loading && (
              <div className="text-center py-16 text-slate-400"><p className="text-4xl mb-3">🔍</p><p className="text-[14px] px-4">לא נמצאו תוצאות עבור "{q}"</p></div>
            )}
            {suggestions.length > 0 && (
              <SuggestionList suggestions={suggestions} q={q} onProduct={goProduct} onSearchAll={() => goSearch()} />
            )}
            {q.trim().length < 2 && (
              <div className="text-center py-16 text-slate-300"><p className="text-[13px]">דברו או הקלידו כדי לחפש...</p></div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default function SearchBar() {
  return <DesktopSearch />
}