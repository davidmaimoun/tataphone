import Link from 'next/link'
import ProductCarousel from '@/components/ui/ProductCarousel'
import Reveal from '@/components/ui/Reveal'
import Countdown from '@/components/ui/Countdown'

// Section d'accueil d'une campagne promo (Admin > Promotions).
// 3 styles de titre au choix par campagne : banner (A, bannière rouge), coupon (B, ticket), title (C, grand titre animé).

function discountLabel(c) {
  if (c.mode === 'percent') return { big: `${Math.round(c.value)}%-`, small: 'הנחה' }
  if (c.mode === 'amount') return { big: `₪${Math.round(c.value)}-`, small: 'הנחה' }
  return { big: 'מבצע', small: '' }
}

function defaultSubtitle(c) {
  if (c.subtitle) return c.subtitle
  if (c.mode === 'percent') return `${Math.round(c.value)}% הנחה על כל מוצרי המבצע`
  if (c.mode === 'amount') return `₪${Math.round(c.value)} הנחה על כל מוצרי המבצע`
  return 'מחירים מיוחדים לזמן מוגבל'
}

export default function PromoCampaignSection({ campaign, products, W }) {
  if (!products?.length) return null
  const d = discountLabel(campaign)
  const sub = defaultSubtitle(campaign)
  const href = `/products?promo=${campaign._id}`
  const style = campaign.style || 'banner'
  const end = campaign.endDate || null

  return (
    <Reveal as="section" className="py-10 rv-cards-left">
      <div className={`${W} mb-6`}>
        {style === 'banner' && (
          <div className="promo-a">
            <div className="promo-a-row">
              <div className="promo-a-stamp"><b dir="ltr">{d.big.replace(/^(.*)-$/, '-$1')}</b>{d.small && <small>{d.small}</small>}</div>
              <div className="min-w-0">
                <h2 className="promo-a-title">{campaign.name}</h2>
                <p className="promo-a-sub">{sub}</p>
                <Link href={href} className="promo-a-btn">לכל מוצרי המבצע ←</Link>
              </div>
              {end && <div className="promo-a-side"><p>המבצע מסתיים בעוד</p><Countdown end={end} tone="glass" /></div>}
            </div>
          </div>
        )}

        {style === 'coupon' && (
          <div className="promo-b">
            <div className="promo-b-stub"><b dir="ltr">{d.big.replace(/^(.*)-$/, '-$1')}</b>{d.small && <small>על כל המבצע</small>}</div>
            <div className="promo-b-body">
              <div className="min-w-0">
                <span className="promo-b-tag">🔥 מבצע לזמן מוגבל</span>
                <h2 className="promo-b-title">{campaign.name}</h2>
                <p className="promo-b-sub">{sub}</p>
              </div>
              <div className="promo-b-side">
                {end && <Countdown end={end} tone="dark" />}
                <Link href={href} className="promo-b-btn">לכל המבצע ←</Link>
              </div>
            </div>
          </div>
        )}

        {style === 'title' && (
          <div className="promo-c">
            <span className="promo-c-kick">🔥 מבצע לזמן מוגבל{campaign.mode !== 'price' && <> · <span dir="ltr">{d.big.replace(/^(.*)-$/, '-$1')}</span></>}</span>
            <h2 className="promo-c-title">{campaign.name}</h2>
            <p className="promo-c-sub">{sub}</p>
            <div className="promo-c-line">{end ? <Countdown end={end} tone="light" /> : <Link href={href} className="promo-c-link">לכל מוצרי המבצע ←</Link>}</div>
          </div>
        )}
      </div>
      <div className={W}><ProductCarousel products={products} /></div>
    </Reveal>
  )
}
