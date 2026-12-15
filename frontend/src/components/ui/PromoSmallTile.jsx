import Link from 'next/link'
import { ArrowLeft, BadgeCheck, Truck, Gift, Star, Headphones, ShieldCheck, Percent, Phone, Sparkles, Heart, Wrench, CreditCard, Clock } from 'lucide-react'

// Petite tuile du bloc promo de l'accueil — entièrement réglable dans Admin > Banners > Promo tiles :
// badge, titre (2 lignes), texte du lien, lien, couleur, icône — ou une image à la place.

export const TILE_THEMES = {
  green:  { label: 'Green',  bg: 'linear-gradient(135deg,#D8F2E5,#B6E5CC)', fg: '#064E3B', pill: 'linear-gradient(135deg,#34D399,#059669)', ring: 'rgba(16,185,129,0.18)', icon: '#047857' },
  gold:   { label: 'Gold',   bg: 'linear-gradient(135deg,#FDF0D5,#F7D9A0)', fg: '#6B4410', pill: 'linear-gradient(135deg,#F7D774,#E2A93B 45%,#B7791F)', ring: 'rgba(226,169,59,0.22)', icon: '#B7791F' },
  brand:  { label: 'Terracotta', bg: 'linear-gradient(135deg,#FBE3D6,#F2C2A8)', fg: '#5B2A17', pill: 'linear-gradient(135deg,#E0957A,#CC785C 50%,#9D4B2E)', ring: 'rgba(204,120,92,0.2)', icon: '#9D4B2E' },
  blue:   { label: 'Blue',   bg: 'linear-gradient(135deg,#DCEBFF,#BCD6FB)', fg: '#1E3A8A', pill: 'linear-gradient(135deg,#60A5FA,#2563EB)', ring: 'rgba(37,99,235,0.16)', icon: '#1D4ED8' },
  purple: { label: 'Purple', bg: 'linear-gradient(135deg,#EDE4FF,#D8C8FB)', fg: '#4C1D95', pill: 'linear-gradient(135deg,#A78BFA,#7C3AED)', ring: 'rgba(124,58,237,0.16)', icon: '#6D28D9' },
  rose:   { label: 'Red',    bg: 'linear-gradient(135deg,#FFE1E1,#FBC2C2)', fg: '#7F1D1D', pill: 'linear-gradient(135deg,#F87171,#DC2626)', ring: 'rgba(220,38,38,0.15)', icon: '#B91C1C' },
  dark:   { label: 'Dark',   bg: 'linear-gradient(135deg,#3A2A22,#2A1C16)', fg: '#FFFFFF', pill: 'linear-gradient(135deg,#E0957A,#CC785C)', ring: 'rgba(255,255,255,0.12)', icon: '#F2C2A8' },
}

export const TILE_ICONS = { BadgeCheck, Truck, Gift, Star, Headphones, ShieldCheck, Percent, Phone, Sparkles, Heart, Wrench, CreditCard, Clock }

// Valeurs par défaut = les 2 tuiles d'origine (rien ne change tant que l'admin ne modifie pas)
export const DEFAULT_SMALL_TILES = {
  kosher:   { badge: 'כשרות מוסמכת', title: 'כל המכשירים\nכשרים לכתחילה', cta: 'לכשרים', link: '/products?isKosher=true', theme: 'green', icon: 'BadgeCheck' },
  shipping: { badge: 'משלוח חינם',   title: 'מעל ₪500\nעד הבית',         cta: 'להתחיל לקנות', link: '/products', theme: 'gold', icon: 'Truck' },
}

export function resolveTile(key, t = {}) {
  const d = DEFAULT_SMALL_TILES[key] || DEFAULT_SMALL_TILES.kosher
  // champ jamais enregistré → valeur d'origine ; champ vidé exprès par l'admin → reste vide (ex. pas de badge)
  const pick = (k) => (t[k] !== undefined && t[k] !== null ? t[k] : d[k])
  return { hidden: !!t.hidden, image: t.image || '', link: t.link || d.link, badge: pick('badge'), title: pick('title'), cta: pick('cta'),
           theme: TILE_THEMES[t.theme] ? t.theme : d.theme, icon: TILE_ICONS[t.icon] ? t.icon : d.icon }
}

export default function PromoSmallTile({ tile, className = '', preview = false }) {
  const t = tile
  const Comp = preview ? 'div' : Link
  if (t.image) {
    return (
      <Comp href={t.link || '/products'} className={`pb-tile group relative overflow-hidden rounded-3xl bg-slate-100 ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.image} alt={t.title?.replace(/\n/g, ' ') || ''} className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      </Comp>
    )
  }
  const th = TILE_THEMES[t.theme] || TILE_THEMES.green
  const Icon = TILE_ICONS[t.icon] || BadgeCheck
  const lines = String(t.title || '').split('\n').slice(0, 3)
  return (
    <Comp href={t.link || '/products'} className={`pb-tile group relative overflow-hidden rounded-3xl p-4 sm:p-7 flex items-center gap-5 ${className}`}
      style={{ background: th.bg, color: th.fg }}>
      <div className="flex-1 min-w-0">
        {t.badge && (
          <span className="inline-flex items-center gap-1.5 text-white text-[11px] sm:text-[12px] font-semibold px-2.5 sm:px-3 py-1 rounded-full" style={{ background: th.pill }}>
            <Icon className="w-3.5 h-3.5" />{t.badge}
          </span>
        )}
        <h4 className="font-black text-[18px] sm:text-[28px] leading-[1.15] mt-3 mb-2">
          {lines.map((l, i) => <span key={i}>{l}{i < lines.length - 1 && <br />}</span>)}
        </h4>
        {t.cta && <span className="inline-flex items-center gap-1 font-semibold text-[13px] sm:text-[14px]">{t.cta} <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" /></span>}
      </div>
      <span className="pb-icon hidden sm:flex w-24 h-24 sm:w-28 sm:h-28 rounded-full items-center justify-center flex-shrink-0" style={{ background: th.ring }}>
        <Icon className="w-12 h-12 sm:w-14 sm:h-14" style={{ color: th.icon }} />
      </span>
    </Comp>
  )
}
