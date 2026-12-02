import './globals.css'
import { Toaster } from 'react-hot-toast'
import PublicChrome from '@/components/layout/PublicChrome'
import WhatsAppButton from '@/components/ui/WhatsAppButton'

export const metadata = {
  metadataBase: new URL('https://tataphone.co.il'),
  title: {
    default: 'טאטעפון — חנות טכנולוגיה כשרה',
    template: '%s | טאטעפון',
  },
  description: 'חנות הטכנולוגיה הכשרה המובילה בישראל — סמארטפונים כשרים, אוזניות, מצלמות ואביזרים. משלוח חינם מעל ₪500.',
  keywords: ['טלפון כשר','סמארטפון כשר','מכשירים כשרים','אוזניות','מצלמות','טאטעפון'],
  openGraph: {
    type: 'website',
    locale: 'he_IL',
    siteName: 'טאטעפון',
    title: 'טאטעפון — חנות טכנולוגיה כשרה',
    description: 'סמארטפונים כשרים, אוזניות ומצלמות במחירים הטובים ביותר.',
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
        <PublicChrome>{children}</PublicChrome>
        <WhatsAppButton />
        <Toaster position="top-center" toastOptions={{ duration: 2500 }} />
      </body>
    </html>
  )
}