'use client'
// Bouton loupe flottant — à la place de l'ancienne bulle WhatsApp (qui reste sur la page צור קשר).
// Mobile : ouvre le panneau de recherche ; PC : remonte et place le curseur dans la barre de recherche.
import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Search } from 'lucide-react'

export default function FloatingSearch() {
  const pathname = usePathname()
  const [show, setShow] = useState(false)
  useEffect(() => { const t = setTimeout(() => setShow(true), 800); return () => clearTimeout(t) }, [])
  if (!show || pathname?.startsWith('/contact') || pathname?.startsWith('/checkout')) return null
  return (
    <button type="button" aria-label="חיפוש" className="fsearch"
      onClick={() => window.dispatchEvent(new Event(window.innerWidth >= 640 ? 'focus-desktop-search' : 'open-mobile-search'))}>
      <Search className="w-6 h-6" strokeWidth={2.2} />
    </button>
  )
}
