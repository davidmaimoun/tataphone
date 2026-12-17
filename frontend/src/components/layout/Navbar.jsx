'use client'
import { useState, useRef, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { ShoppingCart, Heart, User, LogOut, Package, ChevronDown, Menu, X, MessageCircle, LayoutGrid, Flame } from 'lucide-react'
import useCartStore from '@/stores/cartStore'
import useCartUiStore from '@/stores/cartUiStore'
import useAuthStore from '@/stores/authStore'
import useWishlistStore from '@/stores/wishlistStore'
import useDeptMenuStore from '@/stores/deptMenuStore'
import { motion, AnimatePresence } from 'framer-motion'
import SearchBar, { MobileSearch } from '@/components/layout/SearchBar'
import DepartmentsPanel from '@/components/layout/DepartmentsPanel'
import MegaMenu from '@/components/layout/MegaMenu'
import MobileDeptMenu from '@/components/layout/MobileDeptMenu'
import { DEPTS, NAV2 } from '@/components/layout/departments'
import { justScrolled } from '@/lib/scrollGuard'

// DEPTS / NAV2 : voir departments.js (partagés avec DepartmentsPanel)
export { DEPTS } from '@/components/layout/departments'
const INK = '#2A1C16'

function QuerySync({ onChange }) {
  const sp = useSearchParams()
  useEffect(() => { onChange(sp?.toString() || '') }, [sp, onChange])
  return null
}

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const isHome = pathname === '/'
  // Lien actif (souligné) : chemin + ?sale=true lu via QuerySync (useSearchParams dans un Suspense)
  const [qs, setQs] = useState('')
  const act = (href) => {
    const [path, q = ''] = href.split('?')
    const sale = new URLSearchParams(qs).get('sale') === 'true'
    if (path === '/products') return pathname === '/products' && (q.includes('sale=true') ? sale : !sale) ? 'nav-active' : ''
    return pathname === path || pathname?.startsWith(path + '/') ? 'nav-active' : ''
  }
  const homeDeptOpen = useDeptMenuStore(s => s.homeOpen)
  const toggleHomeDept = useDeptMenuStore(s => s.toggleHome)
  const heroVisible = useDeptMenuStore(s => s.heroVisible)
  const heroBottom = useDeptMenuStore(s => s.heroBottom)
  const [deptOpen, setDeptOpen] = useState(false)
  const deptRef = useRef(null)
  // Méga-menu : s'ouvre aussi au survol (petit délai à la sortie pour pouvoir glisser la souris dessus)
  const hoverT = useRef(null)
  const hoverOpen = (setter) => () => { if (justScrolled()) return; clearTimeout(hoverT.current); setter(true) }   // pas d'ouverture quand c'est le scroll qui fait passer le menu sous la souris
  const hoverClose = (setter) => () => { clearTimeout(hoverT.current); hoverT.current = setTimeout(() => setter(false), 180) }
  // Barre compacte : quand les 2 barres de nav sont passées sous l'en-tête collé, une barre blanche
  // qui les réunit apparaît sous le logo/recherche (accès rapide aux catégories pendant un long scroll).
  const headerRef = useRef(null)
  const navsRef = useRef(null)
  const compactDeptRef = useRef(null)
  const [compact, setCompact] = useState(false)
  const [compactDeptOpen, setCompactDeptOpen] = useState(false)
  // Home : ouvert par défaut (état partagé avec le hero). Autres pages : fermé, ouvert au clic.
  // Home : tant que le hero est à l'écran, la liste latérale ; ensuite (barre collée) le bouton ouvre le méga-menu
  const homeList = isHome && heroVisible !== false
  const deptExpanded = homeList ? homeDeptOpen : deptOpen
  const atHeroTop = isHome && heroVisible !== false   // en haut de la home : la liste s'étire jusqu'au bas de la bannière
  const barBottom = deptRef.current?.getBoundingClientRect().bottom || 0
  const stretchTo = isHome && heroBottom && barBottom ? Math.max(0, heroBottom - barBottom) : 0
  const items = useCartStore(s => s.items)
  const user = useAuthStore(s => s.user)
  const logout = useAuthStore(s => s.logout)
  const wishlistIds = useWishlistStore(s => s.ids)
  const pruneWishlist = useWishlistStore(s => s.prune)
  // Au chargement : retire de la wishlist les produits supprimés → la pastille du cœur reste juste
  useEffect(() => { if (typeof pruneWishlist === "function") pruneWishlist() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cartCount = items.reduce((s, i) => s + i.qty, 0)

  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const userMenuRef = useRef(null)
  const userBtnRef = useRef(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  const openUserMenu = () => {
    if (!userMenu && userBtnRef.current) {
      const r = userBtnRef.current.getBoundingClientRect()
      setMenuPos({ top: r.bottom + 8, left: r.left })
    }
    setUserMenu(v => !v)
  }

  useEffect(() => { useAuthStore.getState().init?.() }, [])
  // Dropdown כל המחלקות (hors home) : fermé au changement de page et au clic extérieur
  useEffect(() => { setDeptOpen(false); setMenuOpen(false); setCompactDeptOpen(false) }, [pathname])
  useEffect(() => { setDeptOpen(false) }, [homeList])
  // Home : la barre noire est collée, mais la liste latérale doit défiler avec la page (comme le hero) :
  // on la décale vers le haut de la distance parcourue et on rogne ce qui passe sous la barre.
  const homeListRef = useRef(null)
  useEffect(() => {
    if (!isHome) return
    let raf = 0
    const apply = () => {
      raf = 0
      const el = homeListRef.current, bar = deptRef.current, hero = document.querySelector('[data-home-hero]')
      if (!el || !bar || !hero) return
      const d = Math.max(0, Math.round(bar.getBoundingClientRect().bottom - hero.getBoundingClientRect().top))
      el.style.transform = d ? `translateY(-${d}px)` : ''
      el.style.clipPath = d ? `inset(${d}px 0 0 0)` : ''
      el.style.minHeight = `${Math.max(0, Math.round(hero.getBoundingClientRect().bottom - bar.getBoundingClientRect().bottom) + d)}px`   // s'arrête au bas de la bannière
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(apply) }
    apply()
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf) }
  }, [isHome, homeList, homeDeptOpen])
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const h = headerRef.current, n = navsRef.current
      if (!h || !n) return
      // La barre noire reste collée sous l'en-tête (sticky) → plus besoin de la barre compacte blanche
      setCompact(false)
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check) }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [pathname])
  useEffect(() => { if (!compact) setCompactDeptOpen(false) }, [compact])
  useEffect(() => {
    if (!compactDeptOpen) return
    const h = (e) => { if (compactDeptRef.current && !compactDeptRef.current.contains(e.target)) setCompactDeptOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [compactDeptOpen])
  useEffect(() => {
    if (!deptOpen) return
    const h = (e) => { if (deptRef.current && !deptRef.current.contains(e.target)) setDeptOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [deptOpen])
  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && userMenuRef.current.contains(e.target)) return
      if (userBtnRef.current && userBtnRef.current.contains(e.target)) return
      setUserMenu(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Clic sur le panier (nav) → le tiroir s'ouvre (la page de commande est /checkout)
  const openCart = useCartUiStore(st => st.openCart)
  const handleLogout = () => { logout(); setUserMenu(false); router.push('/') }

  // Élément JSX (et non un composant déclaré dans le rendu) : sinon il est recréé à chaque re-rendu
  // (ex. à chaque scroll) → le chariot et la pastille rejouaient leur animation en boucle sur mobile.
  const cartButton = (
    <button type="button" onClick={openCart} aria-label="עגלת קניות" className={`group relative w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors flex-shrink-0`}>
      <ShoppingCart className="ni-cart w-[26px] h-[26px]" style={{ color: 'var(--primary)' }} />
      {cartCount > 0 && <span key={cartCount} className="cart-count absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-0.5 text-white text-[9px] font-semibold rounded-full flex items-center justify-center" style={{ background: 'var(--primary)' }}>{cartCount > 9 ? '9+' : cartCount}</span>}
    </button>
  )

  return (
    <>
      {/* L'en-tête est découpé en 3 parties :
          1. barre utilitaire (desktop)      → défile avec la page
          2. logo + recherche + panier       → reste collé en haut (sticky)
             + barre compacte blanche (les 2 navs réunies) qui apparaît dessous une fois les navs sorties de l'écran
          3. barres de navigation (+ menu כל המחלקות) → défilent avec la page */}
      {/* ── Barre utilitaire (desktop) ── */}
      <div className="hidden lg:block border-b border-slate-100 text-[13px] text-slate-500">
        <div className="max-w-[1600px] mx-auto px-3 lg:px-6 h-10 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <Link href="/about" className="hover:text-primary-600">אודות</Link><span className="text-slate-300">·</span>
            <Link href="/my-orders" className="hover:text-primary-600">החשבון שלי</Link><span className="text-slate-300">·</span>
            <Link href="/products?sort=-salesCount" className="hover:text-primary-600">מוצרים מובחרים</Link><span className="text-slate-300">·</span>
            <Link href="/wishlist" className="hover:text-primary-600">מועדפים</Link>
          </div>
          <Link href="/my-orders" className="hover:text-primary-600">מעקב הזמנה</Link>
        </div>
      </div>

      <Suspense fallback={null}><QuerySync onChange={setQs} /></Suspense>
      <header ref={headerRef} className="sticky top-0 z-[100] bg-white shadow-[0_1px_0_rgba(0,0,0,0.04)]">
      {/* ── Header (logo + recherche + actions) ── */}
      <div className="max-w-[1600px] mx-auto px-3 lg:px-6">
        <div className="flex items-center gap-2 sm:gap-4 h-16 lg:h-[88px]">
          <Link href="/" className="flex-shrink-0 flex items-center">
            <Image src="/logo.png" alt="טאטעפון" width={150} height={40} className="h-7 sm:h-10 w-auto object-contain" priority />
          </Link>

          <div className="hidden sm:block flex-1 min-w-0 max-w-2xl mx-auto"><SearchBar /></div>
          <div className="flex-1 min-w-0 sm:hidden mx-1"><MobileSearch /></div>

          {/* Actions desktop */}
          <div className="hidden sm:flex items-center gap-4 flex-shrink-0">
            <Link href="/wishlist" className="relative flex items-center gap-2 group">
              <span className="relative w-10 h-10 rounded-full bg-slate-50 group-hover:bg-slate-100 flex items-center justify-center transition-colors">
                <Heart className="ni-heart w-[22px] h-[22px] text-slate-600" />
                {wishlistIds.length > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-0.5 text-white text-[10px] font-bold rounded-full flex items-center justify-center" style={{ background: 'var(--primary)' }}>{wishlistIds.length > 9 ? '9+' : wishlistIds.length}</span>}
              </span>
            </Link>

            <button type="button" onClick={openCart} aria-label="עגלת קניות" className="flex items-center gap-2.5 group">
              {/* ia-cart (seulement si ≥ 1 article) : le chariot roule/rebondit ; le compteur rebondit à chaque ajout */}
              <span className={`relative w-10 h-10 rounded-full bg-slate-50 group-hover:bg-slate-100 flex items-center justify-center transition-colors`}>
                <ShoppingCart className="ni-cart w-[22px] h-[22px] text-slate-600" />
                {cartCount > 0 && <span key={cartCount} className="cart-count absolute -top-1 -right-1 min-w-[18px] h-[18px] px-0.5 text-white text-[10px] font-bold rounded-full flex items-center justify-center" style={{ background: 'var(--primary)' }}>{cartCount > 9 ? '9+' : cartCount}</span>}
              </span>
              <span className="hidden md:block leading-tight"><span className="block text-[11px] text-slate-400">סה״כ</span><span className="block text-[14px] font-bold text-slate-800">{cartCount} פריטים</span></span>
            </button>

            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button ref={userBtnRef} onClick={openUserMenu} className="flex items-center gap-2 group">
                  <span className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white text-[13px] font-black">{user.name?.charAt(0) || '?'}</span>
                  <span className="hidden md:block leading-tight text-right"><span className="block text-[11px] text-slate-400">שלום,</span><span className="block text-[14px] font-bold text-slate-800 max-w-[90px] truncate">{user.name?.split(' ')[0]}</span></span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userMenu ? 'rotate-180' : ''}`} />
                </button>
                {mounted && createPortal(
                  <AnimatePresence>
                    {userMenu && (
                      <motion.div ref={userMenuRef} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.15 }}
                        className="w-48 bg-white rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.18)] border border-slate-100 overflow-hidden max-w-[calc(100vw-2rem)]"
                        style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 9999 }}>
                        <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                          <p className="font-bold text-[13px] text-slate-800 truncate">{user.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                        </div>
                        <div className="p-1.5 space-y-0.5">
                          {user.role === 'admin' && (
                            <Link href="/admin" onClick={() => setUserMenu(false)}>
                              <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700 transition-colors text-right"><User className="w-4 h-4" />פאנל ניהול</button>
                            </Link>
                          )}
                          <Link href="/my-orders" onClick={() => setUserMenu(false)}>
                            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-slate-700 hover:bg-primary-50 hover:text-primary-700 transition-colors text-right"><Package className="w-4 h-4" />ההזמנות שלי</button>
                          </Link>
                          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-red-500 hover:bg-red-50 transition-colors text-right"><LogOut className="w-4 h-4" />התנתקות</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>,
                  document.body
                )}
              </div>
            ) : (
              <Link href="/login" className="flex items-center gap-2.5 group">
                <span className="w-10 h-10 rounded-full bg-slate-50 group-hover:bg-slate-100 flex items-center justify-center transition-colors"><User className="ni-user w-[22px] h-[22px] text-slate-600" /></span>
                <span className="hidden md:block leading-tight text-right"><span className="block text-[11px] text-slate-400">שלום,</span><span className="block text-[14px] font-bold text-slate-800">התחבר / חשבון</span></span>
              </Link>
            )}
          </div>

          {/* Actions mobile */}
          <div className="flex sm:hidden items-center gap-1 flex-shrink-0">
            {cartButton}
            <button onClick={() => setMenuOpen(v => !v)} className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 transition-colors">
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Menu mobile ── */}
      {mounted && createPortal(
        <AnimatePresence>
          {menuOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setMenuOpen(false)} className="lg:hidden fixed inset-0 bg-black/40" style={{ zIndex: 9998 }} />
              <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.28, ease: 'easeOut' }}
                className="lg:hidden fixed top-0 left-0 h-full w-[82%] max-w-[320px] bg-white shadow-2xl overflow-y-auto" style={{ zIndex: 9999 }} dir="rtl">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
                  <span className="font-semibold text-slate-900 text-[17px]">כל המחלקות</span>
                  <button onClick={() => setMenuOpen(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
                </div>
                <nav className="p-3 space-y-1">
                  <MobileDeptMenu onNavigate={() => setMenuOpen(false)} />
                  <div className="my-2 border-t border-slate-100" />
                  <Link href="/products" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-slate-50">כל המוצרים</button></Link>
                  <Link href="/wishlist" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"><Heart className="w-4 h-4" />מועדפים {wishlistIds.length > 0 && `(${wishlistIds.length})`}</button></Link>
                  <Link href="/contact" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2"><MessageCircle className="w-4 h-4" />צור קשר</button></Link>
                  <div className="my-2 border-t border-slate-100" />
                  {user ? (
                    <>
                      {user.role === 'admin' && <Link href="/admin" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-slate-50">פאנל ניהול</button></Link>}
                      <Link href="/my-orders" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-slate-700 hover:bg-slate-50">ההזמנות שלי</button></Link>
                      <button onClick={handleLogout} className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-semibold text-red-500 hover:bg-red-50">התנתקות</button>
                    </>
                  ) : (
                    <Link href="/login" onClick={() => setMenuOpen(false)}><button className="w-full text-right px-3 py-2.5 rounded-xl text-[14px] font-bold text-primary-700 bg-primary-50">התחבר / הרשמה</button></Link>
                  )}
                </nav>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* ── Barre compacte (après scroll) : les 2 barres de nav réunies, fond blanc ──
           Positionnée en absolu sous l'en-tête → pas de saut de mise en page quand elle apparaît.
           « כל המחלקות » garde sa couleur ; son menu est fermé par défaut et s'ouvre au clic. */}
      <AnimatePresence>
        {compact && (
          <motion.div key="compact-nav" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute top-full inset-x-0 bg-white border-t border-b border-slate-100 shadow-[0_8px_20px_rgba(0,0,0,0.06)]">
            {/* Desktop */}
            <div className="hidden lg:flex items-stretch h-12 relative" onMouseLeave={hoverClose(setCompactDeptOpen)}>
              <div ref={compactDeptRef} className="flex-shrink-0" style={{ width: 'var(--dept-w)' }} onMouseEnter={hoverOpen(setCompactDeptOpen)}>
                <button type="button" aria-haspopup="menu" aria-expanded={compactDeptOpen} onClick={() => setCompactDeptOpen(v => !v)}
                  className="w-full h-full flex items-center gap-3 px-5 text-white font-bold text-[15px] cursor-pointer select-none"
                  style={{ background: 'var(--primary)' }}>
                  <LayoutGrid className="w-5 h-5" />כל המחלקות
                  <ChevronDown className={`w-4 h-4 ms-auto transition-transform duration-200 ${compactDeptOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {compactDeptOpen && (
                    <motion.div key="compact-dept-list"
                      initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="absolute top-full inset-x-0 z-50" onMouseEnter={hoverOpen(setCompactDeptOpen)}>
                      <MegaMenu onNavigate={() => setCompactDeptOpen(false)} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <nav className="flex items-center gap-7 px-7">
                <Link href="/products" className={`${act('/products')} nav-anim flex items-center gap-2 text-[15px] font-bold text-primary-700 hover:text-primary-600`}><Package className="w-[18px] h-[18px]" />כל המוצרים</Link>
                {NAV2.map(({ label, href, Icon, hot }) => (
                  <Link key={label} href={href} className={`nav-anim ${act(href)} flex items-center gap-2 text-[15px] font-semibold transition-colors ${hot ? 'text-primary-700 hover:text-primary-600' : 'text-slate-700 hover:text-primary-600'}`}>
                    <Icon className="w-[18px] h-[18px]" />{label}
                  </Link>
                ))}
              </nav>
              <div className="flex-1" />
              <nav className="flex items-center gap-6 px-6">
                <Link href="/contact" className={`${act('/contact')} nav-anim flex items-center gap-2 text-[15px] font-semibold text-slate-700 hover:text-primary-600`}><MessageCircle className="w-[18px] h-[18px]" />צור קשר</Link>
                <Link href="/products?sale=true" className={`${act('/products?sale=true')} nav-anim flex items-center gap-2 text-[15px] font-semibold text-slate-700 hover:text-primary-600`}>
                  <span className="w-6 h-6 rounded-full bg-red-50 text-red-600 flex items-center justify-center text-[12px] font-black">%</span>סופר הנחה
                </Link>
              </nav>
            </div>
            {/* Mobile / tablette : מחלקות (menu latéral) + catégories défilables */}
            <nav className="lg:hidden flex items-stretch h-11 whitespace-nowrap">
              <button type="button" onClick={() => setMenuOpen(true)} className="m-dept-btn">
                <LayoutGrid className="w-5 h-5" />כל המחלקות<ChevronDown className="w-4 h-4 opacity-80" />
              </button>
              <Link href="/products" className={`m-nav ${act('/products')} flex-1 flex items-center justify-center gap-1.5 text-[14px] font-medium text-primary-700`}><Package className="w-4 h-4" />כל המוצרים</Link>
              <Link href="/products?sale=true" className={`m-nav ${act('/products?sale=true')} flex-1 flex items-center justify-center gap-1.5 text-[14px] font-medium text-red-600`}><Flame className="w-4 h-4" />מבצעים</Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      </header>

      {/* Barres de navigation : PAS sticky. z-[90] → le menu כל המחלקות passe au-dessus du contenu, sous l'en-tête collé */}
      <div ref={navsRef} className="nav-stick sticky top-16 lg:top-[88px] z-[90] bg-white">
      {/* (L'ancienne rangée blanche « כל המוצרים / צור קשר / סופר הנחה » est réunie dans la barre noire ci-dessous) */}

      {/* ── 2e nav : כל המחלקות + liens (desktop) ──
           Pleine largeur : le bouton colle au bord DROIT de l'écran (début de ligne en RTL).
           Largeur partagée avec la liste ouverte de la home via --dept-w (globals.css).
           Home (hero visible) : la liste est dans le hero, ouverte par défaut → le bouton la replie / la redéploie.
           Autres pages, ou home après scroll : dropdown sous le bouton, ouvert/fermé au clic. */}
      <div className="hidden lg:block" style={{ background: INK }}>
        <div className="flex items-stretch h-[52px] relative" onMouseLeave={!homeList ? hoverClose(setDeptOpen) : undefined}>
          <div ref={deptRef} className={`${homeList ? 'relative' : ''} flex-shrink-0`} style={{ width: 'var(--dept-w)' }}
            onMouseEnter={!homeList ? hoverOpen(setDeptOpen) : undefined}>
            <button type="button" aria-haspopup="menu" aria-expanded={deptExpanded}
              onClick={() => (homeList ? toggleHomeDept() : setDeptOpen(v => !v))}
              className="w-full h-full flex items-center gap-3 px-5 text-white font-bold text-[15px] cursor-pointer select-none"
              style={{ background: 'var(--primary)' }}>
              <LayoutGrid className="w-5 h-5" />כל המחלקות
              <ChevronDown className={`w-4 h-4 ms-auto transition-transform duration-200 ${deptExpanded ? 'rotate-180' : ''}`} />
            </button>
            {/* Hors home : méga-menu pleine largeur */}
            <AnimatePresence>
              {!homeList && deptOpen && (
                <motion.div key="mega" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }} className="absolute top-full inset-x-0 z-50" onMouseEnter={hoverOpen(setDeptOpen)}>
                  <MegaMenu onNavigate={() => setDeptOpen(false)} />
                </motion.div>
              )}
            </AnimatePresence>
            {/* Home : la liste latérale (ouverte par défaut dans le hero) */}
            <AnimatePresence>
              {homeList && deptExpanded && (
                <motion.div key="dept-list"
                  initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)', transitionEnd: { clipPath: 'none' } }} exit={{ clipPath: 'inset(0 0 100% 0)' }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                  className={`absolute top-full right-0 w-full z-50 flex flex-col rounded-b-xl transition-shadow ${atHeroTop ? '' : 'shadow-[0_12px_30px_rgba(0,0,0,0.15)]'}`}
                  style={{ minHeight: stretchTo || undefined }}
                  onClick={() => { if (!isHome) setDeptOpen(false) }}>
                  <div ref={homeListRef} className="flex-1 flex flex-col"><DepartmentsPanel className="flex-1" /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <nav className="flex-1 flex items-center gap-8 px-7">
            <Link href="/products" className={`${act('/products')} nav-anim flex items-center gap-2 text-[15px] font-semibold text-white hover:text-white`}><Package className="w-[18px] h-[18px]" />כל המוצרים</Link>
            {NAV2.map(({ label, href, Icon, hot }) => (
              <Link key={label} href={href} className={`nav-anim ${act(href)} flex items-center gap-2 text-[15px] font-semibold transition-colors ${hot ? 'text-amber-400 hover:text-amber-300' : 'text-slate-200 hover:text-white'}`}>
                <Icon className="w-[18px] h-[18px]" />{label}
              </Link>
            ))}
            <span className="flex-1" />
            <Link href="/contact" className={`${act('/contact')} nav-anim flex items-center gap-2 text-[15px] font-medium text-slate-300 hover:text-white`}><MessageCircle className="w-[18px] h-[18px]" />צור קשר</Link>
            <Link href="/products?sale=true" className={`${act('/products?sale=true')} nav-anim flex items-center gap-2 text-[15px] font-medium text-slate-300 hover:text-white`}>
              <span className="w-6 h-6 rounded-full bg-white/10 text-amber-300 flex items-center justify-center text-[12px] font-black">%</span>סופר הנחה
            </Link>
          </nav>
        </div>
      </div>

      {/* ── 2e nav (mobile / tablette) : bouton מחלקות (ouvre le menu latéral) + catégories défilables ──
*/}
      <div className="lg:hidden" style={{ background: INK }}>
        <nav className="flex items-stretch h-12 whitespace-nowrap">
          {/* « כל המחלקות » : fonction clé → bouton large (presque la moitié de la barre) */}
          <button type="button" onClick={() => setMenuOpen(true)} className="m-dept-btn">
            <LayoutGrid className="w-5 h-5" />כל המחלקות<ChevronDown className="w-4 h-4 opacity-80" />
          </button>
          {/* Mobile : juste l'essentiel (les catégories sont dans כל המחלקות) */}
          <Link href="/products" className={`m-nav ${act('/products')} flex-1 flex items-center justify-center gap-1.5 text-[14px] font-medium text-white`}><Package className="w-4 h-4" />כל המוצרים</Link>
          <Link href="/products?sale=true" className={`m-nav ${act('/products?sale=true')} flex-1 flex items-center justify-center gap-1.5 text-[14px] font-medium text-amber-400`}><Flame className="w-4 h-4" />מבצעים</Link>
        </nav>
      </div>

      </div>
    </>
  )
}
