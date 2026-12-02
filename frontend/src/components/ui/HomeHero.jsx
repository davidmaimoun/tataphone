'use client'
import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import DepartmentsPanel from '@/components/layout/DepartmentsPanel'
import HeroBanner from '@/components/ui/HeroBanner'
import useDeptMenuStore from '@/stores/deptMenuStore'

// Hero de la home (desktop) : liste « כל המחלקות » ouverte par défaut, collée au bord droit
// sous le bouton de la navbar. Repliée → elle remonte et la bannière prend toute la largeur.
// Les largeurs sont divisées par --dept-scale car <main> est zoomé (.public-scale) mais pas la navbar.
export default function HomeHero() {
  const open = useDeptMenuStore((s) => s.homeOpen)
  const setHeroVisible = useDeptMenuStore((s) => s.setHeroVisible)
  const ref = useRef(null)

  // Le hero est-il visible sous la navbar sticky (~240px) ? → informe le bouton כל המחלקות
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting), { rootMargin: '-240px 0px 0px 0px', threshold: 0 })
    io.observe(el)
    return () => { io.disconnect(); setHeroVisible(false) }
  }, [setHeroVisible])

  return (
    <div ref={ref} className="flex items-stretch">
      <AnimatePresence initial={false}>
        {open && (
          <motion.aside
            key="dept"
            className="hidden lg:flex flex-shrink-0 overflow-hidden"
            style={{ width: 'calc(var(--dept-w) / var(--dept-scale, 1))', transformOrigin: 'top' }}
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <DepartmentsPanel className="w-full" />
          </motion.aside>
        )}
      </AnimatePresence>
      <div className="flex-1 min-w-0 pt-3 lg:pt-5 hero-col">
        <HeroBanner />
      </div>
    </div>
  )
}
