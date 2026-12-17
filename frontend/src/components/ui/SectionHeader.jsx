import Link from 'next/link'
import AnimatedIcon from '@/components/ui/AnimatedIcon'
import { ArrowLeft } from 'lucide-react'

export default function SectionHeader({ icon: Icon, anim, iconColor, label, title, gradientWord, gradientColors, description, linkTo, linkLabel = 'צפה בכולם' }) {
  const grad = gradientColors || 'var(--primary-dark), var(--primary-light)'
  const c1 = grad.split(',')[0]

  return (
    <div className="section-head mb-6">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          {(label || Icon) && (
            <div className="sh-label flex items-center gap-2 mb-2">
              {Icon && (
                anim
                  ? <AnimatedIcon icon={Icon} anim={anim} className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl" style={{ background: `${c1.trim()}20` }}
                      iconClassName={`w-4 h-4 sm:w-5 sm:h-5 ${iconColor || 'text-primary-500'}`} />
                  : <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${c1.trim()}20` }}>
                      <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${iconColor || 'text-primary-500'}`} />
                    </div>
              )}
              {label && <span className="text-[11px] sm:text-[13px] font-bold uppercase tracking-[0.14em] text-slate-400">{label}</span>}
            </div>
          )}
          <h2 className="font-semibold tracking-tight leading-tight text-[28px] sm:text-[38px] md:text-[50px]">
            <span className="sh-t1 inline-block text-slate-900">{title}&nbsp;</span>
            {gradientWord && (
              <span className="sh-t2 relative inline-block">
                <span style={{ WebkitTextFillColor: 'transparent', WebkitBackgroundClip: 'text', backgroundClip: 'text', backgroundImage: `linear-gradient(135deg, ${grad})` }}>
                  {gradientWord}
                </span>
                {/* Trait « feutre » qui se dessine sous le mot à l'apparition de la section */}
                <svg className="sh-swoosh" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 9 C 40 3, 90 3, 120 7 S 175 12, 197 5" fill="none" stroke={c1.trim()} strokeWidth="2.7" strokeLinecap="round" />
                </svg>
              </span>
            )}
          </h2>
        </div>
        {linkTo && (
          <Link href={linkTo} className="sh-link sh-go flex-shrink-0 hidden sm:inline-flex">
            <span>{linkLabel}</span><span className="sh-go-ar"><ArrowLeft strokeWidth={2.2} /></span>
          </Link>
        )}
      </div>
      {description && <p className="sh-desc text-[13px] sm:text-[15px] text-slate-400 mt-2 leading-relaxed">{description}</p>}
      {linkTo && (
        <Link href={linkTo} className="sh-go sh-go-sm inline-flex sm:hidden mt-3">
          <span>{linkLabel}</span><span className="sh-go-ar"><ArrowLeft strokeWidth={2.2} /></span>
        </Link>
      )}
    </div>
  )
}
