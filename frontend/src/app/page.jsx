import { Sparkles, Flame, Shield, Truck, RotateCcw, BadgeCheck, MessageCircle, Mail, Clock, ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import HomeHero from '@/components/ui/HomeHero'
import BrandsStrip from '@/components/ui/BrandsStrip'
import SectionHeader from '@/components/ui/SectionHeader'
import ProductCarousel from '@/components/ui/ProductCarousel'
import ProductCard from '@/components/product/ProductCard'
import PromoBento from '@/components/ui/PromoBento'
import ShowcasePanels from '@/components/ui/ShowcasePanels'
import SectionDivider from '@/components/ui/SectionDivider'
import Reveal from '@/components/ui/Reveal'
import WishlistSection from '@/components/ui/WishlistSection'
import RecommendedSection from '@/components/ui/RecommendedSection'
import productService from '@/services/productService'

export const revalidate = 120

// canonical uniquement sur la home (dans le layout, toutes les pages en hériteraient)
export const metadata = { alternates: { canonical: '/' } }

const W = 'max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-8'

export default async function HomePage() {
  // Fetch SERVEUR en parallèle (SEO + rapide)
  const [newP, kosherP, topP, bestP, saleP, settings] = await Promise.all([
    productService.getAll({ sort:'-createdAt',   limit:10 }),
    productService.getAll({ isKosher:'true', sort:'-reviewCount', limit:12 }),
    productService.getTopRated(12),        // ← vraie route top-rated (featured + rating)
    productService.getBestsellers(10),     // ← vraie route bestsellers (featured + ventes)
    productService.getAll({ sale:'true',   limit:10 }),
    productService.getPublicSettings(),    // tuiles promo (images uploadées en admin)
  ])

  const newProducts    = newP?.products    || []
  const kosherProducts = kosherP?.products || []
  const topRated       = topP?.products    || []
  const bestSellers    = bestP?.products   || []
  const saleProducts   = saleP?.products   || []

  return (
    <div className="min-h-screen">
      {/* Hero : liste כל המחלקות (ouverte, repliable) + bannière */}
      <HomeHero />
      <div className="mt-6"><BrandsStrip /></div>

      {/* Promos — avant les nouveautés, seulement s'il y a des produits en promo */}
      {saleProducts.length > 0 && (
        <Reveal as="section" className="py-14 sec-bg sec-bg-sale sec-wave rv-cards-left">
          <div className={`${W} mb-6`}>
            <SectionHeader icon={Flame} anim="flame" iconColor="text-red-500"
              label="מבצעים חמים" title="מחיר" gradientWord="מיוחד 🔥"
              gradientColors="#EF4444, #F97316"
              description="הנחות גדולות לזמן מוגבל"
              linkTo="/products?sale=true" linkLabel="כל המבצעים" />
          </div>
          <div className={W}><ProductCarousel products={saleProducts} /></div>
        </Reveal>
      )}
      {saleProducts.length > 0 && <SectionDivider href="/products?sale=true" label="לכל המבצעים" />}

      {/* New arrivals */}
      <Reveal as="section" className="py-14 sec-bg sec-bg-new rv-cards-alt">
        <div className={`${W} mb-6`}>
          <SectionHeader icon={Sparkles} anim="sparkle" iconColor="text-primary-500"
            label="מה חדש" title="מוצרים" gradientWord="חדשים"
            gradientColors="var(--primary-dark), var(--primary-light)"
            description="הגיעו עכשיו למחסן שלנו"
            linkTo="/products?sort=-createdAt" linkLabel="כל המוצרים" />
        </div>
        <div className={W}>
          <div className="products-grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 items-stretch">
            {newProducts.map((p,i) => <ProductCard key={p._id} product={p} index={i} forceNew />)}
          </div>
        </div>
      </Reveal>

      <SectionDivider href="/products?sort=-createdAt" label="לכל המוצרים החדשים" />

      {/* רבי מכר + הכי מדורגים — vitrine : n°1 en grand + n°2-3 */}
      {(bestSellers.length > 0 || topRated.length > 0) && (
        <>
          <Reveal as="section" className="py-14 sec-bg sec-bg-showcase sec-wave">
            <div className={W}><ShowcasePanels bestSellers={bestSellers} topRated={topRated} /></div>
          </Reveal>
          <SectionDivider href="/products?sort=-salesCount" label="לכל רבי המכר" />
        </>
      )}

      {/* Promo — bento : grande tuile promos (vraies données) + כשר + משלוח חינם */}
      <Reveal as="section" className="py-10 rv-bento">
        <PromoBento saleProducts={saleProducts} tiles={settings?.promoTiles} />
      </Reveal>

      {/* Kosher */}
      {kosherProducts.length > 0 && (
        <Reveal as="section" className="py-14 sec-bg sec-bg-kosher sec-wave rv-cards-right">
          <div className={`${W} mb-6`}>
            <SectionHeader icon={BadgeCheck} anim="shine" iconColor="text-emerald-600"
              label="מוצרים כשרים" title="הכל" gradientWord="כשר"
              gradientColors="#059669, #34D399"
              description="כל המוצרים מאושרים ומוסמכים — כשר לכתחילה"
              linkTo="/products?isKosher=true" linkLabel="כל הכשרים" />
          </div>
          <div className={W}><ProductCarousel products={kosherProducts} /></div>
        </Reveal>
      )}
      {kosherProducts.length > 0 && <SectionDivider href="/products?isKosher=true" label="לכל המוצרים הכשרים" />}


      {/* Recommended — CLIENT (localStorage visited) */}
      <RecommendedSection />

      {/* Wishlist — CLIENT (store) */}
      <WishlistSection />

      {/* Trust + Contact fused */}
      <section className="py-6">
        <div className={W}>
          <div className="rounded-3xl overflow-hidden" style={{ background:'linear-gradient(135deg,#1E3A8A 0%,var(--primary-dark) 60%,var(--primary) 100%)' }}>
            <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-white/10">
              {[
                { icon:Truck,      title:'משלוח חינם',   sub:'מעל ₪500' },
                { icon:BadgeCheck, title:'כשרות מוסמכת', sub:'כל המוצרים' },
                { icon:Shield,     title:'תשלום מאובטח', sub:'SSL מוצפן' },
                { icon:RotateCcw,  title:'החזרה 14 יום', sub:'ללא שאלות' },
              ].map(({ icon:Icon, title, sub }, i) => (
                <div key={title} className={`flex items-center gap-3 px-4 py-4 ${i%2===0?'border-r border-white/10':''} ${i<2?'border-b lg:border-b-0 border-white/10':''}`}>
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0"><Icon className="w-4 h-4 text-white" /></div>
                  <div><p className="font-black text-[12px] sm:text-[13px] text-white leading-tight">{title}</p><p className="text-[10px] text-primary-200 mt-0.5">{sub}</p></div>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-5">
              <div>
                <p className="font-black text-white text-[15px]">💬 צריכים עזרה?</p>
                <p className="text-primary-200 text-[12px] mt-0.5">צוות מומחים זמין לכל שאלה</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                {/* Mêmes coordonnées que la page /contact */}
                {[
                  { icon:MessageCircle, label:'וואטסאפ', val:'שלחו לנו הודעה',         href:'https://wa.me/972549784224' },
                  { icon:Mail,          label:'אימייל',  val:'tataphone@outlook.com',  href:'mailto:tataphone@outlook.com' },
                  { icon:Clock,         label:'שעות',    val:'א׳–ה׳ 9:00–18:00' },
                ].map(({ icon:Icon, label, val, href }) => {
                  const inner = (
                    <>
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><Icon className="w-3.5 h-3.5 text-white" /></div>
                      <div><p className="text-[9px] text-primary-200 font-bold uppercase tracking-wide">{label}</p><p className="text-[12px] font-bold text-white" dir={href?.startsWith('mailto') ? 'ltr' : undefined}>{val}</p></div>
                    </>
                  )
                  const cls = "flex items-center gap-2.5 bg-white/10 rounded-xl px-4 py-2.5 flex-1 sm:flex-initial"
                  return href
                    ? <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className={`${cls} hover:bg-white/20 transition-colors`}>{inner}</a>
                    : <div key={label} className={cls}>{inner}</div>
                })}
              </div>
              <Link href="/contact" className="flex-shrink-0 w-full sm:w-auto">
                <button className="flex items-center justify-center gap-2 bg-white font-bold text-[13px] px-5 py-2.5 rounded-full hover:shadow-md hover:-translate-y-0.5 transition-all w-full sm:w-auto" style={{ color:'var(--primary-deep)' }}>
                  שלח הודעה <ArrowLeft className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}