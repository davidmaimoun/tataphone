'use client'
import { useEffect, useState } from 'react'

// Compte à rebours jusqu'à la fin d'une promo (date ISO UTC venant de l'API).
// tone : glass (sur fond rouge) | dark | light
export default function Countdown({ end, tone = 'glass' }) {
  const target = new Date(end.endsWith?.('Z') ? end : `${end}Z`).getTime()
  const [now, setNow] = useState(null)       // null au rendu serveur → pas de différence d'hydratation
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  if (!target || Number.isNaN(target)) return null
  const left = Math.max(0, target - (now ?? target))
  const parts = [
    [Math.floor(left / 86400000), 'ימים'],
    [Math.floor(left / 3600000) % 24, 'שעות'],
    [Math.floor(left / 60000) % 60, 'דק׳'],
    [Math.floor(left / 1000) % 60, 'שנ׳'],
  ]
  return (
    <div className={`cd cd-${tone}`} aria-label="זמן שנותר למבצע">
      {parts.map(([v, l]) => (
        <span key={l}><b>{now === null ? '--' : String(v).padStart(2, '0')}</b><em>{l}</em></span>
      ))}
    </div>
  )
}
