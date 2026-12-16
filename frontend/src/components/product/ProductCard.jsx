import Link from 'next/link'
import Image from 'next/image'
import AddToCartButton from './AddToCartButton'
import WishlistHeart from './WishlistHeart'
import ProductImage from './ProductImage'
import { productHref } from '@/lib/seo'
import SubCategoryBadge from './SubCategoryBadge'
import { Flame } from 'lucide-react'

// SERVER COMPONENT — rendu côté serveur (SEO + perf).
// Seuls <AddToCartButton> et <WishlistHeart> sont des îlots client.
export default function ProductCard({ product, forceNew = false, rank = undefined, accent = false }) {
  const { _id, name, nameEn, brand, price, originalPrice, discount, images = [], isNew,
          priceMin, priceMax, hasVariants, badges = [], subCategory } = product
  // Prix d'affichage : si variantes à prix multiples → "à partir de" le moins cher
  const showFrom = hasVariants && priceMax > priceMin
  const displayPrice = (priceMin != null ? priceMin : price)
  const img = images[0]
  const discPct = discount && originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0
  const showNew = forceNew || isNew
  const showSale = discPct > 0 || !!discount
  const feature = Array.isArray(badges) ? badges[0] : null   // ex. « 2 סימים » (colonne Badges de l'Excel)

  return (
    <Link href={productHref(product)}
      className={`product-card flex flex-col h-full w-full overflow-hidden group ${accent ? (showSale ? 'is-sale' : showNew ? 'is-new' : '') : ''}`}>

      {/* Image */}
      <div className="relative flex-shrink-0 overflow-hidden bg-slate-50" style={{ height: 180 }}>
        {rank !== undefined && (
          <span className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-black text-white shadow-md"
            style={{ background: rank<=3 ? 'linear-gradient(135deg,var(--primary),var(--primary-deep))' : 'rgba(58,42,34,0.55)' }}>
            {rank}
          </span>
        )}
        <ProductImage src={img} alt={name} label={name} brandSize={18}
          className="w-full h-full object-contain p-3 group-hover:scale-110 transition-transform duration-500 ease-out" />

        {/* Ruban en coin (haut gauche) : caractéristique du produit, ex. « 2 סימים » */}
        {feature && (
          <div className="card-ribbon" aria-label={feature}><span>{feature}</span></div>
        )}

        {/* Badges à droite : חדש (vert) puis מבצע (rouge) en dessous */}
        {rank === undefined && (showNew || showSale) && (
          <div className="absolute top-2 right-2 flex flex-col items-end gap-1 z-10">
            {showNew && <span className="card-tag card-tag-new badge-new"><span className="badge-new-star">✦</span>חדש</span>}
            {showSale && <span className="card-tag card-tag-sale"><Flame className="card-tag-flame w-3 h-3" strokeWidth={2.2} />מבצע</span>}
          </div>
        )}

        {/* Wishlist heart — CLIENT island */}
        <WishlistHeart productId={_id} />
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 px-2.5 pt-2.5 pb-2.5">
        {/* Hauteurs FIXES (marque, titre) → toutes les cartes ont exactement la même taille. Pas de pastille כשר : tout le catalogue est כשר. */}
        <p className="h-[15px] text-[10px] font-bold text-primary-500 uppercase tracking-wide mb-0.5 truncate">{brand}</p>
        {/* Titre hébreu + nom anglais dessous (hauteur fixe dans les 2 cas → cartes alignées) */}
        {nameEn ? (
          <div className="product-card-titles mb-1">
            <p className="product-card-he text-[12px] sm:text-[13px] font-semibold text-slate-800">{name}</p>
            <p dir="ltr" className="product-card-en text-[11px] sm:text-[11.5px] font-semibold text-slate-400 tracking-wide" style={{ textAlign: 'right' }}>{nameEn}</p>
          </div>
        ) : (
          <p dir="ltr" className="product-card-title text-[12px] sm:text-[13px] font-semibold text-slate-800 mb-1"
             style={{ textAlign: 'right' }}>{name}</p>
        )}
        {/* Sous-catégorie : badge discret (hauteur fixe → cartes alignées) */}
        <div className="h-[22px] overflow-hidden">{subCategory && <SubCategoryBadge sub={subCategory} size="sm" />}</div>



        {/* Price + cart — always bottom */}
        <div className="mt-auto pt-2">
          {/* Prix : nouveau prix + ancien prix barré juste à côté (bien visible) */}
          <div className="h-12 flex flex-col justify-center">
            {showFrom && <span className="text-[10px] font-bold text-slate-400 leading-none mb-0.5">החל מ-</span>}
            <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
              <span className="card-price price-num w-fit text-[21px] sm:text-[23px]" style={{ lineHeight: 1 }}>₪{displayPrice?.toLocaleString()}</span>
              {originalPrice > displayPrice && (
                <span className="card-old-price price-num">₪{originalPrice?.toLocaleString()}</span>
              )}
            </div>
          </div>
          {/* Cart — CLIENT island */}
          <AddToCartButton product={product} />
        </div>
      </div>
    </Link>
  )
}