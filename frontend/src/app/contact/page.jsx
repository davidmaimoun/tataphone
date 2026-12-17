import { MessageCircle, MapPin, Clock } from 'lucide-react'
import ContactForm from '@/components/contact/ContactForm'
import FaqAccordion from '@/components/contact/FaqAccordion'

export const metadata = {
  title: 'צור קשר',
  description: 'צרו איתנו קשר — צוות מומחים זמין לכל שאלה. וואטסאפ, אימייל, ושאלות נפוצות על משלוח, החזרות וכשרות.',
  alternates: { canonical: '/contact' },
}

const WA = 'https://wa.me/972549784224?text=' + encodeURIComponent('שלום! יש לי שאלה')
const INFO = [
  { icon: MapPin, label: 'כתובת', val: 'ירושלים' },
  { icon: Clock, label: 'שעות פעילות', val: 'א׳–ה׳ 9:00–18:00' },
]

const FAQS = [
  { q:'כמה זמן לוקח המשלוח?', a:'1-5 ימי עסקים. משלוח אקספרס תוך ~24 שעות זמין לחלק מהמוצרים.' },
  { q:'האם ניתן להחזיר מוצר?', a:'כן, תוך 14 יום — בתנאי שהאריזה לא נפתחה. ביטול עסקה כרוך בדמי ביטול של 5% או 100₪.' },
  { q:'האם המוצרים כשרים לכתחילה?', a:'כן! כל המוצרים באתר מאושרים ומותאמים לציבור הדתי ונושאים תעודת כשרות.' },
  { q:'אילו אמצעי תשלום מקובלים?', a:'כרטיסי אשראי, PayPal, Bit ו-Google Pay דרך מערכת הסליקה המאובטחת.' },
  { q:'האם ניתן לאסוף מהחנות?', a:'כן, ניתן לאסוף ממשרדינו. אנא צרו קשר לתיאום מראש.' },
  { q:'מה קורה אם המוצר אזל?', a:'במקרה שמוצר שהוזמן אזל, ניצור קשר ונציע חלופה או נחזיר את התשלום במלואו.' },
]

export default function ContactPage() {
  // JSON-LD FAQPage — rich snippet Google (questions/réponses dans les résultats)
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-10 lg:px-8 py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <div className="text-center mb-8 sm:mb-12">
        <h1 className="font-semibold text-slate-900 tracking-tight mb-2 text-[30px] sm:text-[40px]">צור קשר</h1>
        <p className="text-slate-500 text-[15px] sm:text-lg">אנחנו כאן לכל שאלה — נחזור אליך תוך 24 שעות</p>
      </div>

      {/* FAQ — contenu rendu SERVEUR (SEO), comportement accordéon en îlot client */}
      <FaqAccordion faqs={FAQS} />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-8">
        {/* Form — îlot client */}
        <ContactForm />

        {/* Info — rendu serveur (texte indexable) */}
        <div className="lg:col-span-2 order-first lg:order-2 space-y-3 sm:space-y-4">
          {/* WhatsApp : vrai bouton vert (on comprend tout de suite qu'il faut cliquer) */}
          <a href={WA} target="_blank" rel="noopener noreferrer" className="wa-cta">
            <span className="wa-cta-ic"><MessageCircle className="w-6 h-6" fill="white" /></span>
            <span className="flex-1">
              <span className="block text-[17px] font-medium">שלחו לנו הודעה בוואטסאפ</span>
              <span className="block text-[13px] opacity-90">מענה מהיר בשעות הפעילות</span>
            </span>
            <span className="wa-cta-arrow" aria-hidden>←</span>
          </a>
          {INFO.map(({ icon: Icon, label, val, href }) => {
            const inner = (
              <>
                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center shrink-0"><Icon className="w-5 h-5 text-primary-500" /></div>
                <div>
                  <p className="text-[12px] text-slate-400 mb-0.5">{label}</p>
                  <p className="font-medium text-[15px] text-slate-800">{val}</p>
                </div>
              </>
            )
            const cls = "bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 flex items-center gap-4 hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all"
            return href
              ? <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
              : <div key={label} className={cls}>{inner}</div>
          })}
          <div className="flex justify-center pt-2">
            <img src="/logo.png" alt="טאטעפון" className="h-12 w-auto object-contain opacity-90" />
          </div>
        </div>
      </div>
    </div>
  )
}