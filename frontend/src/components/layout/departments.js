// Liens vers les vraies pages catégories (/c/cellular…) — meilleures pour Google que /products?category=
import { categoryHref as C } from '@/lib/seo'
import { Home, Smartphone, Music, Tablet, TrendingUp, Star, Flame, Sparkles, ShieldCheck } from 'lucide-react'


// Méga-menu « כל המחלקות » (ordre demandé)
export const DEPTS = [
  { label: 'דף הבית',      href: '/',                          Icon: Home },
  // Mis en avant (juste sous l'accueil) : promos (rouge) et nouveautés (émeraude)
  { label: 'מבצעים חמים',  href: '/products?sale=true',        Icon: Flame, hot: true },
  { label: 'חדשים',        href: '/products?new=true',         Icon: Sparkles, fresh: true },
  // cat : ouvre le panneau au survol (sous-catégories, marques, campagne) sur la liste de l'accueil
  { label: 'סלולר',        href: C('סלולר'),                   Icon: Smartphone, cat: 'סלולר' },
  { label: 'נגנים',        href: C('נגנים'),                   Icon: Music, cat: 'נגנים' },
  { label: 'טאבלטים',      href: C('טאבלטים'),                 Icon: Tablet, cat: 'טאבלטים' },
  { label: 'אביזרים',      href: C('אביזרים'),                 Icon: ShieldCheck, cat: 'אביזרים', onlyIfData: true },
  { label: 'רבי מכר',      href: '/products?sort=-salesCount', Icon: TrendingUp },
  { label: 'הכי מדורגים',  href: '/products?sort=-rating',     Icon: Star },
]

// Liens de la 2e barre
export const NAV2 = [
  { label: 'סלולר',       href: C('סלולר'),            Icon: Smartphone },
  { label: 'נגנים',       href: C('נגנים'),            Icon: Music },
  { label: 'טאבלטים',     href: C('טאבלטים'),          Icon: Tablet },
  { label: 'מבצעים חמים', href: '/products?sale=true', Icon: Flame, hot: true },
]
