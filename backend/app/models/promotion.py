"""
promotion.py — promotions qui modifient VRAIMENT les prix (et savent les remettre).

Deux sortes :
  - campaign : une campagne nommée (« מבצע חנוכה ») appliquée à plusieurs produits,
               en % (mode='percent') ou en somme fixe (mode='amount', ex. 30 ₪ de moins).
               Affichée sur l'accueil avec son nom en titre.
  - single   : un prix spécial pour UN produit : % ou nouveau prix (mode='price').

Application : chaque variante (ou le produit s'il n'a pas de variantes) garde son prix normal dans
`basePrice` et l'id de la promo dans `promoId`. Le prix barré (originalPrice) = prix normal.
Fin de promo (suppression ou date de fin dépassée) : le prix normal est remis exactement.
Un produit ne peut être que dans UNE promo à la fois : la dernière appliquée gagne.
Variantes : `variantSkus = {productId: [sku, …]}` limite la remise à certaines couleurs (sinon toutes).
"""
from datetime import datetime
from bson import ObjectId
from app.db import get_db

MODES = ('percent', 'amount', 'price')
STYLES = ('banner', 'coupon', 'title')   # titre de la campagne sur l'accueil (A / B / C)


def col():
    return get_db()['promotions']


def pcol():
    return get_db()['products']


def _oid(x):
    try:
        return ObjectId(str(x))
    except Exception:
        return None


def compute(base, mode, value):
    """Nouveau prix, ou None si la remise n'a pas de sens (≤ 0 ou ≥ prix normal)."""
    try:
        base, value = float(base), float(value)
    except (TypeError, ValueError):
        return None
    if mode == 'percent':
        if not 0 < value < 100:
            return None
        new = base * (1 - value / 100)
    elif mode == 'amount':
        new = base - value
    elif mode == 'price':
        new = value
    else:
        return None
    new = round(new)          # prix ronds (₪)
    return new if 0 < new < base else None


# ── Prix d'un produit ────────────────────────────────────────────────────────

def _restore_doc(p):
    """Retourne le produit avec ses prix normaux (sans toucher la base)."""
    vars_ = []
    for v in p.get('variants') or []:
        if v.get('promoId'):
            v = {**v, 'price': v.get('basePrice') or v.get('price'), 'originalPrice': None}
            v.pop('promoId', None); v.pop('basePrice', None)
        vars_.append(v)
    p = {**p, 'variants': vars_}
    if p.get('promoId'):
        p['price'] = p.get('basePrice') or p.get('price')
        p['originalPrice'] = None
        p['discount'] = False
        p.pop('promoId', None); p.pop('basePrice', None)
    return p


def _save(p, unset_promo):
    from app.models.product import _derive_pricing
    doc = {k: v for k, v in p.items() if k != '_id'}
    if doc.get('variants'):
        _derive_pricing(doc)
    else:
        doc['discount'] = bool(doc.get('originalPrice') and doc['originalPrice'] > (doc.get('price') or 0))
        doc['priceMin'] = doc['priceMax'] = doc.get('price')
    doc['updatedAt'] = datetime.utcnow()
    upd = {'$set': doc}
    if unset_promo:
        upd['$unset'] = {'promoId': '', 'basePrice': ''}
    pcol().update_one({'_id': p['_id']}, upd)


def apply_to_product(product_id, promo_id, mode, value, skus=None):
    """Applique une remise à un produit (ou seulement aux variantes `skus`). Retourne (ok, message)."""
    p = pcol().find_one({'_id': _oid(product_id)})
    if not p:
        return False, 'product not found'
    p = _restore_doc(p)                       # repart toujours du prix normal
    pid = str(promo_id)
    changed = 0
    if p.get('variants'):
        vars_ = []
        only = set(str(x) for x in skus) if skus else None
        for v in p['variants']:
            base = v.get('price') or 0
            new = compute(base, mode, value) if (only is None or str(v.get('sku')) in only) else None
            if new is not None:
                v = {**v, 'basePrice': base, 'price': new, 'originalPrice': base, 'promoId': pid}
                changed += 1
            vars_.append(v)
        p['variants'] = vars_
        unset = True
    else:
        base = p.get('price') or 0
        new = compute(base, mode, value)
        unset = new is None
        if new is not None:
            p.update({'basePrice': base, 'price': new, 'originalPrice': base, 'promoId': pid, 'discount': True})
            changed = 1
    if not changed:
        return False, 'discount not possible (would be ≤ 0 or ≥ regular price)'
    _save(p, unset_promo=unset)
    # le produit quitte son ancienne promo éventuelle
    col().update_many({'_id': {'$ne': _oid(promo_id)}, 'productIds': str(p['_id'])},
                      {'$pull': {'productIds': str(p['_id'])}})
    return True, 'ok'


def restore_product(product_id, promo_id=None):
    p = pcol().find_one({'_id': _oid(product_id)})
    if not p:
        return
    if promo_id:   # ne remet que ce qui appartient à CETTE promo
        pid = str(promo_id)
        if p.get('promoId') != pid and not any(v.get('promoId') == pid for v in p.get('variants') or []):
            return
    _save(_restore_doc(p), unset_promo=True)


# ── Promotions ───────────────────────────────────────────────────────────────

def serialize(d, with_products=False):
    if not d:
        return {}
    out = {
        '_id': str(d['_id']), 'name': d.get('name', ''), 'kind': d.get('kind', 'campaign'),
        'mode': d.get('mode', 'percent'), 'value': d.get('value', 0),
        'productIds': d.get('productIds', []), 'productCount': len(d.get('productIds', [])),
        'showOnHome': d.get('showOnHome', True), 'subtitle': d.get('subtitle', ''),
        'style': d.get('style', 'banner'),
        'variantSkus': d.get('variantSkus') or {},
        'endDate': d['endDate'].isoformat() if isinstance(d.get('endDate'), datetime) else (d.get('endDate') or ''),
        'createdAt': d['createdAt'].isoformat() if d.get('createdAt') else '',
    }
    return out


def _parse_end(v):
    if not v:
        return None
    # Date saisie en heure d'Israël (« 2026-12-20T23:59 ») → stockée en UTC
    try:
        local = datetime.fromisoformat(str(v)[:19])
    except ValueError:
        return None
    try:
        from zoneinfo import ZoneInfo
        from datetime import timezone
        return local.replace(tzinfo=ZoneInfo('Asia/Jerusalem')).astimezone(timezone.utc).replace(tzinfo=None)
    except Exception:
        return local


def create(data):
    mode = data.get('mode', 'percent')
    if mode not in MODES:
        raise ValueError('mode must be percent, amount or price')
    kind = 'single' if data.get('kind') == 'single' else 'campaign'
    if kind == 'campaign' and mode == 'price':
        raise ValueError('a campaign uses % or an amount (a fixed new price is for a single product)')
    ids = [str(i) for i in (data.get('productIds') or []) if _oid(i)]
    vsk = data.get('variantSkus') if isinstance(data.get('variantSkus'), dict) else {}
    vsk = {str(k): [str(x) for x in v] for k, v in vsk.items() if str(k) in ids and isinstance(v, list) and v}
    if not ids:
        raise ValueError('select at least one product')
    now = datetime.utcnow()
    doc = {
        'name': (data.get('name') or '').strip() or ('מבצע' if kind == 'campaign' else 'מחיר מיוחד'),
        'subtitle': (data.get('subtitle') or '').strip(),
        'style': data.get('style') if data.get('style') in STYLES else 'banner',
        'kind': kind, 'mode': mode, 'value': float(data.get('value') or 0),
        'productIds': [], 'variantSkus': vsk, 'showOnHome': bool(data.get('showOnHome', kind == 'campaign')),
        'endDate': _parse_end(data.get('endDate')), 'createdAt': now, 'updatedAt': now,
    }
    pid = col().insert_one(doc).inserted_id
    applied, skipped = [], []
    for i in ids:
        ok, msg = apply_to_product(i, pid, mode, doc['value'], vsk.get(i))
        (applied if ok else skipped).append(i if ok else {'id': i, 'reason': msg})
    col().update_one({'_id': pid}, {'$set': {'productIds': applied}})
    if not applied:
        col().delete_one({'_id': pid})
        raise ValueError(skipped[0]['reason'] if skipped else 'nothing applied')
    return serialize(col().find_one({'_id': pid})), skipped


def remove(promo_id):
    d = col().find_one({'_id': _oid(promo_id)})
    if not d:
        return 0
    for i in d.get('productIds', []):
        restore_product(i, promo_id)
    col().delete_one({'_id': d['_id']})
    return len(d.get('productIds', []))


def remove_product(promo_id, product_id):
    restore_product(product_id, promo_id)
    col().update_one({'_id': _oid(promo_id)}, {'$pull': {'productIds': str(product_id)}, '$unset': {f'variantSkus.{product_id}': ''}})
    d = col().find_one({'_id': _oid(promo_id)})
    if d and not d.get('productIds'):
        col().delete_one({'_id': d['_id']})


def expire_due():
    """Termine les promos dont la date de fin est passée (appelé à chaque lecture de la liste)."""
    n = 0
    for d in col().find({'endDate': {'$ne': None, '$lt': datetime.utcnow()}}):
        remove(d['_id']); n += 1
    return n


def get_all():
    expire_due()
    return [serialize(d) for d in col().find().sort('createdAt', -1)]
