'use client'
import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import CartDrawer from '@/components/ui/CartDrawer'
import FloatingCart from '@/components/ui/FloatingCart'
import FloatingSearch from '@/components/ui/FloatingSearch'
import PromoBanner from '@/components/layout/PromoBanner'
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker'
export default function PublicChrome({ children }) {
  const pathname = usePathname()
  const isBare = pathname?.startsWith('/admin') || pathname === '/login' || pathname === '/register' || pathname?.startsWith('/auth/')
  if (isBare) return <>{children}</>
  return (
    <>
      {/* Fond dégradé doux (pêche sur les côtés, crème au centre) sur toutes les pages sauf l'accueil */}
      {pathname !== '/' && <div className="site-bg" aria-hidden />}
      <PromoBanner />
      <Navbar />
      <div className="public-scale">
        <main className="flex-1" style={{ minHeight: '60vh' }}>{children}</main>
        <Footer />
      </div>
      <CartDrawer />
      <FloatingCart />
      <FloatingSearch />
      <AnalyticsTracker />
    </>
  )
}