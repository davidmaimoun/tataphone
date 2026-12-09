'use client'
// Commandes en ligne ouvertes ou fermées (réglage admin : Settings → Online orders).
// Fermées → les boutons « לתשלום » sont remplacés par un message + lien WhatsApp. L'admin connecté garde l'accès (tests).
import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import settingsService from '@/services/settingsService'
import useAuthStore from '@/stores/authStore'

let cache = null   // une seule requête par chargement de page
const WA = 'https://wa.me/972549784224'

export function useOrdersOpen() {
  const isAdmin = useAuthStore(s => s.user?.role === 'admin')
  const [enabled, setEnabled] = useState(null)          // null = en cours de chargement
  useEffect(() => {
    cache = cache || settingsService.get().then(s => s?.ordersEnabled === true).catch(() => false)
    let alive = true
    cache.then(v => { if (alive) setEnabled(v) })
    return () => { alive = false }
  }, [])
  // Par sécurité : tant qu'on ne sait pas, c'est fermé
  return { open: isAdmin || enabled === true, enabled, isAdmin, loading: enabled === null }
}

export function OrdersClosedNotice({ compact = false }) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
      <p className="text-[14px] font-bold text-amber-800 mb-1">🚧 ההזמנות באתר ייפתחו בקרוב</p>
      {!compact && <p className="text-[12.5px] text-amber-700 leading-5 mb-3">בינתיים אפשר להזמין או לשאול כל שאלה בוואטסאפ — נשמח לעזור!</p>}
      <a href={WA} target="_blank" rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 w-full ${compact ? 'mt-2 h-10' : 'h-11'} rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white text-[14px] font-bold transition-colors`}>
        <MessageCircle className="w-4 h-4" />להזמנה בוואטסאפ
      </a>
    </div>
  )
}

// Petit bandeau pour l'admin quand les commandes sont fermées au public
export function AdminTestBadge() {
  return (
    <p className="text-[11.5px] text-center font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5" dir="ltr">
      Orders are closed to the public — visible to you (admin) for testing
    </p>
  )
}
