'use client'
// Bouton loupe flottant (mobile) — à la place de l'ancienne bulle WhatsApp (qui reste sur la page צור קשר).
// Ouvre le panneau de recherche mobile.
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Search } from 'lucide-react'

export default function FloatingSearch() {
  const pathname = usePathname()
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), 800); return () => clearTimeout(t) }, [])
  if (!show || pathname?.startsWith('/contact') || pathname?.startsWith('/checkout')) return null
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event('open-mobile-search'))} aria-label="חיפוש" className="fsearch sm:hidden">
      <Search className="w-6 h-6" strokeWidth={2.2} />
    </button>
  )
}
