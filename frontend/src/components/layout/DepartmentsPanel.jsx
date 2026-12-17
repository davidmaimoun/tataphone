'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, Percent, Sparkles, Flame } from 'lucide-react'
import { DEPTS } from '@/components/layout/departments'
import { loadMenuData, BrandRow, TileArt, ThumbRow, CAT_ICON } from '@/components/layout/MegaMenu'
import { categoryHref, subCategoryHref } from '@/lib/seo'
import { justScrolled } from '@/lib/scrollGuard'

// Liste « כל המחלקות » de l'accueil (à côté de la bannière : elle la rend moins large).
// Au survol d'une catégorie, un panneau s'ouvre PAR-DESSUS la bannière :
// sous-catégories + nouveautés/promos de la catégorie, ses marques, et la campagne en cours.
export default function DepartmentsPanel({ className = '', flyout = true }) {
  const [data, setData] = useState(null)
  const [active, setActive] = useState(null)
  const t = useRef(null)
  useEffect(() => { if (flyout) loadMenuData().then(setData) }, [flyout])

  const enter = (cat) => { if (cat && justScrolled()) return; clearTimeout(t.current); t.current = setTimeout(() => setActive(cat || null), cat ? 90 : 0) }
  // La liste défile avec la page : au scroll on ferme le panneau (il ne doit s'ouvrir qu'au vrai survol)
  useEffect(() => {
    const onScroll = () => { clearTimeout(t.current); setActive(null) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const leave = () => { clearTimeout(t.current); t.current = setTimeout(() => setActive(null), 160) }
  const close = () => { clearTimeout(t.current); setActive(null) }

  const items = DEPTS.filter(d => !d.onlyIfData || data?.cats?.[d.cat])
  const c = active && data?.cats?.[active]
  const camp = data?.campaign

  return (
    <div className={`dp-wrap ${className}`} onMouseLeave={leave}>
      <div className="flex flex-col flex-1 bg-white border-x border-b border-slate-200 rounded-b-xl overflow-hidden">
        {items.map(({ label, href, Icon, hot, fresh, cat }) => (
          <Link key={label} href={href} onMouseEnter={() => enter(flyout ? cat : null)} onMouseMove={() => { if (flyout && active !== cat) enter(cat) }} onClick={close}
            className={`dept-item ${hot ? 'dept-hot' : fresh ? 'dept-fresh' : ''} ${cat && active === cat ? 'is-active' : ''} flex items-center gap-3 px-5 py-[13px] text-[14.5px] border-b border-slate-100 last:border-b-0 transition-colors ${hot || fresh ? 'font-medium' : 'text-slate-700 hover:bg-primary-50'}`}>
            <Icon className={`dept-ic w-[18px] h-[18px] flex-shrink-0 ${hot || fresh ? '' : 'text-slate-500'}`} strokeWidth={1.7} />{label}
            {hot && <span className="dept-pill ms-auto">SALE %</span>}
            {fresh && <span className="dept-pill ms-auto">NEW</span>}
            {cat && flyout && <ChevronLeft className="dept-chev w-4 h-4 ms-auto" strokeWidth={1.6} />}
          </Link>
        ))}
      </div>

      {/* Panneau au survol (par-dessus la bannière) */}
      {flyout && c && (
        <div className="dp-fly" onMouseEnter={() => clearTimeout(t.current)} onClick={close}>
          <div>
            <p className="mm-sec mm-sec-plain">{active}</p>
            {Object.entries(c.subs).sort((a, b) => b[1] - a[1]).map(([s, n]) =>
              <ThumbRow key={s} href={subCategoryHref(active, s)} label={s} count={n} img={data.subImg[active + '|' + s]} Icon={CAT_ICON[active]} />)}
            <div className="flex flex-wrap gap-2 my-2">
              {c.sale > 0 && <Link href={`/products?category=${encodeURIComponent(active)}&sale=true`} className="mm-pill mm-pill-hot"><Flame className="mm-lnk-ic" strokeWidth={1.8} />{active} במבצע<small>{c.sale}</small></Link>}
              {c.isNew > 0 && <Link href={`/products?category=${encodeURIComponent(active)}&new=true`} className="mm-pill mm-pill-new"><Sparkles className="mm-lnk-ic" strokeWidth={1.8} />חדשים ב{active}<small>{c.isNew}</small></Link>}
            </div>
            <Link href={categoryHref(active)} className="mm-lnk mm-more">לכל ה{active} ({c.count}) ←</Link>
          </div>
          <div>
            <p className="mm-sec mm-sec-plain">מותגים ב{active}</p>
            {Object.entries(c.brands).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([b, n]) =>
              <BrandRow key={b} href={`/products?category=${encodeURIComponent(active)}&brand=${encodeURIComponent(b)}`} name={b} count={n}
                img={data.catBrandImg[active + '|' + b] || data.brandImg[b]} />)}
            {Object.keys(c.brands).length > 6 && <Link href={`${categoryHref(active)}?openFilter=1`} className="mm-lnk mm-more">לכל המותגים ({Object.keys(c.brands).length}) ←</Link>}
          </div>
          {/* Carte promo : campagne > promos de la catégorie (sinon rien) */}
          {camp && c.camp > 0 ? (
            <Link href={`/products?promo=${camp._id}`} className="mm-tile mm-t-promo">
              <TileArt img={c.img.camp} Icon={Percent} />
              <span className="mm-badge" dir="ltr">{camp.mode === 'percent' ? `${camp.value}%−` : `₪${camp.value}−`}</span>
              <b>{camp.name}</b><span>{c.camp} מוצרים ב{active} במבצע</span><span className="mm-go">לכל המבצע ←</span>
            </Link>
          ) : c.sale > 0 ? (
            <Link href={`/products?category=${encodeURIComponent(active)}&sale=true`} className="mm-tile mm-t-promo">
              <TileArt img={c.img.sale} Icon={Flame} />
              <b>{active} במבצע</b><span>{c.sale} מוצרים במחיר מיוחד</span><span className="mm-go">לכל המבצעים ←</span>
            </Link>
          ) : <span />}
          {/* Carte nouveautés de la catégorie */}
          <Link href={`/products?category=${encodeURIComponent(active)}&new=true`} className="mm-tile mm-t-new">
            <TileArt img={c.img.new} Icon={Sparkles} />
            <b>חדשים ב{active}</b><span>{c.isNew ? `${c.isNew} מכשירים חדשים` : 'המכשירים שהגיעו לאחרונה'}</span><span className="mm-go">לגלות ←</span>
          </Link>
        </div>
      )}
    </div>
  )
}
