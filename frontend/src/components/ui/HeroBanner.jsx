'use client'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react'
import { useState, useEffect } from 'react'

const SLIDES = [
  {
    tag: 'חדש בחנות', title: 'הטלפון', highlight: 'הכשר', end: '\nשחיפשת',
    sub: 'מגוון מכשירים מאושרים במחירים הטובים ביותר',
    cta: 'גלה סמארטפונים', cta2: '🔥 מבצעים',
    ctaTo: '/products?category=סמארטפונים', cta2To: '/products?sale=true',
    bg: 'from-primary-50 via-white to-orange-50',
    accent: 'var(--primary-dark)', accentLight: 'var(--primary-border)',
    products: [
      { img:'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&h=500&fit=crop', name:'iPhone 15 Pro', price:'₪4,990', badge:'חדש!' },
      { img:'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400&h=500&fit=crop', name:'Galaxy S24', price:'₪3,990', badge:null },
      { img:'https://images.unsplash.com/photo-1663499482523-1c0c1bae4ce1?w=400&h=500&fit=crop', name:'iPhone 14', price:'₪2,990', badge:'-14%' },
    ],
  },
  {
    tag: 'מצלמות מקצועיות', title: 'צלם', highlight: 'רגעים', end: '\nבלתי נשכחים',
    sub: 'Canon, Sony, GoPro — כל המצלמות המובילות',
    cta: 'גלה מצלמות', cta2: 'ראה מבצעים',
    ctaTo: '/products?category=מצלמות', cta2To: '/products?sale=true',
    bg: 'from-orange-50 via-white to-primary-50',
    accent: 'var(--primary)', accentLight: 'var(--primary-border)',
    products: [
      { img:'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&h=500&fit=crop', name:'Canon EOS R50', price:'₪2,290', badge:'-18%' },
      { img:'https://images.unsplash.com/photo-1502982720700-bfff97f2ecac?w=400&h=500&fit=crop', name:'Sony Alpha A7', price:'₪4,490', badge:'חדש!' },
      { img:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=400&h=500&fit=crop', name:'GoPro 12', price:'₪1,490', badge:null },
    ],
  },
  {
    tag: 'אוזניות פרמיום', title: 'סאונד', highlight: 'שמשנה', end: '\nהכל',
    sub: 'ביטול רעשים מתקדם. קול נקי. חוויה אחרת לגמרי.',
    cta: 'גלה אוזניות', cta2: 'TOP 10',
    ctaTo: '/products?category=אוזניות', cta2To: '/products?sort=-rating',
    bg: 'from-primary-50 via-white to-orange-50',
    accent: 'var(--primary-deep)', accentLight: 'var(--primary-border)',
    products: [
      { img:'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=400&h=500&fit=crop', name:'Sony XM5', price:'₪1,190', badge:'-20%' },
      { img:'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400&h=500&fit=crop', name:'AirPods Pro 2', price:'₪990', badge:'TOP' },
      { img:'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&h=500&fit=crop', name:'Bose QC45', price:'₪1,090', badge:'-22%' },
    ],
  },
]
const N = SLIDES.length

export default function HeroBanner() {
  const [cur, setCur] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setCur(c => (c + 1) % N), 6500)
    return () => clearInterval(t)
  }, [])
  const prev = () => setCur(c => (c - 1 + N) % N)
  const next = () => setCur(c => (c + 1) % N)
  const s = SLIDES[cur]

  return (
    <section className="hero-animated-bg relative overflow-hidden transition-all duration-700">
      <style>{`
        .hero-animated-bg {
          background: linear-gradient(90deg, #F4E1D2, #DBA575, #E0B088, #F4E4D6, #DBA575);
          background-size: 300% 100%;
          animation: heroGradientDrift 7s ease-in-out infinite;
        }
        @keyframes heroGradientDrift {
          0%, 100% { background-position: 0% 50%; }
          50%      { background-position: 100% 50%; }
        }
        /* Respecte le confort visuel : pas d'animation si l'utilisateur l'a désactivée */
        @media (prefers-reduced-motion: reduce) {
          .hero-animated-bg { animation: none; }
        }
      `}</style>
      <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage:'linear-gradient(#000 1px,transparent 1px),linear-gradient(90deg,#000 1px,transparent 1px)', backgroundSize:'52px 52px' }} />
      <div className="absolute pointer-events-none transition-all duration-700" style={{ width:600, height:600, top:-180, right:-120, borderRadius:'50%', background:`radial-gradient(circle, ${s.accent}20 0%, transparent 65%)` }} />

      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-8 py-12 lg:py-20">
        <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-14 lg:min-h-[420px]">
          {/* Text */}
          <div className="flex-1 text-right w-full lg:max-w-lg z-10">
            <AnimatePresence mode="wait">
              <motion.div key={`text-${cur}`} initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }} transition={{ duration:0.38, ease:[0.22,1,0.36,1] }}>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5 text-[12px] font-semibold" style={{ background:'rgba(255,255,255,0.6)', color:s.accent, border:`1px solid rgba(255,255,255,0.8)` }}>
                  <Zap className="w-3.5 h-3.5" style={{ fill: s.accent }} />{s.tag}
                </div>
                <h1 className="font-black leading-[1.04] tracking-tight mb-5 text-slate-900 whitespace-pre-line" style={{ fontSize:'clamp(34px,5vw,62px)' }}>
                  {s.title}{' '}
                  <span style={{ WebkitTextFillColor:'transparent', WebkitBackgroundClip:'text', backgroundClip:'text', backgroundImage:`linear-gradient(135deg,${s.accent},${s.accent}88)` }}>{s.highlight}</span>
                  {s.end}
                </h1>
                <p className="text-base lg:text-lg text-slate-500 leading-7 lg:min-h-[56px] max-w-md">{s.sub}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Mobile single card — verre dépoli */}
          <div className="flex lg:hidden justify-center w-full">
            <AnimatePresence mode="wait">
              <motion.div key={`mob-${cur}`} initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0, scale:0.97 }} transition={{ duration:0.3 }}
                className="relative rounded-2xl bg-white/40 backdrop-blur-md border border-white/60 p-3 flex flex-col" style={{ width:260, boxShadow:'0 14px 40px rgba(0,0,0,0.14)' }}>
                {s.products[1].badge && <span className="absolute top-3 left-3 z-10 text-[10px] font-black text-white rounded-full px-2 py-0.5" style={{ background:`linear-gradient(135deg,${s.accent},${s.accent}cc)` }}>{s.products[1].badge}</span>}
                <div className="w-full flex items-center justify-center" style={{ height:260 }}><img src={s.products[1].img} alt={s.products[1].name} className="w-full h-full object-contain mix-blend-multiply" /></div>
                <p className="text-[13px] font-semibold text-slate-800 text-center truncate mt-1">{s.products[1].name}</p>
                <p className="price-num text-center mt-0.5" style={{ fontSize:18 }}>{s.products[1].price}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Desktop 3 cards — verre dépoli */}
          <div className="hidden lg:block shrink-0" style={{ minWidth:600 }}>
            <AnimatePresence mode="wait">
              <motion.div key={`cards-${cur}`} initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:20 }} transition={{ duration:0.35, ease:[0.22,1,0.36,1] }} className="flex items-end gap-4">
                {s.products.map((p, i) => (
                  <div key={i} className="relative rounded-2xl bg-white/40 backdrop-blur-md cursor-pointer group hover:-translate-y-2 transition-transform duration-300 p-2.5 flex flex-col"
                    style={{ width: i===1?220:185, flexShrink:0, boxShadow: i===1?'0 16px 48px rgba(0,0,0,0.16)':'0 8px 32px rgba(0,0,0,0.10)', border: i===1?`2px solid ${s.accentLight}`:'1px solid rgba(255,255,255,0.6)', marginBottom: i===1?24:0 }}>
                    {p.badge && <span className="absolute top-3 left-3 z-10 text-[10px] font-black text-white rounded-full px-2 py-0.5" style={{ background:`linear-gradient(135deg,${s.accent},${s.accent}cc)` }}>{p.badge}</span>}
                    <div className="w-full flex items-center justify-center" style={{ height: i===1?240:200 }}><img src={p.img} alt={p.name} className="w-full h-full object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105" /></div>
                    <p className="text-[12px] font-semibold text-slate-800 text-center truncate mt-1.5">{p.name}</p>
                    <p className="price-num text-center mt-0.5" style={{ fontSize: i===1?17:15 }}>{p.price}</p>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Arrows — RTL: ChevronRight=prev(right), ChevronLeft=next(left) */}
      {[{ fn:prev, icon:ChevronRight, pos:'right-3' }, { fn:next, icon:ChevronLeft, pos:'left-3' }].map(({ fn, icon:Icon, pos }, idx) => (
        <button key={idx} onClick={fn} className={`absolute ${pos} top-1/2 -translate-y-1/2 w-9 h-9 bg-white/90 hover:bg-white rounded-full shadow border border-slate-200 flex items-center justify-center transition-all z-20`}>
          <Icon className="w-4 h-4 text-slate-600" />
        </button>
      ))}

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
        {SLIDES.map((_,i) => (
          <button key={i} onClick={() => setCur(i)} className="rounded-full transition-all duration-300" style={{ width:i===cur?24:8, height:8, background:i===cur?s.accent:'#CBD5E1' }} />
        ))}
      </div>
    </section>
  )
}