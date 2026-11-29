'use client'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, Mail, MapPin, Clock, Send, ChevronDown } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '@/services/api'
import SEO from '../components/common/SEO'

const INFO = [
  { icon:MessageCircle, label:'וואטסאפ', val:'שלחו לנו הודעה', href:'https://wa.me/972549784224' },
  { icon:Mail,  label:'אימייל',       val:'tataphone@outlook.com', href:'mailto:tataphone@outlook.com' },
  { icon:MapPin,label:'כתובת',        val: 'ירושלים'},
  { icon:Clock, label:'שעות פעילות', val:"א׳–ה׳ 9:00–18:00" },
]

const FAQS = [
  { q:'כמה זמן לוקח המשלוח?',          a:'1-5 ימי עסקים. משלוח אקספרס תוך ~24 שעות זמין לחלק מהמוצרים.' },
  { q:'האם ניתן להחזיר מוצר?',          a:'כן, תוך 14 יום — בתנאי שהאריזה לא נפתחה. ביטול עסקה כרוך בדמי ביטול של 5% או 100₪.' },
  { q:'האם המוצרים כשרים לכתחילה?',    a:'כן! כל המוצרים באתר מאושרים ומותאמים לציבור הדתי ונושאים תעודת כשרות.' },
  { q:'אילו אמצעי תשלום מקובלים?',     a:'כרטיסי אשראי, PayPal, Bit ו-Google Pay דרך מערכת הסליקה המאובטחת.' },
  { q:'האם ניתן לאסוף מהחנות?',        a:'כן, ניתן לאסוף ממשרדינו ברחוב הרצל 12, תל אביב. אנא צרו קשר לתיאום מראש.' },
  { q:'מה קורה אם המוצר אזל?',         a:'במקרה שמוצר שהוזמן אזל, ניצור קשר ונציע חלופה או נחזיר את התשלום במלואו.' },
]

function FaqItem({ q, a, index }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.div initial={{opacity:0,y:6}} whileInView={{opacity:1,y:0}}
      viewport={{once:true}} transition={{delay:index*0.05}}>
      <div className={`bg-white rounded-2xl border transition-all overflow-hidden
        ${open ? 'border-primary-200 shadow-[0_4px_16px_rgba(59,130,246,0.08)]' : 'border-slate-100 hover:border-primary-100'}`}>
        <button onClick={() => setOpen(v => !v)}
          className="w-full flex items-center justify-between p-5 text-right">
          <div className="flex items-center gap-3">
            <div className={`w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors
              ${open ? 'bg-primary-600' : 'bg-primary-100'}`}>
              <span className={`font-black text-[12px] transition-colors ${open ? 'text-white' : 'text-primary-600'}`}>?</span>
            </div>
            <p className="font-bold text-[14px] text-slate-800">{q}</p>
          </div>
          <ChevronDown className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform mr-2 ${open ? 'rotate-180' : ''}`}/>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}}
              exit={{height:0,opacity:0}} transition={{duration:0.2}}>
              <div className="px-5 pb-5 pt-0">
                <div className="bg-primary-50 rounded-xl p-4 mr-10">
                  <p className="text-[13px] text-slate-600 leading-6">{a}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

function FaqSection() {
  const [open, setOpen] = useState(false)
  return (
    <div id="faq" className="mb-12">
      <button onClick={() => setOpen(v => !v)}
        className="flex items-center justify-between w-full mb-0 group">
        <div className="flex items-center gap-3">
          <div className="sh-bar"/>
          <h2 className="font-black text-slate-900" style={{fontSize:26}}>שאלות נפוצות</h2>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all
          ${open ? 'bg-primary-50 border-primary-200 text-primary-600' : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-primary-200'}`}>
          <span className="text-[13px] font-semibold">{open ? 'סגור' : 'הצג שאלות'}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`}/>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}}
            exit={{height:0,opacity:0}} transition={{duration:0.25}} className="overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
              {FAQS.map((f, i) => <FaqItem key={i} {...f} index={i}/>)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ContactPage() {
  const [form, setForm]     = useState({ name:'', email:'', phone:'', message:'' })
  const [loading, setLoading] = useState(false)
  const set = k => e => setForm(p => ({ ...p, [k]:e.target.value }))

  const submit = async (e) => {
    e.preventDefault(); setLoading(true)
    try {
      await api.post('/contact', form)
      toast.success('הודעתך נשלחה! נחזור אליך בהקדם 🙏')
      setForm({ name:'', email:'', phone:'', message:'' })
    } catch { toast.error('שגיאה בשליחה, נסה שנית') }
    finally { setLoading(false) }
  }

  return (
    <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-16 py-12">
      
      <SEO title="צור קשר" description="צרו איתנו קשר — צוות מומחים זמין" path="/contact" />
      
      <div className="text-center mb-12">
        <h1 className="font-black text-slate-900 tracking-tight mb-3" style={{ fontSize:40 }}>💬 צור קשר</h1>
        <p className="text-slate-500 text-lg">אנחנו כאן לכל שאלה — נחזור אליך תוך 24 שעות</p>
      </div>

      {/* FAQ section — collapsible */}
      <FaqSection />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Form — first on mobile */}
        <form onSubmit={submit} className="lg:col-span-3 lg:order-1 bg-white rounded-2xl border border-slate-100 p-8 shadow-[0_4px_16px_rgba(0,0,0,0.05)] space-y-5">
          <h2 className="font-black text-[22px] text-slate-900 mb-2">שלח לנו הודעה</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">שם מלא</label>
              <input type="text" value={form.name} onChange={set('name')} required className="input" dir="rtl" placeholder="ישראל ישראלי" />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">טלפון</label>
              <input type="tel" value={form.phone} onChange={set('phone')} className="input" dir="rtl" placeholder="050-0000000" />
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">אימייל</label>
            <input type="email" value={form.email} onChange={set('email')} required className="input" dir="rtl" placeholder="your@email.com" />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">הודעה</label>
            <textarea value={form.message} onChange={set('message')} required rows={5} dir="rtl"
              className="input resize-none" placeholder="כתוב כאן את הודעתך..." style={{ minHeight:130 }} />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full py-3 text-[15px] justify-center">
            <Send className="w-4 h-4" />
            {loading ? 'שולח...' : 'שלח הודעה'}
          </button>
        </form>

        {/* Info — second on mobile, right col on desktop */}
        <div className="lg:col-span-2 lg:order-2 space-y-4">
          {INFO.map(({ icon:Icon, label, val, href }) => {
            const inner = (
              <>
                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-primary-500" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
                  <p className="font-bold text-[15px] text-slate-800">{val}</p>
                </div>
              </>
            )
            const cls = "bg-white rounded-2xl border border-slate-100 p-5 flex items-center gap-4 hover:shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all"
            return (
              <motion.div key={label}
                initial={{ opacity:0, x:10 }} whileInView={{ opacity:1, x:0 }} viewport={{ once:true }}>
                {href
                  ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
                  : <div className={cls}>{inner}</div>}
              </motion.div>
            )
          })}
          <img src='logo.png' />
        </div>
      </div>
    </div>
  )
}