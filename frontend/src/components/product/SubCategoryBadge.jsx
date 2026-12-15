import Link from 'next/link'
import { ShieldCheck, Smartphone, Tag } from 'lucide-react'
import { subCategoryHref } from '@/lib/seo'

// Badge de sous-catégorie : vert pour « כשרים », bleu pour « תומכי כשר », gris sinon.
// size="sm" (cartes, discret, sans lien car la carte entière est déjà un lien) · size="md" (fiche produit, cliquable)
export function subTone(sub = '') {
  if (/תומכ/.test(sub)) return { Icon: Smartphone, cls: 'text-sky-700 bg-sky-50 border-sky-100' }
  if (/כשר/.test(sub)) return { Icon: ShieldCheck, cls: 'text-emerald-700 bg-emerald-50 border-emerald-100' }
  return { Icon: Tag, cls: 'text-slate-600 bg-slate-50 border-slate-200' }
}

export default function SubCategoryBadge({ sub, category, size = 'md' }) {
  if (!sub) return null
  const { Icon, cls } = subTone(sub)
  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1 max-w-full px-1.5 py-[1px] rounded-md border text-[10px] sm:text-[10.5px] font-semibold leading-[1.5] ${cls}`}>
        <Icon className="w-3 h-3 flex-shrink-0" /><span className="truncate">{sub}</span>
      </span>
    )
  }
  return (
    <Link href={subCategoryHref(category, sub)} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[12.5px] font-bold transition-opacity hover:opacity-80 ${cls}`}>
      <Icon className="w-3.5 h-3.5" />{sub}
    </Link>
  )
}
