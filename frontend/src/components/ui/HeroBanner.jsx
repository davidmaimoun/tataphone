'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import settingsService from '@/services/settingsService'

// Bannières par défaut (remplaçables dans l'admin) : tél casher, tablette, MP3
const DEFAULTS = [
  { image: '/banners/casher.svg', link: '/products' },
  { image: '/banners/tablet.svg', link: '/products' },
  { image: '/banners/mp3.svg', link: '/products' },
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
    <section className="relative w-full overflow-hidden bg-slate-100">
      <div className="relative w-full h-[280px] sm:h-[380px] lg:h-[500px]">
        <AnimatePresence mode="wait">
          <motion.div key={cur} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0">
            {s.link ? <Link href={s.link} className="block w-full h-full">{Picture}</Link> : Picture}
          </motion.div>
        </AnimatePresence>

        {N > 1 && (
          <>
            {/* Flèches — RTL : droite = précédent, gauche = suivant */}
            <button onClick={prev} aria-label="הקודם" className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 flex items-center justify-center transition-all z-20">
              <ChevronRight className="w-5 h-5 text-slate-700" />
            </button>
            <button onClick={next} aria-label="הבא" className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 flex items-center justify-center transition-all z-20">
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>

            {/* Points de tabulation */}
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