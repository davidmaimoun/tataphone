'use client'
import { useState, useEffect, useMemo, useRef, createContext, useContext } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import EmptySearch from '@/components/common/EmptySearch'
import { SlidersHorizontal, X, ChevronDown, Search, Check, Flame, Sparkles, PackageCheck, ArrowUpDown } from 'lucide-react'
import productService from '@/services/productService'
import metaService from '@/services/metaService'
import ProductCard from '@/components/product/ProductCard'

// ════════════════════════════════════════════════════════════════════════════
//  Navigateur de produits — utilisé par « כל המוצרים » (/products) ET les pages catégorie (/c/<slug>).
//  Sur une page catégorie, la catégorie est verrouillée (props lockedCategory) et l'URL reste /c/<slug>?…
//  - Desktop : panneau de filtres à DROITE (sticky) — tri, slider de prix, catégories, marques.
//  - Mobile  : bouton « סינון ומיון » flottant (reste visible au scroll) → drawer avec le même panneau.
//  Les filtres vivent dans l'URL (?category=…&min_price=…) → partageables et compatibles « retour ».
// ════════════════════════════════════════════════════════════════════════════

const SORT_OPTIONS = [
  { value: 'default',     label: 'מומלץ' },
  { value: 'price_asc',   label: 'מחיר: מהנמוך לגבוה' },
  { value: 'price_desc',  label: 'מחיר: מהגבוה לנמוך' },
  { value: 'rating_desc', label: 'דירוג הגבוה ביותר' },
  { value: 'new',         label: 'החדשים ביותר' },
]

const priceOf = (p) => p.priceMin ?? p.price ?? 0
// Sélection multiple dans l'URL : ?brand=NOKIA,XIAOMI
const listOf = (v) => (v ? v.split(',').map(x => x.trim()).filter(Boolean) : [])
const toggleIn = (list, v) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v]).join(',')

// basePath : où vivent les filtres (/products ou /c/<slug>) ; locked : catégorie imposée par la page
const BrowseCtx = createContext({ basePath: '/products', locked: null })

// Le filtrage se fait côté client : on change juste l'URL (history API, synchronisée avec
// useSearchParams depuis Next 14.1) au lieu de router.push qui refaisait un aller-retour serveur (lent).
const go = (url) => { window.history.pushState(null, '', url); window.dispatchEvent(new Event('filters-change')) }

// Affichage optimiste : la case cochée s'affiche tout de suite (état local), puis l'URL et la grille suivent.
const OptCtx = createContext(null)                                          // état optimiste (lu par le panneau seulement)
const OptApiCtx = createContext({ setOpt: () => {}, latest: { current: null } })   // stable : ne re-rend pas la grille

function useFilterUrl({ live = true } = {}) {
  const realParams = useSearchParams()
  const opt = useContext(live ? OptCtx : OptApiCtx) // la grille (live=false) ne s'abonne pas à l'état optimiste
  const { setOpt, latest } = useContext(OptApiCtx)
  const searchParams = useMemo(() => (live && typeof opt === 'string' ? new URLSearchParams(opt) : realParams), [live, opt, realParams])
  const router = useRouter()
  const { basePath, locked } = useContext(BrowseCtx)
  const nav = (url) => {
    const qs = url.includes('?') ? url.split('?')[1] : ''
    latest.current = qs; setOpt(qs)                         // 1) l'UI des filtres se met à jour immédiatement
    setTimeout(() => go(url), 0)                            // 2) puis l'URL / la grille, au rendu suivant
  }
  const update = (changes) => {
    // base = dernier état demandé (même si React n'a pas encore re-rendu : double-clic rapide)
    const next = new URLSearchParams(live && latest.current !== null ? latest.current : searchParams.toString())
    if (typeof changes === 'function') changes = changes(next)   // changements calculés sur l'état le plus récent
    Object.entries(changes).forEach(([k, v]) => { if (v) next.set(k, v); else next.delete(k) })
    const qs = next.toString()
    nav(qs ? `${basePath}?${qs}` : basePath)
  }
  return { searchParams, router, update, basePath, locked, go: nav }
}

// ── Slider de prix à 2 poignées (2 <input type=range> superposés) ──
function PriceSlider({ bounds, value, onCommit }) {
  const [lo, setLo] = useState(value[0])
  const [hi, setHi] = useState(value[1])
  useEffect(() => { setLo(value[0]); setHi(value[1]) }, [value[0], value[1]])   // eslint-disable-line react-hooks/exhaustive-deps

  const span = Math.max(1, bounds.max - bounds.min)
  const pct = (v) => ((v - bounds.min) / span) * 100
  const step = span > 2000 ? 10 : 1
  const commit = () => onCommit(lo, hi)

  return (
    <div>
      <div className="flex items-center justify-between mb-3 text-[13px] font-semibold text-slate-700" dir="ltr">
        <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">₪{lo.toLocaleString()}</span>
        <span className="text-slate-300">—</span>
        <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">₪{hi.toLocaleString()}</span>
      </div>
      <div className="range-dual" dir="ltr">
        <div className="range-track" />
        <div className="range-fill" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input type="range" min={bounds.min} max={bounds.max} step={step} value={lo} aria-label="מחיר מינימלי"
          onChange={e => setLo(Math.min(Number(e.target.value), hi - step))}
          onPointerUp={commit} onKeyUp={commit} onTouchEnd={commit} />
        <input type="range" min={bounds.min} max={bounds.max} step={step} value={hi} aria-label="מחיר מקסימלי"
          onChange={e => setHi(Math.max(Number(e.target.value), lo + step))}
          onPointerUp={commit} onKeyUp={commit} onTouchEnd={commit} />
      </div>
    </div>
  )
}

// ── Liste à cocher (catégories / marques) ──
function CheckList({ items, selected = [], onPick, max = 8 }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, max)
  return (
    <div className="space-y-0.5">
      {shown.map(({ name, count }) => {
        const on = selected.includes(name)
        return (
          <button key={name} onClick={() => onPick(name)}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-[14px] text-right transition-colors ${on ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>
            <span className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${on ? 'border-transparent text-white' : 'border-slate-300 bg-white'}`}
              style={on ? { background: 'linear-gradient(135deg,var(--primary),var(--primary-deep))' } : undefined}>
              {on && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>
            <span className="flex-1 truncate">{name}</span>
            <span className="text-[12px] text-slate-400">{count}</span>
          </button>
        )
      })}
      {items.length > max && (
        <button onClick={() => setAll(v => !v)} className="text-[13px] font-semibold text-primary-600 hover:text-primary-700 px-2 pt-1">
          {all ? 'הצג פחות' : `הצג עוד (${items.length - max})`}
        </button>
      )}
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div className="py-4 border-b border-slate-100 last:border-b-0">
      {title && <p className="text-[13px] font-bold text-slate-800 mb-2.5">{title}</p>}
      {children}
    </div>
  )
}

// ── Le panneau de filtres (utilisé par la sidebar desktop ET le drawer mobile) ──
function FilterPanel({ products, categories, brands, bounds }) {
  const { searchParams, router, update, basePath, locked, go } = useFilterUrl()
  const cats     = locked ? [locked] : listOf(searchParams.get('category'))
  const subs     = listOf(searchParams.get('sub'))
  const brandsSel = listOf(searchParams.get('brand'))
  const sale     = searchParams.get('sale') === 'true'
  const isNew    = searchParams.get('new') === 'true'
  const inStock  = searchParams.get('inStock') === 'true'
  const minP = Number(searchParams.get('min_price')) || bounds.min
  const maxP = Number(searchParams.get('max_price')) || bounds.max

  // Comptes par catégorie / marque (sur tout le catalogue)
  const countBy = (key) => {
    const m = {}
    products.forEach(p => { const v = p[key]; if (v) m[v] = (m[v] || 0) + 1 })
    return m
  }
  const catCounts = useMemo(() => countBy('category'), [products])   // eslint-disable-line react-hooks/exhaustive-deps
  const brandCounts = useMemo(() => countBy('brand'), [products])    // eslint-disable-line react-hooks/exhaustive-deps
  // Sous-catégories : celles de la catégorie choisie (ou toutes)
  const subCounts = useMemo(() => {
    const m = {}
    products.forEach(p => { const v = p.subCategory; if (v && (!cats.length || cats.includes(p.category))) m[v] = (m[v] || 0) + 1 })
    return m
  }, [products, searchParams.get('category')]) // eslint-disable-line react-hooks/exhaustive-deps
  const subItems = Object.entries(subCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
  const toItems = (names, counts) => [...new Set([...names, ...Object.keys(counts)])]
    .filter(n => counts[n]).map(n => ({ name: n, count: counts[n] })).sort((a, b) => b.count - a.count)
  const catItems = useMemo(() => toItems(categories, catCounts), [categories, catCounts])   // eslint-disable-line react-hooks/exhaustive-deps
  const brandItems = useMemo(() => toItems(brands, brandCounts), [brands, brandCounts])     // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (key) => update(c => ({ [key]: c.get(key) === 'true' ? '' : 'true' }))
  const hasAny = [!locked && cats.length, subs.length, brandsSel.length, sale, isNew, inStock, searchParams.get('min_price'), searchParams.get('max_price')].some(Boolean)

  return (
    <div>
      {/* Prix */}
      {bounds.max > bounds.min && (
        <Section title="מחיר">
          <PriceSlider bounds={bounds} value={[Math.max(bounds.min, minP), Math.min(bounds.max, maxP)]}
            onCommit={(lo, hi) => update({ min_price: lo > bounds.min ? String(lo) : '', max_price: hi < bounds.max ? String(hi) : '' })} />
        </Section>
      )}

      {/* Rapides */}
      <Section title="הצג">
        <div className="flex flex-wrap gap-2">
          {[['sale', sale, Flame, 'מבצעים'], ['new', isNew, Sparkles, 'חדשים'], ['inStock', inStock, PackageCheck, 'במלאי']].map(([k, on, Ic, l]) => (
            <button key={k} onClick={() => toggle(k, on)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold border transition-all ${on ? 'text-white border-transparent' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'}`}
              style={on ? { background: 'linear-gradient(135deg,var(--primary),var(--primary-deep))' } : undefined}>
              <Ic className="w-4 h-4" strokeWidth={1.8} />{l}
            </button>
          ))}
        </div>
      </Section>

      {!locked && catItems.length > 0 && (
        <Section title="קטגוריה"><CheckList items={catItems} selected={cats} onPick={(v) => update(c => ({ category: toggleIn(listOf(c.get('category')), v), sub: '' }))} /></Section>
      )}
      {subItems.length > 1 && (
        <Section title="סוג"><CheckList items={subItems} selected={subs} onPick={(v) => update(c => ({ sub: toggleIn(listOf(c.get('sub')), v) }))} /></Section>
      )}
      {brandItems.length > 0 && (
        <Section title="מותג"><CheckList items={brandItems} selected={brandsSel} onPick={(v) => update(c => ({ brand: toggleIn(listOf(c.get('brand')), v) }))} max={6} /></Section>
      )}

      {hasAny && (
        <button onClick={() => go(basePath)}
          className="w-full mt-4 py-2.5 rounded-xl text-[14px] font-semibold text-red-500 bg-red-50 border border-red-100 hover:bg-red-100 transition-colors flex items-center justify-center gap-1.5">
          <X className="w-4 h-4" />נקה את כל הסינונים
        </button>
      )}
    </div>
  )
}

const isSale = (p) => !!p.discount || (p.originalPrice > p.price)

function ProductsInner({ initialProducts, heading }) {
  const { searchParams, router, update, basePath, locked, go } = useFilterUrl({ live: false })
  const [products, setProducts] = useState(initialProducts || [])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(!initialProducts)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [mSortOpen, setMSortOpen] = useState(false)   // mobile : feuille de tri
  // Petit loader visuel à chaque changement de filtre (le calcul est instantané, mais l'utilisateur voit que ça bouge)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let t
    const on = () => { setBusy(true); clearTimeout(t); t = setTimeout(() => setBusy(false), 380) }
    window.addEventListener('filters-change', on)
    return () => { window.removeEventListener('filters-change', on); clearTimeout(t) }
  }, [])
  const sortRef = useRef(null)
  useEffect(() => {
    if (!sortOpen) return
    const close = (e) => { if (!sortRef.current?.contains(e.target)) setSortOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setSortOpen(false) }
    document.addEventListener('mousedown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [sortOpen])
  const [showFab, setShowFab] = useState(false)
  const inlineBtnRef = useRef(null)

  const sort      = searchParams.get('sort') || 'default'
  const catList   = locked ? [locked] : listOf(searchParams.get('category'))
  const subList   = listOf(searchParams.get('sub'))
  const promo     = searchParams.get('promo') || ''
  const brandList = listOf(searchParams.get('brand'))
  const category  = catList.join(','), sub = subList.join(','), brand = brandList.join(',')
  const sale      = searchParams.get('sale') === 'true'
  const isNew     = searchParams.get('new') === 'true'
  const isKosher  = searchParams.get('isKosher') === 'true' || searchParams.get('kosher') === 'yes'
  const inStock   = searchParams.get('inStock') === 'true'
  const query     = searchParams.get('q') || ''
  const minPrice  = parseFloat(searchParams.get('min_price')) || 0
  const maxPrice  = parseFloat(searchParams.get('max_price')) || Infinity
  // Nom de la campagne quand on arrive depuis l'accueil (?promo=<id>)
  const [promoName, setPromoName] = useState('')
  useEffect(() => {
    if (!promo) { setPromoName(''); return }
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/promotions/`).then(r => r.json())
      .then(list => setPromoName((Array.isArray(list) ? list : []).find(c => c._id === promo)?.name || '')).catch(() => {})
  }, [promo])
  const activeCount = (locked ? 0 : catList.length) + subList.length + brandList.length + [promo, sale, isNew, inStock, searchParams.get('min_price') || searchParams.get('max_price')].filter(Boolean).length

  // Badges des filtres actifs (un × pour retirer chacun)
  const chips = [
    ...(locked ? [] : catList).map(v => ({ k: 'c' + v, label: v, off: () => update({ category: toggleIn(catList, v), sub: '' }) })),
    ...subList.map(v => ({ k: 's' + v, label: v, off: () => update({ sub: toggleIn(subList, v) }) })),
    ...brandList.map(v => ({ k: 'b' + v, label: v, off: () => update({ brand: toggleIn(brandList, v) }) })),
    promo && { k: 'promo', label: promoName || 'מבצע', off: () => update({ promo: '' }) },
    sale && { k: 'sale', label: 'מבצעים', off: () => update({ sale: '' }) },
    isNew && { k: 'new', label: 'חדשים', off: () => update({ new: '' }) },
    inStock && { k: 'stock', label: 'במלאי', off: () => update({ inStock: '' }) },
    (searchParams.get('min_price') || searchParams.get('max_price')) && {
      k: 'price', label: `₪${searchParams.get('min_price') || 0} – ₪${searchParams.get('max_price') || '∞'}`, ltr: true,
      off: () => update({ min_price: '', max_price: '' }) },
  ].filter(Boolean)
  const clearAll = () => go(query ? `${basePath}?q=${encodeURIComponent(query)}` : basePath)
  const sortLabel = (SORT_OPTIONS.find(o => o.value === sort) || SORT_OPTIONS[0]).label

  // Ouvre le drawer si ?openFilter=1
  useEffect(() => {
    if (searchParams.get('openFilter') === '1') {
      setDrawerOpen(true)
      const next = new URLSearchParams(searchParams.toString())
      next.delete('openFilter')
      router.replace(`${basePath}?${next.toString()}`)
    }
  }, [searchParams, router]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // L'API limite à 48 produits par page → on charge toutes les pages
    // Page catégorie : les produits arrivent déjà du serveur (HTML complet pour Google)
    if (!initialProducts) productService.getAllPaged({}, { revalidate: 60 }).then(setProducts).catch(() => {}).finally(() => setLoading(false))
    metaService.get('categories').then(setCategories).catch(() => {})
    metaService.get('brands').then(setBrands).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Mobile : le bouton flottant apparaît quand le bouton du haut sort de l'écran
  useEffect(() => {
    const el = inlineBtnRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setShowFab(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Bloque le scroll de la page quand le drawer est ouvert
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  const bounds = useMemo(() => {
    const prices = products.map(priceOf).filter(v => v > 0)
    if (!prices.length) return { min: 0, max: 0 }
    return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) }
  }, [products])

  const filtered = useMemo(() => {
    let list = [...products]
    if (query) {
      const words = query.toLowerCase().split(/\s+/).filter(Boolean)
      list = list.filter(p => { const t = `${p.name} ${p.nameEn || ''} ${p.brand} ${p.description} ${p.sku} ${(p.variants || []).map(v => v.sku).join(' ')}`.toLowerCase(); return words.every(w => t.includes(w)) })
    }
    if (catList.length) list = list.filter(p => catList.includes(p.category))
    if (subList.length) list = list.filter(p => subList.includes(p.subCategory))
    if (promo) list = list.filter(p => p.promoId === promo)
    if (brandList.length) list = list.filter(p => brandList.map(b => b.toLowerCase()).includes(String(p.brand || '').toLowerCase()))
    if (sale) list = list.filter(p => p.originalPrice > p.price)
    if (isNew) list = list.filter(p => p.isNew)
    if (isKosher) list = list.filter(p => p.isKosher !== false)
    if (inStock) list = list.filter(p => (p.stock ?? 0) > 0)
    list = list.filter(p => priceOf(p) >= minPrice && priceOf(p) <= maxPrice)
    switch (sort) {
      case 'price_asc':   list.sort((a, b) => priceOf(a) - priceOf(b)); break
      case 'price_desc':  list.sort((a, b) => priceOf(b) - priceOf(a)); break
      case 'rating_desc': list.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break
      case 'new':         list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)); break
      // Tri « מומלץ » : les produits en promo toujours en premier (ordre d'origine conservé ensuite)
      default:            list.sort((a, b) => isSale(b) - isSale(a))
    }
    return list
  }, [products, query, category, sub, promo, brand, sale, isNew, isKosher, inStock, minPrice, maxPrice, sort]) // eslint-disable-line react-hooks/exhaustive-deps

  const panel = <FilterPanel products={products} categories={categories} brands={brands} bounds={bounds} />
  const title = query ? `תוצאות עבור "${query}"` : (promo ? (promoName || 'מבצע') : (subList.join(' · ') || (locked ? heading?.h1 : catList.join(' · ')) || 'כל המוצרים'))

  return (
    <div className={locked ? '' : 'max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-8 mt-2 sm:mt-4'}>
      {/* En-tête : titre + nombre de produits sur une seule ligne */}
      <div className="flex items-center gap-3 mb-5 min-w-0">
        <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{ background: 'linear-gradient(180deg,#E8A882,#CC785C,#9D4B2E)' }} />
        <div className="min-w-0">
          <h1 className="min-w-0 flex items-baseline flex-wrap sm:flex-nowrap gap-x-3 sm:whitespace-nowrap">
            <span className="font-bold text-2xl sm:text-3xl text-slate-900 sm:truncate">{title}</span>
            <span className="flex-shrink-0 text-[14px] font-medium text-slate-400">{loading ? '…' : `${filtered.length} מוצרים`}</span>
          </h1>
          {/* Sous-titre de la catégorie : une seule ligne (coupée si trop longue, texte complet au survol) */}
          {heading?.intro && <p className="text-[14px] text-slate-500 mt-1 leading-relaxed sm:truncate" title={heading.intro}>{heading.intro}</p>}
        </div>
      </div>

      {/* Barre d'outils : מיון + סינון, puis les badges des filtres actifs */}
      <div ref={inlineBtnRef} className="flex flex-wrap items-center gap-2 mb-6">
        {/* PC : boutons מיון / סינון ici ; mobile : barre fixe en bas de l'écran */}
        <div className="relative hidden lg:block" ref={sortRef}>
          <button onClick={() => setSortOpen(o => !o)} aria-expanded={sortOpen}
            className={`tool-btn ${sort !== 'default' || sortOpen ? 'is-active' : ''}`}>
            <span>{sort !== 'default' ? sortLabel : 'מיון'}</span>
            <ArrowUpDown className="tool-ic w-4 h-4" strokeWidth={1.8} />
          </button>
          <div className={`sort-menu ${sortOpen ? 'is-open' : ''}`} role="listbox">
            {SORT_OPTIONS.map(o => (
              <button key={o.value} role="option" aria-selected={sort === o.value}
                onClick={() => { update({ sort: o.value === 'default' ? '' : o.value }); setSortOpen(false) }}
                className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-[14px] text-right transition-colors ${sort === o.value ? 'font-bold text-slate-900 bg-slate-50' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
                {o.label}{sort === o.value && <Check className="w-4 h-4" style={{ color: 'var(--primary)' }} />}
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => setDrawerOpen(true)} className={`tool-btn !hidden lg:!inline-flex ${activeCount ? 'is-active' : ''}`}>
          <span>סינון</span>
          {activeCount > 0 && <span className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold text-white flex items-center justify-center" style={{ background: 'var(--primary)' }}>{activeCount}</span>}
          <SlidersHorizontal className="tool-ic w-4 h-4" strokeWidth={1.8} />
        </button>

        {query && (
          <span className="filter-chip"><Search className="w-3.5 h-3.5 text-slate-400" />{query}
            <button onClick={() => update({ q: '' })} aria-label="הסר"><X className="w-4 h-4" /></button></span>
        )}
        {chips.map(c => (
          <span key={c.k} className="filter-chip"><span dir={c.ltr ? 'ltr' : undefined}>{c.label}</span>
            <button onClick={c.off} aria-label={`הסר ${c.label}`}><X className="w-4 h-4" /></button></span>
        ))}
        {chips.length > 1 && (
          <button onClick={clearAll} className="text-[13px] font-semibold text-slate-500 underline underline-offset-4 hover:text-slate-900 px-2">נקה הכל</button>
        )}
      </div>

      {loading ? (
        <div className="products-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">{Array.from({ length: 10 }).map((_, i) => <div key={i} className="bg-white/60 rounded-2xl animate-pulse" style={{ height: 300 }} />)}</div>
      ) : filtered.length === 0 ? (
        <EmptySearch title="לא נמצאו מוצרים" text="נסו להסיר חלק מהסינונים"><button onClick={() => go(basePath)} className="btn btn-primary mt-5 px-8">הצג הכל</button></EmptySearch>
      ) : (
        <div className={`products-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 items-stretch grid-fade ${busy ? 'is-busy' : ''}`}>{filtered.map((p) => <ProductCard key={p._id} product={p} accent />)}</div>
      )}

      {/* Mobile : barre fixe en bas « מיון | סינון » (toujours visible, comme l'appli ASOS) */}
      <div className={`m-filterbar lg:hidden ${drawerOpen || mSortOpen ? 'is-hidden' : ''}`}>
        <button onClick={() => setMSortOpen(true)}><ArrowUpDown className="w-[18px] h-[18px]" strokeWidth={1.9} />{sort !== 'default' ? sortLabel : 'מיון'}</button>
        <span className="m-filterbar-sep" aria-hidden />
        <button onClick={() => setDrawerOpen(true)}><SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.9} />סינון
          {activeCount > 0 && <span className="m-filterbar-count">{activeCount}</span>}</button>
      </div>

      {/* Mobile : feuille de tri (monte du bas) */}
      <div className={`lg:hidden fixed inset-0 z-[220] ${mSortOpen ? 'visible' : 'invisible'}`}>
        <div className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${mSortOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setMSortOpen(false)} />
        <div className={`absolute inset-x-0 bottom-0 bg-white rounded-t-3xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-transform duration-300 ${mSortOpen ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-4" />
          <p className="text-[18px] font-semibold text-slate-900 mb-2">מיון לפי</p>
          {SORT_OPTIONS.map(o => (
            <button key={o.value} onClick={() => { update({ sort: o.value === 'default' ? '' : o.value }); setMSortOpen(false) }}
              className={`w-full flex items-center justify-between py-3.5 border-b border-slate-100 last:border-0 text-[16px] ${sort === o.value ? 'font-semibold text-slate-900' : 'text-slate-600'}`}>
              {o.label}{sort === o.value && <Check className="w-5 h-5" style={{ color: 'var(--primary)' }} />}
            </button>
          ))}
        </div>
      </div>

      {/* Drawer de filtres (PC + mobile) : côté droit, toute la hauteur, au-dessus de la navbar (z-100) */}
      <div className={`fixed inset-0 z-[220] ${drawerOpen ? 'visible' : 'invisible'}`} aria-hidden={!drawerOpen || undefined}>
        <div className={`absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${drawerOpen ? 'opacity-100' : 'opacity-0'}`} onClick={() => setDrawerOpen(false)} />
        <div className={`absolute right-0 top-0 h-full w-[80vw] max-w-[400px] bg-white shadow-2xl flex flex-col transition-transform duration-[400ms] ease-[cubic-bezier(.2,.8,.2,1)] ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2"><SlidersHorizontal className="w-5 h-5 text-primary-600" />סינון</h3>
              {activeCount > 0 && (
                <button onClick={clearAll} className="flt-clear-top"><X className="w-3.5 h-3.5" />נקה הכל</button>
              )}
            </div>
            <div className="flex items-center">
              <button onClick={() => setDrawerOpen(false)} aria-label="סגור" className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
          </div>
          <div className={`flt-progress ${busy ? 'on' : ''}`} />
          <div className="flex-1 overflow-y-auto px-5 pb-4">{panel}</div>
          <div className="p-4 border-t border-slate-100" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
            <button onClick={() => setDrawerOpen(false)} className="btn btn-primary btn-shine w-full py-3 text-[15px] justify-center">
              {busy ? <span className="flt-spin" aria-label="טוען" /> : <>הצג {filtered.length} מוצרים</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function OptProvider({ children }) {
  const [opt, setOptState] = useState(null)
  const latest = useRef(null)
  const api = useMemo(() => ({
    latest,
    setOpt: (v) => setOptState(prev => { const n = typeof v === 'function' ? v(prev) : v; latest.current = n; return n }),
  }), [])
  const { setOpt } = api
  const real = useSearchParams().toString()
  // L'URL a rattrapé l'état optimiste → on repasse sur l'URL ; retour arrière → on oublie l'état optimiste
  useEffect(() => { setOpt(o => (o === null || o === real ? null : o)) }, [real])
  useEffect(() => { const pop = () => { latest.current = null; setOptState(null) }; window.addEventListener('popstate', pop); return () => window.removeEventListener('popstate', pop) }, [])
  return <OptApiCtx.Provider value={api}><OptCtx.Provider value={opt}>{children}</OptCtx.Provider></OptApiCtx.Provider>
}

export default function ProductsBrowser({ basePath = '/products', lockedCategory = null, initialProducts = null, heading = null }) {
  return (
    <BrowseCtx.Provider value={{ basePath, locked: lockedCategory }}>
      <OptProvider><ProductsInner initialProducts={initialProducts} heading={heading} /></OptProvider>
    </BrowseCtx.Provider>
  )
}
