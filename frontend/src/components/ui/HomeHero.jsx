'use client'
import { useEffect, useRef } from 'react'
import HeroBanner from '@/components/ui/HeroBanner'
import useDeptMenuStore from '@/stores/deptMenuStore'

// Hero de la home. La liste « כל המחלקות » n'est PAS ici : elle est rendue dans la navbar (sticky),
// accrochée à son bouton, pour qu'elle suive le scroll. Ici on réserve seulement une colonne vide
// de la même largeur (desktop) quand la liste est ouverte → la bannière commence au bon endroit.
// Les largeurs sont divisées par --dept-scale car <main> est zoomé (.public-scale) mais pas la navbar.
export default function HomeHero() {
  const open = useDeptMenuStore((s) => s.homeOpen)
  const setHeroVisible = useDeptMenuStore((s) => s.setHeroVisible)
  const setHeroBottom = useDeptMenuStore((s) => s.setHeroBottom)
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Visible sous l'en-tête collé (~90px) ?
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting), { rootMargin: '-145px 0px 0px 0px', threshold: 0 })
    io.observe(el)
    // Bas de la bannière à l'écran (zoom compris), suivi au scroll → la liste de la navbar s'arrête pile là
    let raf = 0
    const measure = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setHeroBottom(Math.round(el.getBoundingClientRect().bottom))) }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('scroll', measure, { passive: true })
    return () => { io.disconnect(); ro.disconnect(); window.removeEventListener('scroll', measure); cancelAnimationFrame(raf); setHeroVisible(null); setHeroBottom(0) }
  }, [setHeroVisible, setHeroBottom])

  return (
    <div ref={ref} data-home-hero className="flex items-stretch">
      {open && <div aria-hidden="true" className="hidden lg:block flex-shrink-0" style={{ width: 'calc(var(--dept-w) / var(--dept-scale, 1))' }} />}
      <div className="flex-1 min-w-0 pt-3 lg:pt-5 hero-col">
        <HeroBanner />
      </div>
    </div>
  )
}
