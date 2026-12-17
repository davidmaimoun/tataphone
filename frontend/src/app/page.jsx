import { Sparkles, Flame, Shield, Truck, RotateCcw, BadgeCheck, MessageCircle, Mail, Clock, ArrowLeft, Smartphone, Tablet, Music2, Signal } from 'lucide-react'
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
import PromoCampaignSection from '@/components/ui/PromoCampaignSection'
import { categoryHref } from '@/lib/seo'

export const revalidate = 120

// canonical uniquement sur la home (dans le layout, toutes les pages en hériteraient)
export const metadata = { alternates: { canonical: '/' } }

const W = 'max-w-[1440px] mx-auto px-2 sm:px-6 lg:px-8'

export default async function HomePage() {
  // Fetch SERVEUR en parallèle (SEO + rapide)
  const [newP, kosherP, topP, bestP, saleP, settings, nokiaP, cellP, tabP, playP] = await Promise.all([
    // « חדשים » : produits nouveaux (30 jours) + ceux que l'admin garde « Always » ; sinon les plus récents
    productService.getAll({ new:'true', sort:'-createdAt', limit:10 }).then(r => (r?.products?.length ? r : productService.getAll({ sort:'-createdAt', limit:10 }))),
    productService.getAll({ isKosher:'true', sort:'-reviewCount', limit:12 }),
    productService.getTopRated(12),        // ← vraie route top-rated (featured + rating)
    productService.getBestsellers(10),     // ← vraie route bestsellers (featured + ventes)
    productService.getAll({ sale:'true',   limit:40 }),
    productService.getPublicSettings(),    // tuiles promo (images uploadées en admin)
    // Carrousels par marque / catégorie (sous la section כשר) — toujours du plus récent au plus ancien
    productService.getAll({ q:'nokia',      sort:'-createdAt', limit:24 }),
    productService.getAll({ cat:'סלולר',    sort:'-createdAt', limit:10 }),
    productService.getAll({ cat:'טאבלטים',  sort:'-createdAt', limit:10 }),
    productService.getAll({ cat:'נגנים',    sort:'-createdAt', limit:10 }),
  ])

  // Campagnes promo (Admin > Promotions) affichées en PREMIER sur l'accueil, chacune avec son titre
  const [promos, brandLogos] = await Promise.all([productService.getPromotions(), productService.getBrandLogos()])
  const campaigns = (promos || []).filter(c => c.kind === 'campaign' && c.showOnHome && c.productCount > 0)
  const campaignProducts = await Promise.all(campaigns.map(c => productService.getAll({ promo: c._id, limit: 24 }).then(d => d?.products || [])))
  const inCampaign = new Set(campaignProducts.flat().map(p => p._id))


  const newProducts    = newP?.products    || []
  const kosherProducts = kosherP?.products || []
  const topRated       = topP?.products    || []
  const bestSellers    = bestP?.products   || []
  // « מבצעים » : les autres produits en promo (prix spéciaux), sans ceux déjà montrés dans une campagne
  const saleProducts   = (saleP?.products || []).filter(p => !inCampaign.has(p._id)).slice(0, 12)
  // Nokia : le champ brand est souvent vide → on garde les produits dont la marque OU le nom contient Nokia
  const isNokia = p => /nokia|נוקיה/i.test(`${p.brand || ''} ${p.name || ''} ${p.nameEn || ''}`)
  const nokiaProducts  = (nokiaP?.products || []).filter(isNokia).slice(0, 10)

  // Sections affichées seulement s'il y a des produits en base
  const shelves = [
    { key:'nokia', products: nokiaProducts, icon: Signal, anim:'pulse', color:'text-blue-600',
      label:'המותג האהוב', title:'מכשירי', word:'נוקיה', grad:'#1D4ED8, #60A5FA',
      desc:'החדשים ביותר של נוקיה — עמידים, פשוטים וכשרים', href:'/search?q=nokia', link:'כל מכשירי נוקיה', divider:'לכל מכשירי נוקיה' },
    { key:'cell', products: cellP?.products || [], icon: Smartphone, anim:'shine', color:'text-primary-600',
      label:'סלולר', title:'טלפונים', word:'סלולריים', grad:'var(--primary-dark), var(--primary-light)',
      desc:'הדגמים האחרונים שהגיעו אלינו', href: categoryHref('סלולר'), link:'כל הסלולר', divider:'לכל הטלפונים' },
    { key:'tab', products: tabP?.products || [], icon: Tablet, anim:'shine', color:'text-violet-600',
      label:'טאבלטים', title:'טאבלטים', word:'כשרים', grad:'#7C3AED, #C084FC',
      desc:'מסך גדול ותוכן מסונן ללימוד ולעבודה', href: categoryHref('טאבלטים'), link:'כל הטאבלטים', divider:'לכל הטאבלטים' },
    { key:'mp3', products: playP?.products || [], icon: Music2, anim:'pulse', color:'text-amber-600',
      label:'נגנים', title:'נגני', word:'MP3 ו-MP4', grad:'#D97706, #FBBF24',
      desc:'לשיעורים, ניגונים ומוזיקה — בלי אינטרנט', href: categoryHref('נגנים'), link:'כל הנגנים', divider:'לכל הנגנים' },
  ].filter(s => s.products.length > 0)

  return (
    <div className="min-h-screen">
      {/* Hero : liste כל המחלקות (ouverte, repliable) + bannière */}
      <HomeHero />
      <div className="mt-6"><BrandsStrip brands={brandLogos} /></div>

      {/* Campagnes promo — tout en haut, avant les nouveautés */}
      {campaigns.map((c, i) => (
        <div key={c._id}>
          <PromoCampaignSection campaign={c} products={campaignProducts[i]} W={W} />
          <SectionDivider href={`/products?promo=${c._id}`} label={`לכל מוצרי ${c.name}`} />
        </div>
      ))}

      {/* Promos — avant les nouveautés, seulement s'il y a des produits en promo */}
      {saleProducts.length > 0 && (
        <Reveal as="section" className="py-14 sec-bg sec-bg-sale sec-wave rv-cards-left">
          <div className={`${W} mb-6`}>
            <SectionHeader icon={Flame} anim="flame" iconColor="text-red-500"
              label="מבצעים חמים" title="מחיר" gradientWord="מיוחד"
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
            {newProducts.map((p,i) => <ProductCard key={p._id} product={p} index={i} />)}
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
        <PromoBento tiles={settings?.promoTiles} />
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

      {/* Carrousels Nokia / סלולר / טאבלטים / נגנים — 10 produits les plus récents, masqués si vides */}
      {shelves.map((s, i) => (
        <div key={s.key}>
          <Reveal as="section" className={`py-12 ${i % 2 === 0 ? 'rv-cards-left' : 'rv-cards-right'}`}>
            <div className={`${W} mb-6`}>
              <SectionHeader icon={s.icon} anim={s.anim} iconColor={s.color}
                label={s.label} title={s.title} gradientWord={s.word}
                gradientColors={s.grad} description={s.desc}
                linkTo={s.href} linkLabel={s.link} />
            </div>
            <div className={W}><ProductCarousel products={s.products} /></div>
          </Reveal>
          <SectionDivider href={s.href} label={s.divider} />
        </div>
      ))}


      {/* Recommended — CLIENT (localStorage visited) */}
      <RecommendedSection />

      {/* Wishlist — CLIENT (store) */}
      <WishlistSection />

      {/* Avantages (droite, bleu ciel clair) + carte d'aide WhatsApp verte (gauche) */}
      <section className="py-6">
        <div className={W}>
          <div className="trust-wrap">
            <div className="trust-box">
              {[
                { icon:Truck,      title:'איסוף עצמי או משלוח', sub:'עד הבית, לבחירתכם',       c:'#EA580C' },
                { icon:BadgeCheck, title:'מכשירים כשרים',       sub:'סלולר, נגנים וטאבלטים',   c:'#059669' },
                { icon:Shield,     title:'תשלום מאובטח',        sub:'חיבור מוצפן SSL',         c:'#2563EB' },
                { icon:RotateCcw,  title:'ביטול עסקה',          sub:'בהתאם לחוק הגנת הצרכן',   c:'#9333EA' },
              ].map(({ icon:Icon, title, sub, c }) => (
                <div key={title} className="trust-item">
                  <span className="trust-ic" style={{ color: c }}><Icon className="w-[22px] h-[22px]" strokeWidth={1.8} /></span>
                  <div><b>{title}</b><small>{sub}</small></div>
                </div>
              ))}
            </div>
            <div className="trust-help">
              <h4>צריכים עזרה?</h4>
              <p><Clock className="w-4 h-4" />אנחנו זמינים לכל שאלה · א׳–ה׳ 9:00–18:00</p>
              <a href="https://wa.me/972549784224" target="_blank" rel="noopener noreferrer" className="trust-wa">
                <MessageCircle className="w-5 h-5" />דברו איתנו בוואטסאפ
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}