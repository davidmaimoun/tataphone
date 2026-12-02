// ════════════════════════════════════════════════════════════════════════════
//  SEO — source unique : infos du site + pages catégories.
//  Les catégories connues ont un slug anglais propre (/c/cellular) et des textes
//  écrits pour Google. Une catégorie inconnue (ajoutée plus tard en admin)
//  fonctionne quand même : son slug = son nom encodé (/c/%D7%A9...).
// ════════════════════════════════════════════════════════════════════════════

export const SITE = {
  url: 'https://tataphone.co.il',
  name: 'טאטעפון',
  nameEn: 'Tataphone',
  logo: 'https://tataphone.co.il/logo.png',
  email: 'tataphone@outlook.com',
  phoneIntl: '+972549784224',   // WhatsApp / téléphone
  city: 'ירושלים',
  description: 'חנות הטכנולוגיה הכשרה — טלפונים כשרים, סמארטפונים מסוננים, נגנים וטאבלטים כשרים. משלוח חינם מעל ₪500, אחריות יבואן רשמי.',
}

// name = valeur EXACTE du champ category en base
export const CATEGORIES = [
  {
    slug: 'cellular', name: 'סלולר',
    title: 'טלפונים סלולריים כשרים',
    h1: 'טלפונים כשרים',
    description: 'טלפונים סלולריים כשרים וסמארטפונים מסוננים — נוקיה, סמסונג, מוטורולה ועוד. אחריות יבואן רשמי ומשלוח חינם מעל ₪500.',
    intro: 'כל מכשירי הסלולר הכשרים במקום אחד: טלפונים כשרים פשוטים, מכשירי פליפ וסמארטפונים מסוננים, באחריות יבואן רשמי.',
  },
  {
    slug: 'players', name: 'נגנים',
    title: 'נגני MP3 ו-MP4 כשרים',
    h1: 'נגנים כשרים',
    description: 'נגני MP3 ו-MP4 כשרים — סוללה לכל היום, זיכרון גדול ותוכן נקי. משלוח חינם מעל ₪500.',
    intro: 'נגני מוזיקה כשרים להאזנה לשיעורים, ניגונים ומוזיקה — בלי אינטרנט ובלי הסחות דעת.',
  },
  {
    slug: 'tablets', name: 'טאבלטים',
    title: 'טאבלטים כשרים',
    h1: 'טאבלטים כשרים',
    description: 'טאבלטים כשרים ומסוננים ללימוד ולעבודה — מסך גדול ותוכן מסונן לכל המשפחה. משלוח חינם מעל ₪500.',
    intro: 'טאבלטים מסוננים ללימוד, לעבודה ולילדים — מסך גדול עם תוכן מבוקר.',
  },
]

export const categoryHref = (name) => {
  const known = CATEGORIES.find(c => c.name === name)
  return `/c/${known ? known.slug : encodeURIComponent(name)}`
}

export function getCategoryBySlug(slug) {
  const s = decodeURIComponent(slug || '')
  const known = CATEGORIES.find(c => c.slug === s || c.name === s)
  if (known) return known
  if (!s) return null
  // Catégorie non configurée : textes génériques
  return {
    slug: encodeURIComponent(s), name: s,
    title: `${s} כשרים`, h1: s,
    description: `${s} — מוצרים כשרים במחירים משתלמים בטאטעפון. משלוח חינם מעל ₪500.`,
    intro: '',
  }
}

// JSON-LD helpers
export const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${SITE.url}${it.path}` })),
})
