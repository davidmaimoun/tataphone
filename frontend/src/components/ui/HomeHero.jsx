'use client'
import { AnimatePresence, motion } from 'framer-motion'
import DepartmentsPanel from '@/components/layout/DepartmentsPanel'
import HeroBanner from '@/components/ui/HeroBanner'
import useDeptMenuStore from '@/stores/deptMenuStore'

// Hero de la home (desktop) : liste « כל המחלקות » ouverte par défaut, collée au bord droit
// sous le bouton de la navbar. Repliée → elle remonte et la bannière prend toute la largeur.
// Les largeurs sont divisées par --dept-scale car <main> est zoomé (.public-scale) mais pas la navbar.
export default function HomeHero() {
  const open = useDeptMenuStore((s) => s.homeOpen)

  return (
    <div className="flex items-stretch">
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
