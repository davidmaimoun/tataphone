import Link from 'next/link'
import Reveal from '@/components/ui/Reveal'

// Séparateur discret entre deux sections de la home :
//   ────────── ◆  לכל המוצרים החדשים ←  ◆ ──────────
// Filet très fin, plus marqué près du texte, qui s'estompe vers les bords (attention : flex RTL), texte léger ; au survol le texte se souligne.
export default function SectionDivider({ href, label }) {
  return (
    <Reveal className="sd max-w-[1200px] mx-auto px-6 sm:px-10 py-3">
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="sd-line sd-line-r flex-1 h-px" style={{ background: 'linear-gradient(to right, rgba(204,120,92,0.35), transparent)' }} />
        <span className="sd-dot w-1.5 h-1.5 rotate-45 flex-shrink-0" style={{ background: 'var(--primary-light)' }} />
        <Link href={href}
          className="sd-link group flex-shrink-0 inline-flex items-center gap-1.5 px-1 text-[12.5px] sm:text-[13px] font-medium tracking-wide text-slate-500 hover:text-primary-700 transition-colors">
          <span className="relative">
            {label}
            <span className="absolute -bottom-0.5 right-0 h-px w-0 group-hover:w-full transition-all duration-300" style={{ background: 'var(--primary)' }} />
          </span>
          <span className="transition-transform duration-300 group-hover:-translate-x-1">←</span>
        </Link>
        <span className="sd-dot w-1.5 h-1.5 rotate-45 flex-shrink-0" style={{ background: 'var(--primary-light)' }} />
        <span className="sd-line sd-line-l flex-1 h-px" style={{ background: 'linear-gradient(to left, rgba(204,120,92,0.35), transparent)' }} />
      </div>
    </Reveal>
  )
}
