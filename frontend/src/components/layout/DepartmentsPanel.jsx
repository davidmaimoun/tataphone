'use client'
import Link from 'next/link'
import { DEPTS } from '@/components/layout/Navbar'

// Méga-menu « כל המחלקות » affiché ouvert à côté de la bannière (home, desktop)
export default function DepartmentsPanel() {
  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white h-fit">
      <div className="px-4 py-3 text-white font-bold text-[15px] flex items-center gap-2" style={{ background: 'var(--primary)' }}>
        כל המחלקות
      </div>
      {DEPTS.map(({ label, href, Icon, hot }) => (
        <Link key={label} href={href}
          className={`flex items-center gap-3 px-4 py-[13px] text-[14.5px] border-b border-slate-50 last:border-0 hover:bg-primary-50 transition-colors ${hot ? 'text-primary-700 font-bold' : 'text-slate-700'}`}>
          <Icon className={`w-[18px] h-[18px] ${hot ? 'text-primary-600' : 'text-slate-500'}`} />{label}
        </Link>
      ))}
    </div>
  )
}
