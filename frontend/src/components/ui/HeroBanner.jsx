'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import settingsService from '@/services/settingsService'
import { subCategoryHref } from '@/lib/seo'

// ── Bannières par défaut (public/banner, 1600x600 = ratio 8:3) ──
// Utilisées tant qu'aucune slide n'est configurée dans /admin/banner.
const DEFAULTS = [
  { image: '/banner/banner-escolls-sx5.jpg',    link: '/products?brand=ESCOLLS' },
  { image: '/banner/banner-sof-shana.jpg',      link: '/products?sale=true' },
  { image: '/banner/banner-kosher-phones.jpg',  link: subCategoryHref('סלולר', 'טלפונים כשרים') },
]

const SLIDE = {
  enter: (d) => ({ x: d > 0 ? '-100%' : '100%' }),
  center: { x: 0 },
  exit: (d) => ({ x: d > 0 ? '100%' : '-100%' }),
}

export default function HeroBanner() {
  const [slides, setSlides] = useState([])
  const [[cur, dir], setPage] = useState([0, 1])   // dir : 1 = suivante, -1 = précédente

  useEffect(() => {
    let alive = true
    ;(async () => {
      const cfg = await settingsService.getBannerConfig()
      let s = (cfg?.slides || [])
        .filter(sl => sl.image)
        .map(sl => ({ image: sl.image, link: sl.ctaTo || sl.link || '' }))
      if (!s.length) s = DEFAULTS
      if (alive) { setSlides(s); setPage([0, 1]) }
    })()
    return () => { alive = false }
  }, [])

  const N = slides.length
  useEffect(() => {
    if (N < 2) return
    const t = setTimeout(() => setPage(([c]) => [(c + 1) % N, 1]), 6000)
    return () => clearTimeout(t)
  }, [N, cur])   // le minuteur repart à chaque changement (clic, swipe)

  if (!N) return null
  const prev = () => setPage(([c]) => [(c - 1 + N) % N, -1])
  const next = () => setPage(([c]) => [(c + 1) % N, 1])
  const goTo = (i) => setPage(([c]) => [i, i >= c ? 1 : -1])
  const s = slides[cur]

  const Picture = <img src={s.image} alt="" className="w-full h-full object-cover object-right lg:object-center" />

  return (
    <section className="relative w-full overflow-hidden bg-slate-100">
      {/* Desktop : ratio 8:3 = celui des images, rien n'est rogné.
          Mobile/tablette : bannière plus haute, l'image est recadrée depuis la droite
          (le texte hébreu est à droite) → seule l'illustration de gauche est coupée. */}
      <div className="relative w-full aspect-[16/10] sm:aspect-[2/1] lg:aspect-[8/3]">
        {/* Transition glissée (RTL) : la suivante arrive par la gauche, l'actuelle sort par la droite */}
        <AnimatePresence initial={false} custom={dir}>
          <motion.div key={cur} custom={dir} variants={SLIDE} initial="enter" animate="center" exit="exit"
            transition={{ x: { type: 'tween', duration: 0.7, ease: [0.65, 0, 0.35, 1] } }} className="absolute inset-0"
            drag={N > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.2}
            onDragEnd={(_, info) => { if (info.offset.x > 60) next(); else if (info.offset.x < -60) prev() }}>
            {s.link ? <Link href={s.link} className="block w-full h-full">{Picture}</Link> : Picture}
          </motion.div>
        </AnimatePresence>

        {N > 1 && (
          <>
            <button onClick={prev} aria-label="הקודם" className="hidden sm:flex absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 items-center justify-center transition-all z-20">
              <ChevronRight className="w-5 h-5 text-slate-700" />
            </button>
            <button onClick={next} aria-label="הבא" className="hidden sm:flex absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 bg-white/85 hover:bg-white rounded-full shadow-lg border border-white/60 items-center justify-center transition-all z-20">
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>

            <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
              {slides.map((_, i) => (
                <button key={i} onClick={() => goTo(i)} aria-label={`tab ${i + 1}`} className="rounded-full transition-all duration-300"
                  style={{ width: i === cur ? 26 : 9, height: 9, background: i === cur ? '#ffffff' : 'rgba(255,255,255,0.55)', boxShadow: '0 1px 3px rgba(0,0,0,0.25)' }} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
