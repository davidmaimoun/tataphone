'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import settingsService from '@/services/settingsService'

// ── Bannières par défaut, inline (aucun fichier à déployer) ──
const SVG_CASHER = `<svg viewBox="0 0 1440 480" xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif"><defs><linearGradient id="bgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7DA"/><stop offset="0.5" stop-color="#E6B98C"/><stop offset="1" stop-color="#D59A66"/></linearGradient><linearGradient id="scrA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3b57"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="1440" height="480" fill="url(#bgA)"/><circle cx="1230" cy="70" r="300" fill="#ffffff" opacity="0.16"/><circle cx="250" cy="470" r="260" fill="#ffffff" opacity="0.10"/><g transform="translate(360,92)"><rect x="0" y="0" width="212" height="300" rx="34" fill="#1f2735"/><rect x="13" y="15" width="186" height="270" rx="24" fill="url(#scrA)"/><rect x="70" y="30" width="72" height="9" rx="4.5" fill="#000" opacity="0.5"/><rect x="80" y="266" width="52" height="7" rx="3.5" fill="#fff" opacity="0.5"/><rect x="66" y="120" width="80" height="12" rx="6" fill="#ffffff" opacity="0.22"/><rect x="66" y="146" width="56" height="12" rx="6" fill="#ffffff" opacity="0.16"/></g><g transform="translate(545,104)"><circle cx="0" cy="0" r="50" fill="#10B981"/><path d="M-22 2 l15 15 l28 -34" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><text x="1360" y="200" text-anchor="end" font-size="84" font-weight="800" fill="#232323">סמארטפון כשר</text><text x="1360" y="258" text-anchor="end" font-size="32" fill="#5e564d">מכשירים מאושרים — פשוט לדבר</text><g transform="translate(1210,300)"><rect x="0" y="0" width="150" height="56" rx="28" fill="#141414"/><text x="75" y="37" text-anchor="middle" font-size="26" font-weight="700" fill="#ffffff">לקנייה</text></g></svg>`

const SVG_TABLET = `<svg viewBox="0 0 1440 480" xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif"><defs><linearGradient id="bgT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E7EEF9"/><stop offset="0.5" stop-color="#AFC6EA"/><stop offset="1" stop-color="#7FA3D8"/></linearGradient><linearGradient id="scrT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#20304d"/><stop offset="1" stop-color="#0d1526"/></linearGradient></defs><rect width="1440" height="480" fill="url(#bgT)"/><circle cx="1230" cy="70" r="300" fill="#ffffff" opacity="0.16"/><circle cx="250" cy="470" r="260" fill="#ffffff" opacity="0.10"/><g transform="translate(300,96)"><rect x="0" y="0" width="320" height="290" rx="26" fill="#223049"/><rect x="15" y="15" width="290" height="260" rx="16" fill="url(#scrT)"/><circle cx="160" cy="145" r="54" fill="#ffffff" opacity="0.12"/><path d="M146 122 L146 168 L186 145 Z" fill="#ffffff" opacity="0.85"/></g><text x="1360" y="200" text-anchor="end" font-size="84" font-weight="800" fill="#1b2a44">טאבלטים</text><text x="1360" y="258" text-anchor="end" font-size="32" fill="#3a4c6b">מסך גדול, חוויה מושלמת</text><g transform="translate(1210,300)"><rect x="0" y="0" width="150" height="56" rx="28" fill="#141414"/><text x="75" y="37" text-anchor="middle" font-size="26" font-weight="700" fill="#ffffff">לקנייה</text></g></svg>`

const SVG_MP3 = `<svg viewBox="0 0 1440 480" xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif"><defs><linearGradient id="bgM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3E8FB"/><stop offset="0.5" stop-color="#D3B4EC"/><stop offset="1" stop-color="#B388DD"/></linearGradient><linearGradient id="scrM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2140"/><stop offset="1" stop-color="#140d22"/></linearGradient></defs><rect width="1440" height="480" fill="url(#bgM)"/><circle cx="1230" cy="70" r="300" fill="#ffffff" opacity="0.16"/><circle cx="250" cy="470" r="260" fill="#ffffff" opacity="0.10"/><g transform="translate(380,98)"><rect x="0" y="0" width="180" height="286" rx="26" fill="#2b2140"/><rect x="16" y="16" width="148" height="120" rx="12" fill="url(#scrM)"/><circle cx="90" cy="214" r="54" fill="#1b1430"/><circle cx="90" cy="214" r="18" fill="#3a2d57"/><g fill="#ffffff" opacity="0.9"><rect x="100" y="40" width="6" height="46" rx="3"/><rect x="100" y="40" width="26" height="6" rx="3"/><circle cx="90" cy="86" r="11"/></g></g><text x="1360" y="200" text-anchor="end" font-size="84" font-weight="800" fill="#2a1b45">נגני MP3</text><text x="1360" y="258" text-anchor="end" font-size="32" fill="#4c3a6b">מוזיקה נקייה, בלי הסחות דעת</text><g transform="translate(1210,300)"><rect x="0" y="0" width="150" height="56" rx="28" fill="#141414"/><text x="75" y="37" text-anchor="middle" font-size="26" font-weight="700" fill="#ffffff">לקנייה</text></g></svg>`

const toURI = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`
const DEFAULTS = [
  { image: toURI(SVG_CASHER), link: '/products' },
  { image: toURI(SVG_TABLET), link: '/products' },
  { image: toURI(SVG_MP3), link: '/products' },
]

export default function HeroBanner() {
  const [slides, setSlides] = useState([])
  const [cur, setCur] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const cfg = await settingsService.getBannerConfig()
      let s = (cfg?.slides || [])
        .filter(sl => sl.image)
        .map(sl => ({ image: sl.image, link: sl.ctaTo || sl.link || '' }))
      if (!s.length) s = DEFAULTS
      if (alive) { setSlides(s); setCur(0) }
    })()
    return () => { alive = false }
  }, [])

  const N = slides.length
  useEffect(() => {
    if (N < 2) return
    const t = setInterval(() => setCur(c => (c + 1) % N), 6000)
    return () => clearInterval(t)
  }, [N])

  if (!N) return null
  const prev = () => setCur(c => (c - 1 + N) % N)
  const next = () => setCur(c => (c + 1) % N)
  const s = slides[cur]

  const Picture = <img src={s.image} alt="" className="w-full h-full object-cover" />

  return (
    <section className="relative w-full overflow-hidden rounded-xl bg-slate-100">
      <div className="relative w-full h-[280px] sm:h-[380px] lg:h-[500px]">
        <AnimatePresence mode="wait">
          <motion.div key={cur} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0">
            {s.link ? <Link href={s.link} className="block w-full h-full">{Picture}</Link> : Picture}
          </motion.div>
        </AnimatePresence>

        {N > 1 && (
          <>
            <button onClick={prev} aria-label="הקודם" className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 flex items-center justify-center transition-all z-20">
              <ChevronRight className="w-5 h-5 text-slate-700" />
            </button>
            <button onClick={next} aria-label="הבא" className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 flex items-center justify-center transition-all z-20">
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
              {slides.map((_, i) => (
                <button key={i} onClick={() => setCur(i)} aria-label={`tab ${i + 1}`} className="rounded-full transition-all duration-300"
                  style={{ width: i === cur ? 26 : 9, height: 9, background: i === cur ? '#ffffff' : 'rgba(255,255,255,0.55)', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
