'use client'
import Link from 'next/link'
import { DEPTS } from '@/components/layout/departments'

// Liste « כל המחלקות » = le contenu du dropdown.
// - Home (desktop) : affichée ouverte, collée sous le bouton, s'étire jusqu'en bas de la bannière.
// - Autres pages : ouverte au survol du bouton dans la Navbar.
export default function DepartmentsPanel({ className = '' }) {
  return (
    <div className={`flex flex-col bg-white border-x border-b border-slate-200 rounded-b-xl overflow-hidden ${className}`}>
      {DEPTS.map(({ label, href, Icon, hot }) => (
        <Link key={label} href={href}
          className={`flex items-center gap-3 px-5 py-[13px] text-[14.5px] border-b border-slate-100 last:border-b-0 hover:bg-primary-50 transition-colors ${hot ? 'text-primary-700 font-bold' : 'text-slate-700'}`}>
          <Icon className={`w-[18px] h-[18px] flex-shrink-0 ${hot ? 'text-primary-600' : 'text-slate-500'}`} />{label}
        </Link>
      ))}
    </div>
  )
}
