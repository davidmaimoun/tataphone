import Link from 'next/link'

// ════════════════════════════════════════════════════════════════════════════
//  Bloc promo « bento » de l'accueil : 1 grande tuile + 2 petites, en IMAGES.
//  Images par défaut dans public/banner ; l'admin peut remplacer chaque image et son lien
//  (Admin › Banner › Promo tiles). Rien d'autre à régler.
//  SERVER COMPONENT.
// ════════════════════════════════════════════════════════════════════════════

export const BENTO_DEFAULTS = {
  main:     { image: '/banner/bento-promo.jpg',   link: '/products?sale=true' },
  kosher:   { image: '/banner/bento-nokia.jpg',   link: '/products?brand=NOKIA' },
  shipping: { image: '/banner/bento-escolls.jpg', link: '/products?brand=ESCOLLS' },
}
// Liens des anciennes tuiles texte (כשרות / משלוח חינם) : ignorés → lien par défaut
const OLD_LINKS = ['/products?isKosher=true', '/products']

export function resolveBentoTile(key, t = {}) {
  const d = BENTO_DEFAULTS[key]
  const link = t?.link && !(key !== 'main' && OLD_LINKS.includes(t.link)) ? t.link : d.link
  return { image: t?.image || d.image, link }
}

function Tile({ tile, className = '' }) {
  return (
    <Link href={tile.link} className={`pb-tile group relative block overflow-hidden rounded-3xl bg-[#111114] ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tile.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
    </Link>
  )
}

export default function PromoBento({ tiles = {} }) {
  const T = tiles || {}
  const main = resolveBentoTile('main', T.main)
  const a = resolveBentoTile('kosher', T.kosher)
  const b = resolveBentoTile('shipping', T.shipping)
  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
      <div className="promo-bento grid grid-cols-1 lg:grid-cols-[1fr_1.52fr] gap-3 sm:gap-4" dir="ltr">
        <Tile tile={main} className="aspect-[39/20] lg:aspect-auto lg:col-start-2 lg:row-start-1 lg:row-span-2" />
        <Tile tile={a} className="aspect-[110/41] lg:col-start-1 lg:row-start-1" />
        <Tile tile={b} className="aspect-[110/41] lg:col-start-1 lg:row-start-2" />
      </div>
    </div>
  )
}
