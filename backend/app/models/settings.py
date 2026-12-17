"""
settings.py — Modèle des paramètres de la boutique (un seul document en DB).
Collection 'settings', toujours le même _id ('shop') → un seul doc global.
"""
from app.db import get_db

_SETTINGS_ID = 'shop'

# Valeurs par défaut si aucun réglage n'existe encore
DEFAULTS = {
    '_id': _SETTINGS_ID,
    'vatRate': 0,                    # taux TVA (%) — prix produits sont TTC, c'est indicatif
    'shippingType': 'fixed',          # 'fixed' ou 'percent'
    'shippingValue': 30,              # 30₪ fixe, ou X% si percent
    'freeShippingEnabled': True,      # livraison gratuite au-dessus d'un seuil ?
    'freeShippingThreshold': 500,     # seuil (≥) pour livraison gratuite
    'pickupPrice': 10,                # איסוף עצמי (₪)
    'homeDeliveryPrice': 30,          # משלוח עד הבית (₪)
    'pickupAddress': '',              # où récupérer la commande (affiché au client)
    # Commandes en ligne ouvertes au public ? (False = boutons de paiement désactivés, l'admin peut toujours tester)
    'ordersEnabled': False,
    'shopName': 'טאטעפון',
    'shopEmail': 'info@tataphone.co.il',
    'shopPhone': '',
    'promoBanner': {'enabled': False, 'text': ''},
    'bannerProductIds': [],           # (legacy) produits choisis pour le hero banner
    'heroSlides': [],                 # tabs du hero banner : [{tag,title,highlight,sub,type,productIds,image,ctaTo,cta2To}]
    # Bloc promo « bento » de la home : image optionnelle par tuile (sinon design par défaut)
    'promoTiles': {'main': {'image': '', 'link': ''}, 'kosher': {'image': '', 'link': ''}, 'shipping': {'image': '', 'link': ''}},
}


def get_settings():
    """Retourne les settings (crée le doc par défaut s'il n'existe pas)."""
    db = get_db()
    doc = db['settings'].find_one({'_id': _SETTINGS_ID})
    if not doc:
        db['settings'].insert_one(dict(DEFAULTS))
        doc = dict(DEFAULTS)
    # Complète les clés manquantes avec les défauts (si on ajoute des champs plus tard)
    merged = dict(DEFAULTS)
    merged.update({k: v for k, v in doc.items() if v is not None})
    return merged


def update_settings(data: dict):
    """Met à jour les settings (admin). Ne garde que les clés connues."""
    db = get_db()
    allowed = {
        'vatRate', 'shippingType', 'shippingValue',
        'freeShippingEnabled', 'freeShippingThreshold',
        'shopName', 'shopEmail', 'shopPhone', 'promoBanner',
        'bannerProductIds', 'heroSlides', 'promoTiles', 'ordersEnabled',
        'pickupPrice', 'homeDeliveryPrice', 'pickupAddress',
    }
    update = {}
    for k in allowed:
        if k in data:
            update[k] = data[k]
    if 'ordersEnabled' in update:
        update['ordersEnabled'] = update['ordersEnabled'] is True or str(update['ordersEnabled']).lower() == 'true'

    # bannerProductIds : liste d'IDs (strings), max 3, on nettoie
    if 'bannerProductIds' in update:
        try:
            ids = [str(x).strip() for x in (update['bannerProductIds'] or []) if str(x).strip()]
            update['bannerProductIds'] = ids[:3]
        except (TypeError, ValueError):
            update.pop('bannerProductIds')

    # heroSlides : liste de tabs nettoyée (max 8 tabs, 6 produits/tab)
    if 'heroSlides' in update:
        try:
            slides = []
            for raw in (update['heroSlides'] or [])[:8]:
                if not isinstance(raw, dict):
                    continue
                stype = 'image' if raw.get('type') == 'image' else 'products'
                pids = [str(x).strip() for x in (raw.get('productIds') or []) if str(x).strip()][:6]
                slides.append({
                    'tag':       str(raw.get('tag', ''))[:40],
                    'title':     str(raw.get('title', ''))[:60],
                    'highlight': str(raw.get('highlight', ''))[:60],
                    'sub':       str(raw.get('sub', ''))[:200],
                    'type':      stype,
                    'productIds': pids,
                    'image':     str(raw.get('image', ''))[:600],
                    'mobileImage': str(raw.get('mobileImage', '') or '')[:600],   # image mobile (optionnelle)
                    'ctaTo':     str(raw.get('ctaTo', ''))[:200],
                    'cta2To':    str(raw.get('cta2To', ''))[:200],
                })
            update['heroSlides'] = slides
        except (TypeError, ValueError):
            update.pop('heroSlides')

    # promoTiles : 3 tuiles fixes, image + lien nettoyés
    if 'promoTiles' in update:
        raw = update['promoTiles'] if isinstance(update['promoTiles'], dict) else {}
        clean = {}
        for key in ('main', 'kosher', 'shipping'):
            t = raw.get(key) if isinstance(raw.get(key), dict) else {}
            c = {'image': str(t.get('image', '') or '')[:600], 'link': str(t.get('link', '') or '')[:200]}
            if key != 'main':
                # petites tuiles : contenu libre (badge, titre, texte du lien, couleur, icône) + masquable
                for f, n in (('badge', 60), ('title', 120), ('cta', 60), ('theme', 20), ('icon', 30)):
                    c[f] = str(t.get(f, '') or '')[:n]
                c['hidden'] = bool(t.get('hidden'))
            clean[key] = c
        update['promoTiles'] = clean

    # Coercition de types (sécurité)
    if 'vatRate' in update:
        try: update['vatRate'] = float(update['vatRate'])
        except (TypeError, ValueError): update.pop('vatRate')
    if 'shippingValue' in update:
        try: update['shippingValue'] = float(update['shippingValue'])
        except (TypeError, ValueError): update.pop('shippingValue')
    for k in ('pickupPrice', 'homeDeliveryPrice'):
        if k in update:
            try: update[k] = max(0.0, float(update[k]))
            except (TypeError, ValueError): update.pop(k)
    if 'pickupAddress' in update:
        update['pickupAddress'] = str(update['pickupAddress'] or '')[:200]
    if 'freeShippingThreshold' in update:
        try: update['freeShippingThreshold'] = float(update['freeShippingThreshold'])
        except (TypeError, ValueError): update.pop('freeShippingThreshold')
    if 'shippingType' in update and update['shippingType'] not in ('fixed', 'percent'):
        update['shippingType'] = 'fixed'

    db['settings'].update_one({'_id': _SETTINGS_ID}, {'$set': update}, upsert=True)
    return get_settings()


def compute_shipping(products_total: float, settings: dict = None) -> float:
    """Calcule les frais de livraison selon les settings.
    products_total = somme des produits (TTC). Retourne le coût de livraison."""
    s = settings or get_settings()
    if products_total <= 0:
        return 0.0
    # Livraison gratuite au-dessus du seuil
    if s.get('freeShippingEnabled') and products_total >= float(s.get('freeShippingThreshold', 0)):
        return 0.0
    # Sinon, fixe ou pourcentage
    if s.get('shippingType') == 'percent':
        return round(products_total * float(s.get('shippingValue', 0)) / 100, 2)
    return float(s.get('shippingValue', 0))