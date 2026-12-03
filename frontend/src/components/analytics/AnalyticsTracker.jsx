'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { track } from '@/lib/analytics'

// Envoie une « page vue » à chaque changement de page (monté une fois dans PublicChrome).
export default function AnalyticsTracker() {
  const pathname = usePathname()
  useEffect(() => {
    if (!pathname) return
    const t = setTimeout(() => track('pageview'), 300)   // laisse le temps au titre/URL de se mettre à jour
    return () => clearTimeout(t)
  }, [pathname])
  return null
}
