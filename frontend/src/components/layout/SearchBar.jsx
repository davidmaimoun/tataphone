'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, X, Loader2, Mic } from 'lucide-react'
import productService from '@/services/productService'
import ProductImage from '@/components/product/ProductImage'

// ── Reconnaissance vocale (Web Speech API, gratuite, hébreu he-IL) ──
function useVoice(setQ, onFinal) {
  const [listening, setListening] = useState(false)
  const recRef = useRef(null)
  const supported = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition)

  const start = () => {
    if (!supported) return
    try { recRef.current?.abort() } catch {}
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

// Petit micro discret (desktop, dans la barre)
function MicButton({ listening, onClick, className = '' }) {
  return (
    <button type="button" onClick={onClick} aria-label="חיפוש קולי"
      className={`flex items-center justify-center transition-all ${listening ? 'text-red-500' : 'text-slate-400 hover:text-primary-500'} ${className}`}>
      <Mic className={`w-4 h-4 ${listening ? 'animate-pulse' : ''}`} />
    </button>
  )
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

function SuggestionList({ suggestions, q, onProduct, onSearchAll, active = -1, onHover }) {
  return (
    <>
      {suggestions.map((p, i) => (
        <button key={p._id} onClick={() => onProduct(p._id)} onMouseEnter={() => onHover?.(i)}
          className={`w-full flex items-center gap-3 px-4 py-3 text-right transition-colors ${active === i ? 'bg-primary-50' : 'hover:bg-slate-50'}`}>
          <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-slate-100">
            <ProductImage src={p.images?.[0]} alt={p.name} label={p.name} brandSize={11} className="w-full h-full object-contain p-1" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-slate-800 truncate">{p.name}</p>
            <p className="text-[12px] text-primary-600 font-bold">₪{p.price?.toLocaleString()}</p>
          </div>
        </button>
      ))}
      <button onClick={onSearchAll} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 text-[13px] font-bold text-primary-600 bg-slate-50 hover:bg-primary-50 transition-colors border-t border-slate-100">
        <Search className="w-4 h-4" />חיפוש חכם: "{q}"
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

  const goSearch = (term) => { const query = (term || q).trim(); if (!query) return; setOpen(false); setQ(''); router.push(`/search?q=${encodeURIComponent(query)}`) }
  const goProduct = (id) => { setOpen(false); setQ(''); router.push(`/products/${id}`) }
  const voice = useVoice(setQ, (txt) => goSearch(txt))

  useEffect(() => {
    const handler = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])
  useEffect(() => { setOpen(suggestions.length > 0) }, [suggestions])

  const onKeyDown = (e) => {
    if (!open || !suggestions.length) { if (e.key === 'Enter') goSearch(); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, suggestions.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)) }
    else if (e.key === 'Enter') { e.preventDefault(); active >= 0 && suggestions[active] ? goProduct(suggestions[active]._id) : goSearch() }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div ref={boxRef} className="relative w-full">
      <div className="relative flex items-center">
        <Search className="absolute right-3 w-4 h-4 text-slate-400 pointer-events-none" />
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKeyDown} onFocus={() => suggestions.length && setOpen(true)}
          dir="rtl" placeholder={voice.listening ? 'מקשיב...' : 'חיפוש'}
          className="w-full h-10 bg-slate-50 border border-slate-200 rounded-full pr-9 pl-16 text-[14px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-primary-400 focus:bg-white transition-all" />
        <div className="absolute left-3 flex items-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
           : q ? <button onClick={() => { setQ(''); setSuggestions([]) }}><X className="w-4 h-4 text-slate-400 hover:text-slate-600" /></button> : null}
          {voice.supported && <MicButton listening={voice.listening} onClick={() => voice.listening ? voice.stop() : voice.start()} />}
        </div>
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] border border-slate-100 overflow-hidden z-[60] max-h-[70vh] overflow-y-auto">
          <SuggestionList suggestions={suggestions} q={q} onProduct={goProduct} onSearchAll={() => goSearch()} active={active} onHover={setActive} />
        </div>
      )}
    </div>
  )
}

// ── Bouton loupe mobile (comme avant) → drawer latéral ──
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

  const close = () => { setOpen(false); setQ(''); setSuggestions([]) }
  const goSearch = (term) => { const query = (term || q).trim(); if (!query) return; close(); router.push(`/search?q=${encodeURIComponent(query)}`) }
  const goProduct = (id) => { close(); router.push(`/products/${id}`) }
  const voice = useVoice(setQ, (txt) => goSearch(txt))

  // Le micro est un bouton à part : on ferme le clavier puis on démarre (tap = geste utilisateur → le micro se lance)
  const startVoice = () => {
    if (voice.listening) { voice.stop(); return }
    try { inputRef.current?.blur() } catch {}
    voice.start()
  }

  return (
    <>
      {/* Bouton recherche (loupe + texte) dans la navbar — inchangé */}
      <button onClick={() => setOpen(true)} className="flex items-center justify-center gap-2 w-full h-9 px-4 rounded-full bg-slate-50 border border-slate-200 text-slate-400 hover:border-primary-300 transition-colors" aria-label="חיפוש">
        <Search className="w-4 h-4" />
        <span className="text-[13px] font-medium">חיפוש</span>
      </button>

      <div className={`fixed inset-0 z-[9999] ${open ? 'pointer-events-auto' : 'pointer-events-none'}`} style={{ height: '100dvh' }}>
        <div className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} onClick={close} />

        <div className={`absolute right-0 top-0 bottom-0 w-[88vw] max-w-sm bg-white shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`} style={{ height: '100dvh' }}>
          {/* Barre de recherche classique (texte uniquement) */}
          <div className="flex items-center gap-2 px-3 py-3 border-b border-slate-100 flex-shrink-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') goSearch(); if (e.key === 'Escape') close() }}
                dir="rtl" placeholder="חיפוש"
                className="w-full h-11 bg-slate-50 border border-slate-200 rounded-full pr-9 pl-10 text-[15px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-primary-400 focus:bg-white" />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center">
                {loading ? <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                 : q ? <button onClick={() => { setQ(''); setSuggestions([]); inputRef.current?.focus() }}><X className="w-4 h-4 text-slate-400" /></button> : null}
              </div>
            </div>
            <button onClick={close} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 flex-shrink-0" aria-label="סגור">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overflow-x-hidden">
            {q.trim().length >= 2 && suggestions.length === 0 && !loading && (
              <div className="text-center py-16 text-slate-400"><p className="text-[14px] px-4">לא נמצאו תוצאות עבור "{q}"</p></div>
            )}
            {suggestions.length > 0 && (
              <SuggestionList suggestions={suggestions} q={q} onProduct={goProduct} onSearchAll={() => goSearch()} />
            )}
            {q.trim().length < 2 && (
              <div className="text-center py-16 text-slate-300"><p className="text-[13px]">דברו או הקלידו כדי לחפש...</p></div>
            )}
          </div>

          {/* Bouton vocal discret — en bas du drawer (beta) */}
          {voice.supported && (
            <div className="px-4 py-3 border-t border-slate-100 flex-shrink-0">
              <button type="button" onClick={startVoice}
                className={`voice-pill w-full flex items-center justify-center gap-2 h-10 rounded-full text-[13px] font-bold transition-all active:scale-[.99] ${voice.listening ? 'live' : ''}`}>
                <Mic className="w-4 h-4" />
                {voice.listening ? 'מקשיב...' : 'חיפוש קולי'}
                <span className="badge text-[9px] font-black rounded px-1.5 py-0.5">בטא</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .voice-pill { background: #f3f1fc; color: #6d5bd0; border: 1px solid #e5e1f8; }
        .voice-pill :global(svg) { color: #8b5cf6; }
        .voice-pill .badge { background: #ebe7fb; color: #6d5bd0; }
        .voice-pill:hover { background: #ece8fa; }
        .voice-pill.live { background: #fef2f2; color: #ef4444; border-color: #fecaca; }
        .voice-pill.live :global(svg) { color: #ef4444; }
        .voice-pill.live .badge { background: #fee2e2; color: #ef4444; }
      `}</style>
    </>
  )
}

export default function SearchBar() {
  return <DesktopSearch />
}