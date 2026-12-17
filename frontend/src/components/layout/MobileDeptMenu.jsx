'use client'
// Menu « כל המחלקות » mobile : chaque rubrique avec la photo ronde d'un produit (sinon une icône),
// catégories dépliables vers leurs sous-catégories (elles aussi avec photo).
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { DEPTS } from '@/components/layout/departments'
import { loadMenuData, CAT_ICON } from '@/components/layout/MegaMenu'
import { subCategoryHref, categoryHref } from '@/lib/seo'

function Thumb({ img, Icon, tone = '' }) {
  return (
    <span className={`mdm-thumb ${img ? '' : 'is-icon'} ${tone}`}>
      {img ? <img src={img} alt="" loading="lazy" /> : <Icon strokeWidth={1.6} />}
    </span>
  )
}

export default function MobileDeptMenu({ onNavigate }) {
  const [d, setD] = useState(null)
  const [open, setOpen] = useState(null)
  useEffect(() => { loadMenuData().then(setD) }, [])
  const items = DEPTS.filter(x => !x.onlyIfData || d?.cats?.[x.cat])

  return (
    <div className="mdm">
      {items.map(({ label, href, Icon, hot, fresh, cat }) => {
        const c = cat && d?.cats?.[cat]
        const subs = c ? Object.entries(c.subs).sort((a, b) => b[1] - a[1]) : []
        const img = cat ? d?.catImg?.[cat] : hot ? d?.tileImg?.sale : fresh ? d?.tileImg?.new : null
        const tone = hot ? 'is-hot' : fresh ? 'is-new' : ''
        return (
          <div key={label} className={`mdm-row-wrap ${open === cat && cat ? 'is-open' : ''}`}>
            <div className={`mdm-row ${tone}`}>
              <Link href={href} onClick={onNavigate} className="mdm-link">
                <Thumb img={img} Icon={Icon} tone={tone} />
                <span className="flex-1">{label}</span>
                {c && <small>{c.count}</small>}
                {hot && <span className="dept-pill">SALE %</span>}
                {fresh && <span className="dept-pill">NEW</span>}
              </Link>
              {subs.length > 0 && (
                <button type="button" className="mdm-toggle" aria-label={`תתי קטגוריות ${label}`} onClick={() => setOpen(o => (o === cat ? null : cat))}>
                  <ChevronDown className="w-4 h-4" />
                </button>
              )}
            </div>
            {open === cat && subs.length > 0 && (
              <div className="mdm-subs">
                {subs.map(([s, n]) => (
                  <Link key={s} href={subCategoryHref(cat, s)} onClick={onNavigate} className="mdm-sub">
                    <Thumb img={d?.subImg?.[cat + '|' + s]} Icon={CAT_ICON[cat] || Icon} />
                    <span className="flex-1">{s}</span><small>{n}</small>
                  </Link>
                ))}
                <Link href={categoryHref(cat)} onClick={onNavigate} className="mdm-all">לכל ה{cat} ←</Link>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
