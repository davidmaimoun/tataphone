import Link from 'next/link'
import { Flame, ArrowLeft } from 'lucide-react'
import PromoSmallTile, { resolveTile } from '@/components/ui/PromoSmallTile'
import ProductImage from '@/components/product/ProductImage'

// ════════════════════════════════════════════════════════════════════════════
//  Bloc promo « bento » : 1 grande tuile terracotta + 2 petites (כשר / משלוח חינם).
//  Remplace PromoBanners (photos Unsplash + promos inventées).
//  - Grande tuile : s'il y a des produits en promo → « עד X% הנחה » calculé + leurs photos.
//                   sinon → message général vers le catalogue. Jamais de fausse promo.
//  SERVER COMPONENT — reçoit saleProducts déjà chargés par la home.
// ════════════════════════════════════════════════════════════════════════════

const pct = (p) => (p.originalPrice > p.price ? Math.round((1 - p.price / p.originalPrice) * 100) : 0)

// Tuile image uploadée en admin (/admin/banner → « באנרים לקידום »)
function ImageTile({ tile, className = '', fallbackHref }) {
  return (
    <Link href={tile.link || fallbackHref} className={`pb-tile group relative overflow-hidden rounded-3xl bg-slate-100 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tile.image} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
    </Link>
  )
}

export default function PromoBento({ saleProducts = [], tiles = {} }) {
  const T = tiles || {}
  const onSale = saleProducts.filter(p => pct(p) > 0)
  const maxPct = onSale.reduce((m, p) => Math.max(m, pct(p)), 0)
  const hero = (onSale.length ? onSale : saleProducts).filter(p => p.images?.[0]).slice(0, 2)
  const hasSale = maxPct > 0
  const small = ['kosher', 'shipping'].map(key => ({ key, tile: resolveTile(key, T[key]) })).filter(x => !x.tile.hidden)
  // sans petites tuiles, la grande prend toute la largeur
  const gridCls = small.length ? 'grid-cols-2 lg:grid-cols-[1.5fr_1fr] lg:grid-rows-2 lg:h-[420px]' : 'grid-cols-2 lg:grid-cols-1 lg:h-[360px]'

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
      <div className={`promo-bento grid ${gridCls} gap-3 sm:gap-4`}>

        {/* ── Grande tuile (image admin si fournie, sinon design auto) ── */}
        {T.main?.image ? (
          <ImageTile tile={T.main} fallbackHref="/products?sale=true" className="col-span-2 lg:col-span-1 lg:row-span-2 aspect-[2/1] lg:aspect-auto" />
        ) : (
        <Link href={hasSale ? '/products?sale=true' : '/products'}
          className="pb-tile pb-main group relative col-span-2 lg:col-span-1 lg:row-span-2 overflow-hidden rounded-3xl p-6 sm:p-9 text-white min-h-[300px] flex flex-col justify-center"
          style={{ background: 'linear-gradient(135deg,#E8A882 0%,#CC785C 45%,#9D4B2E 100%)' }}>
          {/* motif léger */}
          <span className="absolute inset-0 opacity-[0.12] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1.2px,transparent 1.2px)', backgroundSize: '22px 22px' }} />
          <span className="absolute -left-24 -bottom-24 w-[380px] h-[380px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle,rgba(255,255,255,0.28),transparent 65%)' }} />

          <div className="relative z-[1] lg:max-w-[60%]">
            <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-sm text-[13px] font-semibold px-3.5 py-1.5 rounded-full">
              <Flame className="w-4 h-4" />{hasSale ? 'מבצעים חמים' : 'טאטעפון'}
            </span>
            <h3 className="font-black leading-[1.05] mt-4 mb-2 text-[28px] sm:text-[36px] lg:text-[38px] xl:text-[42px]">
              סמארטפונים כשרים<br />במחירים הכי טובים
            </h3>
            <p className="text-[15px] sm:text-[18px] text-white/85">
              {hasSale ? `עד ${maxPct}% הנחה — לזמן מוגבל` : 'סלולר, נגנים וטאבלטים — הכל כשר'}
            </p>
            <span className="inline-flex items-center gap-2 mt-5 bg-[#2B1D16] text-white font-semibold text-[15px] px-6 py-3 rounded-xl transition-transform group-hover:-translate-y-0.5">
              {hasSale ? 'לכל המבצעים' : 'לכל המוצרים'} <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </span>
          </div>

          {/* Produits en promo (vraies photos) */}
          {hero.length > 0 && (
            <div className="hidden lg:block absolute left-6 top-1/2 -translate-y-1/2 w-[42%] h-[85%] pointer-events-none">
              {hero.map((p, i) => (
                <div key={p._id}
                  className={`pb-prod absolute rounded-3xl bg-white/95 shadow-[0_25px_50px_rgba(60,20,5,0.35)] p-4 ${i === 0 ? 'w-[62%] h-[78%] left-[30%] top-[2%] rotate-[6deg]' : 'w-[52%] h-[62%] left-[2%] top-[34%] -rotate-[7deg]'}`}>
                  <ProductImage src={p.images[0]} alt={p.name} className="w-full h-full object-contain" />
                  {pct(p) > 0 && (
                    <span className="absolute -top-3 -right-3 text-[13px] font-bold text-white px-2.5 py-1 rounded-full shadow-md"
                      style={{ background: 'linear-gradient(135deg,#F87171,#DC2626 60%,#991B1B)' }}>−{pct(p)}%</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Link>
        )}

        {/* ── 2 petites tuiles : contenu libre (Admin > Banners > Promo tiles), masquables ── */}
        {small.map(({ key, tile }) => (
          <PromoSmallTile key={key} tile={tile}
            className={`${small.length === 1 ? 'col-span-2 lg:col-span-1 lg:row-span-2' : ''} ${tile.image ? 'aspect-[4/3] sm:aspect-auto sm:min-h-[180px]' : ''}`} />
        ))}
      </div>
    </div>
  )
}
