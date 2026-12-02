// Les pages de résultats de recherche ne doivent pas être indexées (contenu en double, infini),
// mais Google peut suivre les liens vers les produits.
export const metadata = {
  title: 'חיפוש',
  robots: { index: false, follow: true },
}

export default function SearchLayout({ children }) {
  return children
}
