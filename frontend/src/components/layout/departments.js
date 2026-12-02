// Liens vers les vraies pages catégories (/c/cellular…) — meilleures pour Google que /products?category=
import { categoryHref as C } from '@/lib/seo'
import { Home, Smartphone, Music, Tablet, TrendingUp, Star, Flame } from 'lucide-react'


// Méga-menu « כל המחלקות » (ordre demandé)
export const DEPTS = [
  { label: 'דף הבית',      href: '/',                          Icon: Home },
  { label: 'סלולר',        href: C('סלולר'),                   Icon: Smartphone },
  { label: 'נגנים',        href: C('נגנים'),                   Icon: Music },
  { label: 'טאבלטים',      href: C('טאבלטים'),                 Icon: Tablet },
  { label: 'רבי מכר',      href: '/products?sort=-salesCount', Icon: TrendingUp },
  { label: 'הכי מדורגים',  href: '/products?sort=-rating',     Icon: Star },
  { label: 'מבצעים חמים',  href: '/products?sale=true',        Icon: Flame, hot: true },
]

// Liens de la 2e barre
export const NAV2 = [
  { label: 'סלולר',       href: C('סלולר'),            Icon: Smartphone },
  { label: 'נגנים',       href: C('נגנים'),            Icon: Music },
  { label: 'טאבלטים',     href: C('טאבלטים'),          Icon: Tablet },
  { label: 'מבצעים חמים', href: '/products?sale=true', Icon: Flame, hot: true },
]
