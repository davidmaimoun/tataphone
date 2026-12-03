import Link from 'next/link'
import { ShieldCheck, BadgeCheck, Truck, MessageCircle, Smartphone, Music2, Tablet, Search, CreditCard, PackageCheck, Mail, MapPin, ChevronLeft, Heart } from 'lucide-react'
import Reveal from '@/components/ui/Reveal'
import { SITE, breadcrumbLd } from '@/lib/seo'

// ─────────────────────────────────────────────────────────────────────────────
//  Page « אודות » — les textes sont à relire/adapter (histoire, valeurs).
// ─────────────────────────────────────────────────────────────────────────────

export const metadata = {
  title: 'אודות',
  description: 'טאטעפון — חנות הטכנולוגיה הכשרה מירושלים: טלפונים כשרים, סמארטפונים מסוננים, נגנים וטאבלטים, באחריות יבואן רשמי ועם שירות אישי.',
  alternates: { canonical: '/about' },
}

const WA = `https://wa.me/${SITE.phoneIntl.replace('+', '')}`

const VALUES = [
  { Icon: ShieldCheck, title: 'כשר בלבד', text: 'כל מכשיר באתר נבחר בקפידה ומגיע עם אישור כשרות או סינון מתאים — בלי הפתעות.' },
  { Icon: BadgeCheck, title: 'אחריות יבואן רשמי', text: 'מכשירים מקוריים ביבוא רשמי, עם אחריות מלאה ושירות אמיתי אחרי הקנייה.' },
  { Icon: Truck, title: 'משלוח עד הבית', text: 'משלוח מהיר לכל הארץ — וחינם בהזמנה מעל ₪500.' },
  { Icon: MessageCircle, title: 'שירות אישי', text: 'צוות זמין בוואטסאפ ובמייל לכל שאלה: לפני הקנייה, בזמן ההתקנה ואחריה.' },
]

const CATS = [
  { Icon: Smartphone, label: 'טלפונים כשרים', text: 'מכשירים כשרים פשוטים, פליפ וסמארטפונים מסוננים', href: '/c/cellular' },
  { Icon: Music2, label: 'נגנים כשרים', text: 'נגני MP3 ו-MP4 לשיעורים, ניגונים ומוזיקה', href: '/c/players' },
  { Icon: Tablet, label: 'טאבלטים כשרים', text: 'מסך גדול ותוכן מסונן ללימוד ולעבודה', href: '/c/tablets' },
]

const STEPS = [
  { Icon: Search, title: 'בוחרים', text: 'מחפשים לפי מותג, דגם או קטגוריה — ואם יש שאלה, שולחים לנו הודעה.' },
  { Icon: CreditCard, title: 'מזמינים', text: 'תשלום מאובטח באתר, ואישור הזמנה ישירות למייל.' },
  { Icon: PackageCheck, title: 'מקבלים', text: 'המכשיר נשלח אליכם עד הבית, מוכן לשימוש.' },
]

export default function AboutPage() {
  return (
    <div className="about-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd([{ name: 'דף הבית', path: '/' }, { name: 'אודות', path: '/about' }])) }} />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10" style={{ background: 'linear-gradient(160deg, #FFE9DF 0%, #FFF6F1 45%, var(--bg) 100%)' }} />
        <div className="absolute -top-24 -left-24 w-[360px] h-[360px] rounded-full -z-10 opacity-60" style={{ background: 'radial-gradient(circle, rgba(204,120,92,.25), transparent 70%)' }} />
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-8 pb-14 sm:pt-10 sm:pb-20">
          <nav className="flex items-center gap-1 text-[13px] text-slate-400 mb-8" aria-label="breadcrumb">
            <Link href="/" className="hover:text-primary-600">דף הבית</Link><ChevronLeft className="w-3.5 h-3.5" /><span className="text-slate-600">אודות</span>
          </nav>
          <Reveal className="ab-in max-w-3xl">
            <span className="ab-item inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 border border-primary-100 text-[13px] font-bold text-primary-700 mb-5">
              <Heart className="w-3.5 h-3.5" />נעים להכיר
            </span>
            <h1 className="ab-item text-[34px] sm:text-[48px] leading-[1.1] font-black text-slate-900 mb-5">
              טכנולוגיה שמתאימה <span className="text-primary-600">לאורח החיים שלכם</span>
            </h1>
            <p className="ab-item text-[17px] sm:text-[19px] text-slate-600 leading-8">
              טאטעפון היא חנות טכנולוגיה כשרה מירושלים. אנחנו מאמינים שאפשר ליהנות ממכשירים איכותיים ועדכניים —
              בלי להתפשר על הערכים. לכן כל מוצר באתר נבחר בקפידה, נבדק ומגיע עם אחריות יבואן רשמי.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Notre histoire ── */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <Reveal className="ab-in grid lg:grid-cols-[1fr_1.2fr] gap-8 lg:gap-14 items-center">
          <div className="ab-item relative rounded-3xl p-8 sm:p-10 text-white overflow-hidden shadow-[0_20px_50px_rgba(157,75,46,.25)]"
            style={{ background: 'linear-gradient(140deg, var(--primary-light, #E0957A) 0%, var(--primary) 45%, var(--primary-dark, #9D4B2E) 100%)' }}>
            <div className="absolute -bottom-16 -left-10 w-56 h-56 rounded-full bg-white/10" />
            <div className="absolute top-6 left-6 w-20 h-20 rounded-full bg-white/10" />
            <p className="relative text-[15px] font-bold text-white/80 mb-3">המשימה שלנו</p>
            <p className="relative text-[24px] sm:text-[28px] font-black leading-snug">
              להנגיש לכל בית מכשירים כשרים, אמינים ומשתלמים — עם שירות של פעם.
            </p>
          </div>
          <div className="ab-item">
            <h2 className="text-[26px] sm:text-[30px] font-black text-slate-900 mb-4">הסיפור שלנו</h2>
            <div className="space-y-4 text-[16px] text-slate-600 leading-8">
              <p>
                הקמנו את טאטעפון אחרי שראינו כמה קשה למצוא במקום אחד מכשירים כשרים אמיתיים, במחיר הוגן ועם מישהו
                שאפשר לפנות אליו אחרי הקנייה. רצינו חנות שבה כל אחד — מבן הישיבה ועד הסבא — מוצא בקלות את המכשיר המתאים לו.
              </p>
              <p>
                היום אנחנו מציעים מגוון רחב של טלפונים כשרים, סמארטפונים מסוננים, נגנים וטאבלטים מהמותגים המובילים,
                עם הסבר ברור על כל מכשיר ומענה אישי לכל שאלה.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── Valeurs ── */}
      <section className="bg-white border-y border-slate-100">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
          <Reveal className="ab-in">
            <h2 className="ab-item text-[26px] sm:text-[30px] font-black text-slate-900 mb-2 text-center">למה לקנות אצלנו?</h2>
            <p className="ab-item text-slate-500 text-center mb-10">ארבעה דברים שאנחנו לא מתפשרים עליהם</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {VALUES.map(({ Icon, title, text }) => (
                <div key={title} className="ab-item ab-card group rounded-2xl border border-slate-100 bg-[var(--bg)] p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_rgba(0,0,0,.08)] hover:border-primary-100">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                    style={{ background: 'linear-gradient(140deg, #FFE4D8, #FFF3EC)' }}>
                    <Icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <h3 className="font-black text-[17px] text-slate-900 mb-1.5">{title}</h3>
                  <p className="text-[14.5px] text-slate-500 leading-7">{text}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Ce qu'on vend ── */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <Reveal className="ab-in">
          <h2 className="ab-item text-[26px] sm:text-[30px] font-black text-slate-900 mb-8">מה תמצאו אצלנו</h2>
          <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
            {CATS.map(({ Icon, label, text, href }) => (
              <Link key={href} href={href}
                className="ab-item group flex items-center gap-4 rounded-2xl bg-white border border-slate-100 p-5 shadow-[0_4px_16px_rgba(0,0,0,.04)] hover:shadow-[0_14px_34px_rgba(0,0,0,.08)] hover:border-primary-200 transition-all">
                <span className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-white transition-transform group-hover:scale-105"
                  style={{ background: 'linear-gradient(140deg, var(--primary-light, #E0957A), var(--primary))' }}>
                  <Icon className="w-7 h-7" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-black text-[17px] text-slate-900 group-hover:text-primary-700">{label}</span>
                  <span className="block text-[14px] text-slate-500">{text}</span>
                </span>
                <ChevronLeft className="w-5 h-5 text-slate-300 group-hover:text-primary-500 group-hover:-translate-x-1 transition-all" />
              </Link>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ── Comment ça marche ── */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-12 sm:pb-16">
        <Reveal className="ab-in rounded-3xl p-7 sm:p-10" style={{ background: 'linear-gradient(to bottom, #EDF9F3, #F7FCF9)' }}>
          <h2 className="ab-item text-[26px] sm:text-[30px] font-black text-slate-900 mb-8 text-center">איך זה עובד?</h2>
          <ol className="grid md:grid-cols-3 gap-6 md:gap-4 relative">
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title} className="ab-item relative text-center px-4">
                <div className="relative mx-auto w-16 h-16 rounded-full bg-white shadow-[0_8px_24px_rgba(5,150,105,.15)] flex items-center justify-center mb-4">
                  <Icon className="w-7 h-7 text-emerald-600" />
                  <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-600 text-white text-[12px] font-black flex items-center justify-center">{i + 1}</span>
                </div>
                <h3 className="font-black text-[18px] text-slate-900 mb-1">{title}</h3>
                <p className="text-[14.5px] text-slate-600 leading-7 max-w-[260px] mx-auto">{text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* ── Contact ── */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pb-6">
        <Reveal className="ab-in rounded-3xl bg-[#2A1C16] text-white p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full opacity-30" style={{ background: 'radial-gradient(circle, var(--primary), transparent 70%)' }} />
          <div className="relative grid lg:grid-cols-[1.3fr_1fr] gap-8 items-center">
            <div className="ab-item">
              <h2 className="text-[26px] sm:text-[32px] font-black mb-3">יש שאלה? נשמח לעזור</h2>
              <p className="text-white/70 text-[16px] leading-8">לא בטוחים איזה מכשיר מתאים לכם? כתבו לנו — נחזור אליכם עם המלצה אישית.</p>
            </div>
            <div className="ab-item flex flex-col gap-3">
              <a href={WA} target="_blank" rel="noopener noreferrer"
                className="btn-shine flex items-center justify-center gap-2.5 h-14 rounded-2xl font-black text-[16px] text-white bg-[#25D366] hover:bg-[#20bd5a] transition-colors">
                <MessageCircle className="w-5 h-5" />שלחו לנו הודעה בוואטסאפ
              </a>
              <a href={`mailto:${SITE.email}`} className="flex items-center justify-center gap-2.5 h-12 rounded-2xl font-bold text-[15px] bg-white/10 hover:bg-white/15 transition-colors">
                <Mail className="w-4 h-4" /><span dir="ltr">{SITE.email}</span>
              </a>
              <p className="flex items-center justify-center gap-1.5 text-[14px] text-white/60"><MapPin className="w-4 h-4" />{SITE.city}</p>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
