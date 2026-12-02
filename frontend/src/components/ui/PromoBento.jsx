import Link from 'next/link'
import { Flame, BadgeCheck, Truck, ArrowLeft } from 'lucide-react'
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

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
      <div className="promo-bento grid grid-cols-2 lg:grid-cols-[1.5fr_1fr] lg:grid-rows-2 gap-3 sm:gap-4 lg:h-[420px]">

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

        {/* ── Tuile כשר ── */}
        {T.kosher?.image ? (
          <ImageTile tile={T.kosher} fallbackHref="/products?isKosher=true" className="aspect-[4/3] sm:aspect-auto sm:min-h-[180px]" />
        ) : (
        <Link href="/products?isKosher=true"
          className="pb-tile group relative overflow-hidden rounded-3xl p-4 sm:p-7 flex items-center gap-5"
          style={{ background: 'linear-gradient(135deg,#D8F2E5,#B6E5CC)', color: '#064E3B' }}>
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-white text-[11px] sm:text-[12px] font-semibold px-2.5 sm:px-3 py-1 rounded-full" style={{ background: 'linear-gradient(135deg,#34D399,#059669)' }}>
              <BadgeCheck className="w-3.5 h-3.5" />כשרות מוסמכת
            </span>
            <h4 className="font-black text-[18px] sm:text-[28px] leading-[1.15] mt-3 mb-2">כל המכשירים<br />כשרים לכתחילה</h4>
            <span className="inline-flex items-center gap-1 font-semibold text-[13px] sm:text-[14px]">לכשרים <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" /></span>
          </div>
          <span className="pb-icon hidden sm:flex w-24 h-24 sm:w-28 sm:h-28 rounded-full items-center justify-center flex-shrink-0" style={{ background: 'rgba(16,185,129,0.18)' }}>
            <BadgeCheck className="w-12 h-12 sm:w-14 sm:h-14" style={{ color: '#047857' }} />
          </span>
        </Link>
        )}

        {/* ── Tuile משלוח חינם ── */}
        {T.shipping?.image ? (
          <ImageTile tile={T.shipping} fallbackHref="/products" className="aspect-[4/3] sm:aspect-auto sm:min-h-[180px]" />
        ) : (
        <Link href="/products"
          className="pb-tile group relative overflow-hidden rounded-3xl p-4 sm:p-7 flex items-center gap-5"
          style={{ background: 'linear-gradient(135deg,#FDF0D5,#F7D9A0)', color: '#6B4410' }}>
          <div className="flex-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-white text-[11px] sm:text-[12px] font-semibold px-2.5 sm:px-3 py-1 rounded-full" style={{ background: 'linear-gradient(135deg,#F7D774,#E2A93B 45%,#B7791F)' }}>
              <Truck className="w-3.5 h-3.5" />משלוח חינם
            </span>
            <h4 className="font-black text-[18px] sm:text-[28px] leading-[1.15] mt-3 mb-2">מעל ₪500<br />עד הבית</h4>
            <span className="inline-flex items-center gap-1 font-semibold text-[13px] sm:text-[14px]">להתחיל לקנות <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" /></span>
          </div>
          <span className="pb-icon pb-truck hidden sm:flex w-24 h-24 sm:w-28 sm:h-28 rounded-full items-center justify-center flex-shrink-0" style={{ background: 'rgba(226,169,59,0.22)' }}>
            <Truck className="w-12 h-12 sm:w-14 sm:h-14" style={{ color: '#B7791F' }} />
          </span>
        </Link>
        )}
      </div>
    </div>
  )
}
