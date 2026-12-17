import Link from 'next/link'

// Bande de marques défilante (pleine largeur, sous la bannière).
// Marques = celles des produits en base (Admin > Categories > « Brand logos » pour les logos / masquer).
// Logo uploadé → image ; sinon le nom de la marque en lettres.
export default function BrandsStrip({ brands = [] }) {
  const list = brands.filter(b => !b.hidden && b.products > 0)
  if (!list.length) return null
  // assez d'éléments pour remplir l'écran, puis doublé pour une boucle sans saut
  let base = list
  while (base.length < 10) base = [...base, ...list]
  const row = [...base, ...base]
  return (
    // dir="ltr" : en RTL la bande partait dans le mauvais sens et finissait par se vider
    <section dir="ltr" className="brands-strip w-full border-y border-slate-100 bg-white overflow-hidden py-4" aria-label="המותגים שלנו">
      <div className="brands-marquee flex items-center w-max">
        {row.map((b, i) => (
          <Link key={i} href={`/search?q=${encodeURIComponent(b.name)}`} aria-hidden={i >= base.length || undefined}
            tabIndex={i >= base.length ? -1 : undefined} title={b.name}
            className="brand-item flex items-center justify-center h-12 flex-shrink-0">
            {b.logo
              ? <img src={b.logo} alt={b.name} className="max-h-10 max-w-[130px] w-auto object-contain" loading="lazy" />
              : <span className="text-[22px] sm:text-[26px] font-black text-slate-300 whitespace-nowrap tracking-wide select-none">{b.name}</span>}
          </Link>
        ))}
      </div>
    </section>
  )
}
