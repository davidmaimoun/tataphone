'use client'
import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { categoryHref, subCategoryHref } from '@/lib/seo'
import Image from 'next/image'
import { Star, ShoppingCart, Check, Heart, Truck, RotateCcw, Shield, ChevronLeft, Info, ImageOff, Maximize2 } from 'lucide-react'
import ImageLightbox from '@/components/product/ImageLightbox'
import useCartStore from '@/stores/cartStore'
import useCartUiStore from '@/stores/cartUiStore'
import useWishlistStore from '@/stores/wishlistStore'
import useAuthStore from '@/stores/authStore'
import { colorToCss, isLight } from '@/utils/colorUtils'
import ProductImage from '@/components/product/ProductImage'
import toast from 'react-hot-toast'
import { track } from '@/lib/analytics'
import SubCategoryBadge from '@/components/product/SubCategoryBadge'

const isColorOpt = (n) => ['צבע', 'צבעים', 'color', 'colour'].includes(String(n || '').toLowerCase())

function ColorSwatch({ name, selected, onClick }) {
  const css = colorToCss(name)
  const light = isLight(css)
  return css ? (
    <button onClick={onClick} title={name} className="w-9 h-9 rounded-full transition-all hover:scale-110 flex-shrink-0"
      style={{ background: css, outline: selected ? '3px solid var(--primary)' : `2px solid ${light ? '#D1D5DB' : 'transparent'}`, outlineOffset: '2px', boxShadow: selected ? '0 0 0 1px var(--primary)' : 'none' }}>
      {selected && <Check className={`w-3.5 h-3.5 mx-auto ${light ? 'text-slate-700' : 'text-white'}`} strokeWidth={3} />}
    </button>
  ) : (
    <button onClick={onClick} className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border-2 transition-all ${selected ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300'}`}>{name}</button>
  )
}

// Image principale avec zoom au survol
function ZoomImage({ src, alt, onOpen }) {
  const [zoom, setZoom] = useState(false)
  const [pos, setPos] = useState({ x: 50, y: 50 })
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
  }
  return (
    <div className="group relative bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm cursor-zoom-in" style={{ height: 420 }}
      onMouseEnter={() => setZoom(true)} onMouseLeave={() => setZoom(false)} onMouseMove={onMove} onClick={onOpen}
      role="button" aria-label="הגדלת התמונה" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') onOpen?.() }}>
      <span className="absolute top-3 left-3 z-[1] w-9 h-9 rounded-full bg-white/90 shadow flex items-center justify-center text-slate-600 opacity-80 group-hover:opacity-100 transition-opacity pointer-events-none"><Maximize2 className="w-4 h-4" /></span>
      <img src={src} alt={alt} className="w-full h-full object-contain p-4 select-none pointer-events-none transition-transform duration-200 ease-out"
        style={{ transform: zoom ? 'scale(2)' : 'scale(1)', transformOrigin: `${pos.x}% ${pos.y}%` }} />
    </div>
  )
}

export default function ProductDetailClient({ product }) {
  const addItem = useCartStore(s => s.addItem)
  const openCart = useCartUiStore(s => s.openCart)
  const toggle = useWishlistStore(s => s.toggle)
  const liked = useWishlistStore(s => s.ids.includes(product._id))
  const user = useAuthStore(s => s.user)

  const {
    _id, name, nameEn, badges = [], brand, price, originalPrice, description, images = [],
    rating = 0, reviewCount = 0, stock = 0, category, isKosher,
    note = '', options = [], variants = [], colors = [], sizes = [],
  } = product

  const opts = useMemo(() => (Array.isArray(options) ? options.filter(o => o && o.name && (o.values || []).length) : []), [options])
  const vars = useMemo(() => (Array.isArray(variants) ? variants : []), [variants])
  const hasVariants = vars.length > 0 && opts.length > 0

  // Sélection courante { nomOption: valeur }
  const [sel, setSel] = useState(() => {
    const base = {}
    const src = vars[0]?.attributes || {}
    for (const o of opts) base[o.name] = src[o.name] ?? o.values[0]
    return base
  })

  const activeVariant = useMemo(() => {
    if (!hasVariants) return null
    return vars.find(v => opts.every(o => String(v.attributes?.[o.name] ?? '') === String(sel[o.name] ?? ''))) || null
  }, [hasVariants, vars, opts, sel])

  // En choisissant une valeur, on garde une variante valide
  const selectValue = (optName, val) => {
    const match = vars.find(v => String(v.attributes?.[optName]) === String(val) && opts.every(o => o.name === optName || String(v.attributes?.[o.name] ?? '') === String(sel[o.name] ?? '')))
      || vars.find(v => String(v.attributes?.[optName]) === String(val))
    if (match) setSel({ ...sel, ...match.attributes })
    else setSel({ ...sel, [optName]: val })
  }

  const curPrice = activeVariant?.price ?? price ?? 0
  const curOrig = (activeVariant?.originalPrice ?? originalPrice) || 0
  const curStock = activeVariant ? (activeVariant.stock ?? 0) : stock
  const discPct = curOrig > curPrice ? Math.round((1 - curPrice / curOrig) * 100) : 0

  // Galerie selon la variante choisie :
  //  - photos de la variante en tête (+ photos « générales » du produit, qui n'appartiennent à AUCUNE variante)
  //  - les photos des AUTRES variantes ne sont jamais montrées (sinon on verrait la mauvaise couleur)
  //  - variante sans photo, alors que d'autres variantes en ont → galerie vide → « תמונה לא זמינה »
  //  - si aucune variante n'a de photo, les photos du produit sont considérées comme générales
  const vImgsOf = v => [...(Array.isArray(v?.images) ? v.images : []), v?.image].filter(Boolean)
  const gallery = useMemo(() => {
    if (!activeVariant) return images
    const anyVariantImg = vars.some(v => vImgsOf(v).length)
    if (!anyVariantImg) return images
    // Dès qu'une couleur a ses propres photos, chaque couleur ne montre QUE les siennes
    // (les photos « du produit » peuvent être d'anciennes photos d'une autre couleur).
    const own = [...new Set(vImgsOf(activeVariant))]
    if (own.length) return own
    // Anciennes données : les photos de la 1re couleur (même מק"ט que le produit) étaient attachées au produit
    if (product.sku && String(activeVariant.sku).toLowerCase() === String(product.sku).toLowerCase()) {
      const owned = new Set(vars.flatMap(vImgsOf))
      return images.filter(u => u && !owned.has(u))
    }
    return []
  }, [activeVariant, images, vars, product.sku]) // eslint-disable-line react-hooks/exhaustive-deps
  const noVariantPhoto = !!activeVariant && gallery.length === 0
  const [mainImg, setMainImg] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  useEffect(() => { setMainImg(0) }, [activeVariant?.sku, gallery.length]) // eslint-disable-line

  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    try {
      const visited = JSON.parse(localStorage.getItem('visited') || '[]')
      localStorage.setItem('visited', JSON.stringify([_id, ...visited.filter(x => x !== _id)].slice(0, 20)))
    } catch {}
    track('product_view', { productId: _id, productName: product?.name })
  }, [_id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleAdd = () => {
    if (curStock <= 0) { toast.error('אזל מהמלאי'); return }
    addItem(product, qty, activeVariant ? {
      sku: activeVariant.sku, attributes: activeVariant.attributes,
      price: activeVariant.price, originalPrice: activeVariant.originalPrice,
      image: gallery[0] || '', stock: activeVariant.stock,
    } : null)
    openCart()
    toast.success('נוסף לסל! 🛒')
    setAdded(true); setTimeout(() => setAdded(false), 1600)
  }

  const showLegacyColors = !hasVariants && Array.isArray(colors) && colors.length > 0
  const showLegacySizes = !hasVariants && Array.isArray(sizes) && sizes.length > 0
  const [selColor, setSelColor] = useState(0)
  const [selSize, setSelSize] = useState(0)

  return (
    <div>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-2 text-[14px] text-slate-400">
        <Link href="/" className="hover:text-primary-600 transition-colors">ראשי</Link>
        <ChevronLeft className="w-3.5 h-3.5" />
        <Link href="/products" className="hover:text-primary-600 transition-colors">מוצרים</Link>
        {category && <><ChevronLeft className="w-3.5 h-3.5" /><Link href={categoryHref(category)} className="hover:text-primary-600 transition-colors">{category}</Link></>}
        {product.subCategory && <><ChevronLeft className="w-3.5 h-3.5 hidden sm:block" /><Link href={subCategoryHref(category, product.subCategory)} className="hidden sm:inline hover:text-primary-600 transition-colors whitespace-nowrap">{product.subCategory}</Link></>}
        <ChevronLeft className="w-3.5 h-3.5" />
        <span className="text-slate-700 font-medium truncate max-w-xs">{name}</span>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-2">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
          {/* Gallery */}
          <div>
            {gallery[mainImg]
              ? <ZoomImage src={gallery[mainImg]} alt={name} onOpen={() => setLightbox(true)} />
              : noVariantPhoto
                ? (
                  <div className="rounded-3xl border border-slate-100 shadow-sm bg-gradient-to-b from-slate-50 to-slate-100 flex flex-col items-center justify-center gap-3 text-center px-6" style={{ height: 420 }}>
                    <span className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center"><ImageOff className="w-8 h-8 text-slate-300" /></span>
                    <p className="text-[17px] font-bold text-slate-500">תמונה לא זמינה למוצר זה</p>
                    {activeVariant?.attributes && (
                      <p className="text-[14px] text-slate-400">{Object.entries(activeVariant.attributes).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p>
                    )}
                  </div>
                )
                : <div className="rounded-3xl overflow-hidden border border-slate-100 shadow-sm" style={{ height: 420 }}><ProductImage src="" label={name} brandSize={28} /></div>}
            {gallery.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto no-scrollbar">
                {gallery.map((img, i) => (
                  <button key={i} onClick={() => setMainImg(i)} className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 transition-all shrink-0 bg-slate-50 ${mainImg === i ? 'border-primary-500' : 'border-slate-200 hover:border-primary-300'}`}>
                    <Image src={img} alt="" fill sizes="64px" unoptimized className="object-contain p-1" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {lightbox && <ImageLightbox images={gallery.filter(Boolean)} index={Math.max(0, gallery.filter(Boolean).indexOf(gallery[mainImg]))} alt={name} onClose={() => setLightbox(false)} />}

          {/* Info */}
          <div className="flex flex-col">
            {/* מק"ט (celui de la variante choisie s'il existe) + marque, au-dessus du titre */}
            <div className="flex items-center justify-between gap-3 mb-2">
              <p className="text-[12px] font-bold text-primary-500 uppercase tracking-[0.14em]">{brand}</p>
              {(activeVariant?.sku || product.sku) && (
                <span className="text-[12.5px] text-slate-500 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                  מק״ט: <span dir="ltr" className="font-bold text-slate-700 tabular-nums">{activeVariant?.sku || product.sku}</span>
                </span>
              )}
            </div>
            <h1 className="font-bold text-slate-800 leading-snug text-[22px] sm:text-[26px]">
              {name}
              {/* Nom anglais sous le titre hébreu (dans le H1 : utile au SEO, plusieurs produits ont le même nom hébreu) */}
              {nameEn && <span dir="ltr" className="block text-[15px] sm:text-[17px] font-semibold text-slate-400 tracking-wide mt-1" style={{ textAlign: 'right' }}>{nameEn}</span>}
            </h1>
            {((Array.isArray(badges) && badges.length > 0) || product.subCategory) && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                <SubCategoryBadge sub={product.subCategory} category={category} />
                {badges.map(b => (
                  <span key={b} className="px-2.5 py-1 rounded-lg text-[12.5px] font-bold text-white" style={{ background: 'linear-gradient(90deg,#1D4ED8,#3B82F6)', boxShadow: '0 2px 6px rgba(29,78,216,.25)' }}>{b}</span>
                ))}
              </div>
            )}
            <div className="mb-4" />

            <div className="flex items-center gap-2 mb-5 flex-wrap">
              {/* Note : affichée seulement s'il y a des avis ; clic → onglet ביקורות */}
              {reviewCount > 0 && (
                <button type="button" className="flex items-center gap-2"
                  onClick={() => { window.dispatchEvent(new Event('open-reviews')); document.getElementById('product-tabs')?.scrollIntoView({ behavior: 'smooth' }) }}>
                  <span className="flex items-center gap-0.5">{[1, 2, 3, 4, 5].map(s => <Star key={s} className={`w-4 h-4 ${s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}`} />)}</span>
                  <span className="text-[14px] font-bold text-slate-700">{rating.toFixed(1)}</span>
                  <span className="text-[14px] text-slate-400 underline underline-offset-2">({reviewCount} ביקורות)</span>
                </button>
              )}
              {curStock > 0
                ? <span className="text-[12px] font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full flex items-center gap-1"><Check className="w-3 h-3" />במלאי</span>
                : <span className="text-[12px] font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">אזל מהמלאי</span>}
            </div>

            {/* Prix — style « étiquette retail » : ₪ et décimales en exposant, ancien prix barré au-dessus.
                key={curPrice} → l'animation se rejoue quand on change de variante. */}
            {(() => {
              const [pInt, pDec] = Number(curPrice || 0).toFixed(2).split('.')
              return (
                <div className="mb-5">
                  {curOrig > curPrice && (
                    <p className="text-[15px] text-slate-500 mb-1.5">במקום <span key={`o${curOrig}`} className="pd-strike">₪{curOrig.toLocaleString()}</span></p>
                  )}
                  <span key={curPrice} dir="ltr" className="pd-price price-num inline-flex items-start font-black" style={{ lineHeight: 0.85, letterSpacing: '-0.04em' }}>
                    <span className="text-[24px] sm:text-[28px] mt-1.5 mr-0.5">₪</span>
                    <span className="text-[56px] sm:text-[68px]">{Number(pInt).toLocaleString()}</span>
                    {pDec !== '00' && <span className="text-[22px] sm:text-[26px] mt-1.5">.{pDec}</span>}
                  </span>
                  {discPct > 0 && (
                    <div>
                      <span className="pd-save inline-flex items-center gap-2 mt-3 text-[14px] font-normal px-3.5 py-1.5 rounded-xl"
                        style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#B91C1C' }}>
                        🔥 חוסכים ₪{(curOrig - curPrice).toLocaleString()} · {discPct}%−
                      </span>
                    </div>
                  )}
                </div>
              )
            })()}

            {description && <p className="text-[15px] text-slate-600 leading-7 mb-5">{description}</p>}

            {/* Sélecteur de variantes */}
            {hasVariants && opts.map((o) => (
              <div key={o.name} className="mb-5">
                <p className="text-[14px] font-bold text-slate-700 mb-3">{o.name}: <span className="font-normal text-slate-500">{sel[o.name]}</span></p>
                <div className="flex gap-2.5 flex-wrap">
                  {o.values.map((val) => {
                    const selected = String(sel[o.name]) === String(val)
                    return isColorOpt(o.name)
                      ? <ColorSwatch key={val} name={val} selected={selected} onClick={() => selectValue(o.name, val)} />
                      : <button key={val} onClick={() => selectValue(o.name, val)} className={`px-4 py-2 rounded-xl text-[14px] font-semibold border-2 transition-all ${selected ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 bg-white text-slate-600 hover:border-primary-300'}`}>{val}</button>
                  })}
                </div>
              </div>
            ))}

            {/* Fallback ancien schéma */}
            {showLegacyColors && (
              <div className="mb-5">
                <p className="text-[14px] font-bold text-slate-700 mb-3">צבע: <span className="font-normal text-slate-500">{colors[selColor]}</span></p>
                <div className="flex gap-2.5 flex-wrap">{colors.map((color, i) => <ColorSwatch key={i} name={color} selected={selColor === i} onClick={() => setSelColor(i)} />)}</div>
              </div>
            )}
            {showLegacySizes && (
              <div className="mb-5">
                <p className="text-[14px] font-bold text-slate-700 mb-3">אחסון / מידה</p>
                <div className="flex gap-2 flex-wrap">
                  {sizes.map((size, i) => (
                    <button key={i} onClick={() => setSelSize(i)} className="px-4 py-2 rounded-xl text-[14px] font-semibold border-2 transition-all"
                      style={selSize === i ? { borderColor: 'var(--primary)', background: 'var(--primary-pale)', color: 'var(--primary-deep)' } : { borderColor: '#E2E8F0', background: 'white', color: '#64748B' }}>{size}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + Cart */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button onClick={() => setQty(q => Math.max(1, q - 1))} className="px-4 py-3 text-lg font-bold text-slate-600 hover:bg-slate-50">−</button>
                <span className="px-4 font-bold text-[15px] text-slate-800 min-w-[2.5rem] text-center">{qty}</span>
                <button onClick={() => setQty(q => q + 1)} className="px-4 py-3 text-lg font-bold text-slate-600 hover:bg-slate-50">+</button>
              </div>
              <button onClick={handleAdd} disabled={curStock <= 0} aria-label="הוסף לסל" className="pd-atc flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-[15px] text-white transition-all disabled:opacity-50"
                style={{ background: added ? 'linear-gradient(135deg,#059669,#10B981)' : 'linear-gradient(135deg,var(--primary),var(--primary-dark))' }}>
                {/* mobile : icône seule (pas la place pour le texte à côté de la quantité et du cœur) */}
                {added
                  ? <><Check className="w-6 h-6 sm:w-5 sm:h-5" strokeWidth={2.5} /><span className="hidden sm:inline">נוסף לסל!</span></>
                  : <><span className="pd-atc-icon inline-flex"><ShoppingCart className="w-6 h-6 sm:w-5 sm:h-5" /></span><span className="pd-atc-label hidden sm:inline">הוסף לסל</span></>}
              </button>
              <button onClick={() => toggle(_id, user)} className="w-12 h-12 rounded-xl border-2 flex items-center justify-center transition-all" style={{ borderColor: liked ? '#FCA5A5' : '#E2E8F0', background: liked ? '#FFF1F2' : 'white' }}>
                <Heart className={`w-5 h-5 ${liked ? 'fill-red-400 text-red-400' : 'text-slate-400'}`} />
              </button>
            </div>

            <div className="flex gap-2 flex-wrap">
              {[[Truck, 'משלוח חינם מ-₪500'], [RotateCcw, 'החזרה 14 יום'], [Shield, 'אחריות יצרן']].map(([Icon, label]) => (
                <div key={label} className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-500 bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl"><Icon className="w-3.5 h-3.5 text-primary-500" />{label}</div>
              ))}
            </div>

            {note && (
              <div className="mt-6 flex gap-3 p-4 rounded-2xl border border-primary-200" style={{ background: 'linear-gradient(135deg,var(--primary-pale),#FBF7F4)' }}>
                <div className="w-8 h-8 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0 mt-0.5"><Info className="w-4 h-4 text-primary-600" /></div>
                <div><p className="text-[12px] font-bold text-primary-600 uppercase tracking-wider mb-1">💡 כדאי לדעת</p><p className="text-[14px] text-slate-700 leading-relaxed">{note}</p></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}