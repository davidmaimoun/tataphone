# ════════════════════════════════════════════════════════════════════════════
#  RECHERCHE INTELLIGENTE (niveau 1) — analyse d'une requête en langage naturel.
#  AUCUNE IA / API payante : dictionnaires + règles. Rapide, offline.
#
#  parse_query("טלפון כשר בסגנון נוקיה עד 300")
#    → { filters:{isKosher:True, max_price:300},
#        brands:['Nokia'], categories:[...], text:'טלפון',
#        detected:{...} }
#
#  Les marques / catégories connues sont passées depuis la DB (distinct),
#  donc le vocabulaire se met à jour tout seul quand tu ajoutes des produits.
# ════════════════════════════════════════════════════════════════════════════
import re

KOSHER_KW = ['כשר', 'כשרות', 'מהדרין', 'בד"ץ', 'בדץ', 'רבנות',
             'ללא אינטרנט', 'ללא גישה', 'casher', 'kasher', 'kosher']

CHEAP_KW  = ['זול', 'זולים', 'בזול', 'חסכוני', 'cheap', 'pas cher', 'bon marché']

# Synonymes hébreu/translittérés → jeton à retrouver dans les marques de la DB
BRAND_SYNONYMS = {
    'נוקיה': 'nokia', 'סמסונג': 'samsung', 'אפל': 'apple', 'אייפון': 'iphone',
    'שיאומי': 'xiaomi', 'שאומי': 'xiaomi', 'רדמי': 'redmi', 'וואווי': 'huawei',
    'הוואווי': 'huawei', 'אונור': 'honor', 'מוטורולה': 'motorola', 'סוני': 'sony',
    'אוپो': 'oppo', 'ריאלמי': 'realme', 'וואן פלוס': 'oneplus', 'אל ג׳י': 'lg',
    'ג׳יביאל': 'jbl', 'בוס': 'bose', 'אנקר': 'anker', 'בייסוס': 'baseus',
}

# "עד 300", "מתחת ל300", "under 150", "max 200"
PRICE_RE = re.compile(r'(?:עד|מתחת\s*ל?-?|under|below|max|מקסימום)\s*₪?\s*(\d{2,6})', re.IGNORECASE)


def parse_query(q, brands=None, categories=None):
    raw = (q or '').strip()
    low = raw.lower()
    brands = [b for b in (brands or []) if b]
    categories = [c for c in (categories or []) if c]

    detected = {}
    filters = {}

    # ── Kosher ──
    if any(k.lower() in low for k in KOSHER_KW):
        filters['isKosher'] = True
        detected['kosher'] = True

    # ── Marques (match direct + synonymes) ──
    found_brands = []
    for b in brands:
        if b.lower() in low:
            found_brands.append(b)
    # synonymes hébreu → cherche une marque DB contenant le jeton
    for syn, token in BRAND_SYNONYMS.items():
        if syn in raw:
            matched = False
            for b in brands:
                if token in b.lower():
                    matched = True
                    if b not in found_brands:
                        found_brands.append(b)
            # Marque connue mais absente du champ brand en DB → on la garde quand même (recherche dans le nom)
            if not matched and token.capitalize() not in found_brands:
                found_brands.append(token.capitalize())
    if found_brands:
        detected['brands'] = found_brands

    # ── Catégories ──
    found_cats = [c for c in categories if c.lower() in low]
    if found_cats:
        detected['categories'] = found_cats

    # ── Prix max ──
    maxp = None
    m = PRICE_RE.search(low)
    if m:
        maxp = int(m.group(1))
    elif any(k in low for k in CHEAP_KW):
        maxp = 200
    if maxp:
        filters['max_price'] = maxp
        detected['maxPrice'] = maxp

    # ── Texte résiduel (ce qui reste après avoir retiré les entités détectées) ──
    text = raw
    for term in found_brands + found_cats + list(BRAND_SYNONYMS.keys()) + KOSHER_KW + CHEAP_KW:
        text = re.sub(re.escape(term), ' ', text, flags=re.IGNORECASE)
    text = PRICE_RE.sub(' ', text)
    text = re.sub(r'[₪]|\d{2,6}', ' ', text)
    # mots vides fréquents (hébreu + fr) qui n'aident pas la recherche
    for stop in ['טלפון', 'מכשיר', 'בסגנון', 'סגנון', 'כמו', 'style', 'genre', 'comme', 'un', 'une', 'des', 'le', 'la']:
        text = re.sub(rf'(?<!\w){re.escape(stop)}(?!\w)', ' ', text, flags=re.IGNORECASE)
    text = re.sub(r'\s+', ' ', text).strip()

    # Termes à chercher dans le NOM pour chaque marque détectée (nom latin + synonymes hébreu).
    # Indispensable : beaucoup de produits importés ont le champ brand VIDE, la marque n'est que dans le nom.
    brand_terms = []
    for b in found_brands:
        brand_terms.append(b)
        for syn, token in BRAND_SYNONYMS.items():
            if token in b.lower():
                brand_terms.append(syn)
    brand_terms = list(dict.fromkeys(brand_terms))

    return {
        'brand_terms': brand_terms,
        'filters': filters,
        'detected': detected,
        'text': text,
        'brands': found_brands,
        'categories': found_cats,
    }
