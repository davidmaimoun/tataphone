import './globals.css'
import { Toaster } from 'react-hot-toast'
import PublicChrome from '@/components/layout/PublicChrome'
import WhatsAppButton from '@/components/ui/WhatsAppButton'
import { SITE } from '@/lib/seo'

export const metadata = {
  metadataBase: new URL('https://tataphone.co.il'),
  title: {
    default: 'טאטעפון — חנות טכנולוגיה כשרה',
    template: '%s | טאטעפון',
  },
  description: SITE.description,
  keywords: ['טלפון כשר','סמארטפון כשר','טלפונים כשרים','נגן כשר','טאבלט כשר','מכשירים כשרים','נוקיה כשר','טאטעפון'],
  openGraph: {
    type: 'website',
    locale: 'he_IL',
    siteName: 'טאטעפון',
    title: 'טאטעפון — חנות טכנולוגיה כשרה',
    description: SITE.description,
    url: 'https://tataphone.co.il',
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
}

export const viewport = { themeColor: '#CC785C' }

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl" data-theme="orange" suppressHydrationWarning
      style={{ '--font-rubik': "'Rubik', sans-serif", '--font-grotesk': "'Space Grotesk', 'Rubik', sans-serif" }}>
      <head>
        {/* Active les animations d'apparition (classe .rv) AVANT le premier rendu → pas de flash */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('rv')" }} />
        {/* Polices chargées côté navigateur (runtime) — le build ne dépend plus de Google Fonts */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700;800;900&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body className="flex flex-col min-h-screen">
        {/* Données structurées globales : qui est le site (nom, logo, contact) — aide Google pour le panneau de marque */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
          { '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name, alternateName: SITE.nameEn, url: SITE.url, logo: SITE.logo,
            email: SITE.email, contactPoint: [{ '@type': 'ContactPoint', telephone: SITE.phoneIntl, email: SITE.email, contactType: 'customer service', areaServed: 'IL', availableLanguage: ['he'] }] },
          { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, alternateName: SITE.nameEn, url: SITE.url, inLanguage: 'he-IL' },
        ]) }} />
        <PublicChrome>{children}</PublicChrome>
        <WhatsAppButton />
        <Toaster position="top-center" toastOptions={{ duration: 2500 }} />
      </body>
    </html>
  )
}