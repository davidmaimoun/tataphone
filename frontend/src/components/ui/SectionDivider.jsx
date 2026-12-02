import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

// Séparateur entre deux sections de la home : ligne dégradée ── [ לכל … ← ] ──
export default function SectionDivider({ href, label }) {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="flex-1 h-[2px] rounded-full" style={{ background: 'linear-gradient(to left, transparent, var(--primary-light))' }} />
        <span className="w-2 h-2 rotate-45 flex-shrink-0" style={{ background: 'var(--primary)' }} />
        <Link href={href}
          className="group flex-shrink-0 inline-flex items-center gap-2 px-5 sm:px-7 py-2.5 rounded-full border-2 bg-white text-[13px] sm:text-[14px] font-bold transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(204,120,92,0.18)]"
          style={{ borderColor: 'var(--primary-light)', color: 'var(--primary-deep)' }}>
          {label}
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
        </Link>
        <span className="w-2 h-2 rotate-45 flex-shrink-0" style={{ background: 'var(--primary)' }} />
        <span className="flex-1 h-[2px] rounded-full" style={{ background: 'linear-gradient(to right, transparent, var(--primary-light))' }} />
      </div>
    </div>
  )
}
