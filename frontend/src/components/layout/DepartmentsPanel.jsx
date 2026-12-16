'use client'
import Link from 'next/link'
import { DEPTS } from '@/components/layout/departments'

// Liste « כל המחלקות » = le contenu du dropdown.
// - Home (desktop) : affichée ouverte, collée sous le bouton, s'étire jusqu'en bas de la bannière.
// - Autres pages : ouverte au survol du bouton dans la Navbar.
// « מבצעים חמים » (rouge) et « חדשים » (émeraude) sont mis en avant.
export default function DepartmentsPanel({ className = '' }) {
  return (
    <div className={`flex flex-col bg-white border-x border-b border-slate-200 rounded-b-xl overflow-hidden ${className}`}>
      {DEPTS.map(({ label, href, Icon, hot, fresh }) => (
        <Link key={label} href={href}
          className={`dept-item ${hot ? 'dept-hot' : fresh ? 'dept-fresh' : ''} flex items-center gap-3 px-5 py-[13px] text-[14.5px] border-b border-slate-100 last:border-b-0 transition-colors ${hot || fresh ? 'font-bold' : 'text-slate-700 hover:bg-primary-50'}`}>
          <Icon className={`dept-ic w-[18px] h-[18px] flex-shrink-0 ${hot || fresh ? '' : 'text-slate-500'}`} />{label}
          {hot && <span className="dept-pill ms-auto">SALE %</span>}
          {fresh && <span className="dept-pill ms-auto">NEW</span>}
        </Link>
      ))}
    </div>
  )
}
