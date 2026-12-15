import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'

// POST /revalidate — vide le cache des pages (accueil, catégories, fiches, sitemap…) pour qu'elles
// affichent tout de suite les changements faits dans l'admin (import, produit, photos, bannières, réglages).
// Réservé à l'admin : le jeton envoyé est vérifié auprès de l'API (/auth/me).
// (Pas sous /api : sur le serveur, /api est envoyé au backend Flask.)
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const auth = req.headers.get('authorization') || ''
  if (!auth.startsWith('Bearer ')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  try {
    const r = await fetch(`${API}/auth/me`, { headers: { Authorization: auth }, cache: 'no-store' })
    const me = r.ok ? await r.json() : null
    if ((me?.user || me)?.role !== 'admin') return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  } catch {
    return NextResponse.json({ error: 'auth check failed' }, { status: 502 })
  }
  revalidatePath('/', 'layout')   // tout le site
  return NextResponse.json({ revalidated: true, at: new Date().toISOString() })
}
