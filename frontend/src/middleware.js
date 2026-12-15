import { NextResponse } from 'next/server'
import { productSlug } from '@/lib/seo'

// Anciennes URL produit (/products/<id> sans nom) → vraie redirection 308 vers /products/<nom-anglais>-<id>.
// (Dans la page, la redirection arrive après le début du rendu à cause de l'écran de chargement → simple
//  « meta refresh ». Ici, Google reçoit un vrai 308 et transfère le référencement.)
// Les URL déjà au bon format ne passent PAS par l'API : seul l'id nu déclenche une requête.
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export async function middleware(req) {
  const m = req.nextUrl.pathname.match(/^\/products\/([0-9a-f]{24})\/?$/i)
  if (!m) return NextResponse.next()
  try {
    const r = await fetch(`${API}/products/${m[1]}`)
    if (!r.ok) return NextResponse.next()
    const p = await r.json()
    const slug = productSlug({ ...p, _id: m[1] })
    if (slug === m[1]) return NextResponse.next()        // pas de nom exploitable → on garde l'id seul
    const url = req.nextUrl.clone()
    url.pathname = `/products/${slug}`
    return NextResponse.redirect(url, 308)
  } catch (e) {
    console.error("[middleware] product redirect failed:", e?.message)
    return NextResponse.next()
  }
}

export const config = { matcher: '/products/:path*' }
