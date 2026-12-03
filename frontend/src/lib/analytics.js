'use client'
/**
 * Suivi des statistiques (maison, sans cookie tiers, sans Google Analytics).
 * Les événements partent vers POST /api/analytics/event et sont lus dans l'admin → Analytics.
 *
 *   track('search', { q, results })
 *   track('product_view', { productId, productName })
 *   track('add_to_cart', { productId, productName, qty })
 *   track('begin_checkout', { value })
 *   (les pages vues sont envoyées automatiquement par <AnalyticsTracker/>)
 *
 * Visiteur = id anonyme gardé dans le navigateur ; visite (session) = coupée après 30 min sans activité.
 * Les visites de l'admin connecté ne sont pas comptées.
 */
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
const SESSION_MS = 30 * 60 * 1000

const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function isAdmin() {
  try { return JSON.parse(localStorage.getItem('tataphone-auth') || '{}')?.state?.user?.role === 'admin' } catch { return false }
}

function device() {
  const ua = navigator.userAgent || ''
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet'
  if (/Mobi|iPhone|Android/i.test(ua) || window.innerWidth < 640) return 'mobile'
  return 'desktop'
}

// Identifiants visiteur / visite. Renvoie aussi si c'est le début d'une visite (landing).
function ids() {
  let newVisitor = false
  let vid = localStorage.getItem('tp_vid')
  if (!vid) { vid = rid(); localStorage.setItem('tp_vid', vid); newVisitor = true }
  const now = Date.now()
  let s = null
  try { s = JSON.parse(localStorage.getItem('tp_sid') || 'null') } catch {}
  let landing = false
  if (!s || now - s.last > SESSION_MS) { s = { id: rid(), last: now }; landing = true }
  s.last = now
  localStorage.setItem('tp_sid', JSON.stringify(s))
  return { vid, sid: s.id, landing, newVisitor }
}

export function track(type, data = {}) {
  if (typeof window === 'undefined') return
  try {
    if (isAdmin() || window.location.pathname.startsWith('/admin')) return
    const { vid, sid, landing, newVisitor } = ids()
    const body = { type, vid, sid, path: window.location.pathname, device: device(), ...data }
    if (landing) {
      const p = new URLSearchParams(window.location.search)
      const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : ''
      Object.assign(body, {
        landing: true, newVisitor, ref,
        utm: p.get('utm_source') || (p.get('gclid') ? 'google' : p.get('fbclid') ? 'facebook' : ''),
      })
    }
    const json = JSON.stringify(body)
    const url = `${API}/analytics/event`
    // text/plain → pas de requête CORS préalable ; sendBeacon survit à un changement de page
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([json], { type: 'text/plain' }))) return
    fetch(url, { method: 'POST', body: json, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {})
  } catch {}
}
