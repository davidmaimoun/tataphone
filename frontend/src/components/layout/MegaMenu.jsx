'use client'
// Méga-menu « כל המחלקות » (PC) — style ASOS, version douce :
// colonnes de liens (catégories + sous-catégories avec nombre de produits, « קנו לפי », marques)
// + 2 grandes cartes : la campagne promo en cours (sinon « מבצעים חמים ») et « חדשים באתר ».
// Données chargées une seule fois (catalogue + promotions) puis gardées en mémoire.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Smartphone, Headphones, ShieldCheck, Star, Tag, Flame, Sparkles, Award, Percent, Tablet, LayoutGrid } from 'lucide-react'
import productService from '@/services/productService'
import { categoryHref, subCategoryHref } from '@/lib/seo'

let cache = null
// Exporté : aussi utilisé par le panneau au survol de la liste de l'accueil (DepartmentsPanel)
export async function loadMenuData() {
  if (cache) return cache
  const [products, promos] = await Promise.all([
    productService.getAllPaged({}, { revalidate: 300 }).catch(() => []),
    productService.getPromotions().catch(() => []),
  ])
  const campaign = (promos || []).find(p => p.kind === 'campaign' && (p.productCount || p.productIds?.length))
  const cats = {}, brands = {}, brandImg = {}, catBrandImg = {}, tileImg = {}, subImg = {}, catImg = {}
  const imgOf = (p) => p.images?.[0] || (p.variants || []).find(v => v.image || v.images?.[0])?.image || ''
  for (const p of products) {
    const c = p.category || 'אחר'
    cats[c] = cats[c] || { count: 0, subs: {}, brands: {}, isNew: 0, sale: 0, camp: 0, img: {} }
    const k = cats[c]
    k.count++
    if (p.subCategory) k.subs[p.subCategory] = (k.subs[p.subCategory] || 0) + 1
    const im0 = imgOf(p)
    if (im0) { catImg[c] = catImg[c] || im0; if (p.subCategory) subImg[c + '|' + p.subCategory] = subImg[c + '|' + p.subCategory] || im0 }
    const isSale = !!p.discount || p.originalPrice > (p.priceMin ?? p.price)
    // campagne : au niveau produit OU d'une variante (promo sur une couleur)
    const inCamp = campaign && (p.promoId === campaign._id || (p.variants || []).some(v => v.promoId === campaign._id))
    // nouveautés : de préférence un produit qui n'est pas déjà la photo de la carte promo
    if (p.isNew) { k.isNew++; if (im0 && !isSale && !inCamp) { k.img.new = k.img.new || im0; tileImg.new = tileImg.new || im0 } }
    if (isSale) { k.sale++; if (im0) { k.img.sale = k.img.sale || im0; tileImg.sale = tileImg.sale || im0 } }
    if (inCamp) { k.camp++; if (im0) { k.img.camp = k.img.camp || im0; tileImg.camp = tileImg.camp || im0 } }
    if (p.brand) {
      const b = p.brand.trim().toUpperCase()
      brands[b] = (brands[b] || 0) + 1
      k.brands[b] = (k.brands[b] || 0) + 1
      // Photo ronde par marque : la 1re photo produit trouvée (globale, et par catégorie)
      const im = imgOf(p)
      if (im) { brandImg[b] = brandImg[b] || im; catBrandImg[c + '|' + b] = catBrandImg[c + '|' + b] || im }
    }
  }
  // repli : un produit nouveau quelconque si aucun « nouveau hors promo » n'a de photo
  for (const p of products) {
    const k = cats[p.category || 'אחר'], im0 = imgOf(p)
    if (p.isNew && im0) { k.img.new = k.img.new || im0; tileImg.new = tileImg.new || im0 }
  }
  cache = { cats, brands: Object.entries(brands).sort((a, b) => b[1] - a[1]).map(([b]) => b), brandCount: brands, brandImg, catBrandImg, tileImg, subImg, catImg, campaign, total: products.length }
  return cache
}

export const CAT_ICON = { 'סלולר': Smartphone, 'נגנים': Headphones, 'טאבלטים': Tablet, 'אביזרים': ShieldCheck }
const subs = (c) => Object.entries(c?.subs || {}).sort((a, b) => b[1] - a[1])

// Ligne rubrique (catégorie / sous-catégorie) : photo produit ronde, sinon une belle icône
export function ThumbRow({ href, label, img, count, Icon = Tag }) {
  return (
    <Link href={href} className="mm-brand">
      <span className={`mm-brand-img ${img ? '' : 'is-icon'}`}>{img ? <img src={img} alt="" loading="lazy" /> : <Icon strokeWidth={1.5} />}</span>
      <span className="mm-brand-name">{label}</span>
      {count ? <small>{count}</small> : null}
    </Link>
  )
}

// Ligne marque style ASOS : photo produit dans un rond (sinon initiales), nom, nombre de produits
export function BrandRow({ href, name, img, count }) {
  return (
    <Link href={href} className="mm-brand">
      <span className="mm-brand-img">{img ? <img src={img} alt="" loading="lazy" /> : <span>{name.slice(0, 2)}</span>}</span>
      <bdi className="mm-brand-name">{name}</bdi>
      {count ? <small>{count}</small> : null}
    </Link>
  )
}

// Titre de rubrique (grand menu : sans icône)
function Sec({ children }) {
  return <p className="mm-sec mm-sec-plain">{children}</p>
}

// Visuel des grandes cartes : photo d'un produit fondue dans le dégradé (sinon icône)
export function TileArt({ img, Icon }) {
  return img
    ? <span className="mm-photo"><img src={img} alt="" loading="lazy" /></span>
    : <span className="mm-art"><Icon strokeWidth={1.3} /></span>
}

export default function MegaMenu({ onNavigate }) {
  const [d, setD] = useState(cache)
  useEffect(() => { if (!cache) loadMenuData().then(setD) }, [])
  const cats = d?.cats || {}
  const cell = cats['סלולר']
  const others = Object.keys(cats).filter(c => c !== 'סלולר' && c !== 'אביזרים' && c !== 'אחר')
  const acc = cats['אביזרים']
  const camp = d?.campaign
  const go = () => onNavigate?.()

  const discount = camp ? (camp.mode === 'percent' ? `${camp.value}%−` : `₪${camp.value}−`) : null

  return (
    <div className="mm" onClick={go}>
      <div className="mm-cols">
        {/* Colonne 1 : סלולר + autres catégories */}
        <div>
          <Sec>סלולר</Sec>
          {subs(cell).map(([s, n]) => <ThumbRow key={s} href={subCategoryHref('סלולר', s)} label={s} count={n} img={d.subImg['סלולר|' + s]} Icon={Smartphone} />)}
          <Link href={categoryHref('סלולר')} className="mm-lnk mm-more">לכל הסלולר ←</Link>
          {others.length > 0 && <>
            <Sec>נגנים וטאבלטים</Sec>
            {others.map(c => {
              const Icon = CAT_ICON[c] || LayoutGrid
              return <ThumbRow key={c} href={categoryHref(c)} label={c} count={cats[c].count} img={d.catImg[c]} Icon={Icon} />
            })}
          </>}
        </div>

        {/* Colonne 2 : אביזרים (si la catégorie existe) + קנו לפי */}
        <div>
          {acc && <>
            <Sec>אביזרים</Sec>
            {subs(acc).map(([s, n]) => <ThumbRow key={s} href={subCategoryHref('אביזרים', s)} label={s} count={n} img={d.subImg['אביזרים|' + s]} Icon={ShieldCheck} />)}
            <Link href={categoryHref('אביזרים')} className="mm-lnk mm-more">לכל האביזרים ←</Link>
          </>}
          <Sec>קנו לפי</Sec>
          <Link href="/products?sale=true" className="mm-pill mm-pill-hot"><Flame className="mm-lnk-ic" strokeWidth={1.8} />מבצעים חמים</Link>
          <Link href="/products?new=true" className="mm-pill mm-pill-new"><Sparkles className="mm-lnk-ic" strokeWidth={1.8} />חדשים באתר</Link>
          <Link href="/products?sort=-salesCount" className="mm-lnk mm-top"><Award className="mm-lnk-ic" strokeWidth={1.7} />הנמכרים ביותר</Link>
          <Link href="/products" className="mm-lnk mm-more">כל המוצרים{d?.total ? ` (${d.total})` : ''} ←</Link>
        </div>

        {/* Colonne 3 : marques */}
        <div>
          <Sec>מותגים</Sec>
          {(d?.brands || []).slice(0, 6).map(b => <BrandRow key={b} href={`/products?brand=${encodeURIComponent(b)}`} name={b} img={d.brandImg[b]} count={d.brandCount[b]} />)}
          {(d?.brands || []).length > 6 && <Link href="/products?openFilter=1" className="mm-lnk mm-more">לכל המותגים ({d.brands.length}) ←</Link>}
        </div>
      </div>

      {/* Grandes cartes : campagne en premier */}
      <div className="mm-tiles">
        {camp ? (
          <Link href={`/products?promo=${camp._id}`} className="mm-tile mm-t-promo">
            <TileArt img={d?.tileImg?.camp} Icon={Percent} />
            {discount && <span className="mm-badge" dir="ltr">{discount}</span>}
            <b>{camp.name}</b>
            <span>{(camp.productCount || camp.productIds?.length || 0)} מוצרים במבצע</span>
            <span className="mm-go">לכל המבצע ←</span>
          </Link>
        ) : (
          <Link href="/products?sale=true" className="mm-tile mm-t-promo">
            <TileArt img={d?.tileImg?.sale} Icon={Flame} />
            <b>מבצעים חמים</b><span>המחירים הכי טובים באתר</span><span className="mm-go">לכל המבצעים ←</span>
          </Link>
        )}
        <Link href="/products?new=true" className="mm-tile mm-t-new">
          <TileArt img={d?.tileImg?.new} Icon={Sparkles} />
          <b>חדשים באתר</b><span>המכשירים שהגיעו לאחרונה</span><span className="mm-go">לגלות ←</span>
        </Link>
      </div>
    </div>
  )
}
