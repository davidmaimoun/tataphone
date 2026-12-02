// Métadonnées de /products (la page elle-même est un composant client, elle ne peut pas exporter metadata).
// Les fiches /products/[id] définissent leurs propres titre + canonical, qui remplacent ceux-ci.
export const metadata = {
  title: 'כל המוצרים',
  description: 'כל המוצרים הכשרים של טאטעפון — טלפונים כשרים, סמארטפונים מסוננים, נגנים וטאבלטים. משלוח חינם מעל ₪500.',
  alternates: { canonical: '/products' },
}

export default function ProductsLayout({ children }) {
  return children
}
