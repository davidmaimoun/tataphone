"""
catalog_import.py — import du catalogue Excel du client (format « SELULAR_SOFI »), en 2 temps :

  1. preview(file)  → lit l'Excel, regroupe les lignes en produits + variantes, et liste les avertissements.
                      Rien n'est écrit en base.
  2. commit(file)   → refait exactement la même lecture puis crée / met à jour les produits.

Règles :
  - 1 ligne Excel = 1 variante (1 מק״ט).
  - Les lignes qui ont le même « English name » forment UN produit ; la colonne « Color » distingue les variantes.
  - Les infos produit (nom hébreu, marque, catégorie, descriptions…) sont prises sur la 1re ligne du groupe.
  - Prix du site = « Sale price incl. VAT ». Coût = « Cost price incl. VAT » (jamais affiché au client).
  - Mise à jour : un produit existant est retrouvé par ses מק״ט (ou, à défaut, par son nom anglais).
    Ses photos, promos (prix barré), notes, ventes et date de création sont CONSERVÉES.
  - Les en-têtes sont reconnus en anglais ou en hébreu, n'importe où dans les 10 premières lignes.
"""
import io
import re
import zipfile
from datetime import datetime

COLOR_OPTION = 'צבע'

# en-tête normalisé → champ interne (anglais / hébreu)
HEADER_ALIASES = {
    'sku': 'sku', 'מק"ט': 'sku', 'מק״ט': 'sku', 'מקט': 'sku', 'catalog number': 'sku',
    'hebrew name': 'name', 'שם': 'name', 'שם בעברית': 'name', 'שם מוצר': 'name', 'name': 'name',
    'english name': 'nameEn', 'שם באנגלית': 'nameEn', 'name en': 'nameEn',
    'brand': 'brand', 'מותג': 'brand', 'יצרן': 'brand',
    'color': 'color', 'colour': 'color', 'צבע': 'color',
    'category': 'category', 'קטגוריה': 'category',
    'subcategory': 'subCategory', 'sub category': 'subCategory', 'sub-category': 'subCategory', 'תת קטגוריה': 'subCategory', 'תת-קטגוריה': 'subCategory',
    'badges': 'badges', 'badge': 'badges', 'תגית': 'badges', 'תגיות': 'badges',
    'barcode': 'barcode', 'ברקוד': 'barcode',
    'cost price excl. vat': 'costExcl', 'cost price incl. vat': 'costIncl',
    'sale price excl. vat': 'priceExcl', 'sale price incl. vat': 'price', 'price': 'price', 'מחיר': 'price',
    'stock': 'stock', 'מלאי': 'stock',
    'short description': 'description', 'תיאור קצר': 'description', 'description': 'description',
    'long description': 'longDescription', 'תיאור מלא': 'longDescription', 'תיאור ארוך': 'longDescription',
    'specifications': 'specs', 'specs': 'specs', 'מפרט': 'specs', 'מפרט טכני': 'specs',
}
REQUIRED = ('sku', 'nameEn', 'price')


def _norm_header(v):
    return re.sub(r'\s+', ' ', str(v or '').strip().lower()).replace('׳', "'")


def _clean_xlsx(data: bytes) -> bytes:
    """Certains exports Excel ont un filtre automatique invalide qui fait planter openpyxl : on le retire."""
    try:
        zin = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile:
        raise ValueError('הקובץ אינו קובץ Excel תקין (.xlsx)')
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            buf = zin.read(item.filename)
            if item.filename.startswith('xl/worksheets/') and item.filename.endswith('.xml'):
                s = buf.decode('utf-8', 'ignore')
                s = re.sub(r'<autoFilter.*?</autoFilter>|<autoFilter[^>]*/>', '', s, flags=re.S)
                buf = s.encode('utf-8')
            zout.writestr(item, buf)
    return out.getvalue()


def _cell(v):
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def _num(v):
    if v in (None, ''):
        return None
    try:
        return float(str(v).replace(',', '').replace('₪', '').strip())
    except ValueError:
        return None


def read_rows(data: bytes):
    """Retourne (rows, sheet_name, header_row_index). Chaque row = dict champ→valeur + '_row' (n° Excel)."""
    import openpyxl
    wb = openpyxl.load_workbook(io.BytesIO(_clean_xlsx(data)), data_only=True, read_only=True)
    for ws in wb.worksheets:
        rows = list(ws.iter_rows(values_only=True))
        for hi, r in enumerate(rows[:10]):
            cols = {}
            for ci, v in enumerate(r):
                f = HEADER_ALIASES.get(_norm_header(v))
                if f and f not in cols:
                    cols[f] = ci
            if 'sku' in cols and ('nameEn' in cols or 'name' in cols):
                out = []
                for ri, r2 in enumerate(rows[hi + 1:], start=hi + 2):
                    if not r2 or not any(c not in (None, '') for c in r2):
                        continue
                    d = {f: (r2[ci] if ci < len(r2) else None) for f, ci in cols.items()}
                    d['_row'] = ri
                    out.append(d)
                return out, ws.title, hi + 1, sorted(cols)
    raise ValueError('לא נמצאה שורת כותרות עם SKU ו-English name באף גיליון')


def _specs_to_details(specs: str):
    items = [s.strip() for s in re.split(r'\s*\|\s*|\n', specs or '') if s.strip()]
    return '\n'.join(f'• {s}' for s in items)


def build(rows, existing_lookup=None):
    """Regroupe les lignes en produits. existing_lookup(skus, nameEn) → doc existant ou None."""
    row_errors, seen_sku = [], {}
    groups = {}
    for r in rows:
        sku = _cell(r.get('sku'))
        name_en = re.sub(r'\s+', ' ', _cell(r.get('nameEn')))
        price = _num(r.get('price'))
        rn = r['_row']
        if not sku:
            row_errors.append({'row': rn, 'sku': '', 'msg': 'Missing SKU — row skipped'})
            continue
        if sku in seen_sku:
            row_errors.append({'row': rn, 'sku': sku, 'msg': f'Duplicate SKU (already on row {seen_sku[sku]}) — row skipped'})
            continue
        seen_sku[sku] = rn
        if not name_en:
            row_errors.append({'row': rn, 'sku': sku, 'msg': 'Missing English name — cannot group variants, row skipped'})
            continue
        if not price or price <= 0:
            row_errors.append({'row': rn, 'sku': sku, 'msg': 'Missing or zero sale price — row skipped'})
            continue
        groups.setdefault(name_en.upper(), []).append({**r, '_sku': sku, '_nameEn': name_en, '_price': price})

    products = []
    for key, items in groups.items():
        first = items[0]
        warns = []
        W = lambda level, msg: warns.append({'level': level, 'msg': msg})

        # Cohérence des infos produit entre les couleurs
        for f, label in (('name', 'Hebrew name'), ('brand', 'Brand'), ('category', 'Category'),
                         ('subCategory', 'Subcategory'), ('badges', 'Badges'), ('description', 'Short description')):
            vals = {_cell(i.get(f)) for i in items}
            if len(vals) > 1:
                W('warning', f'{label} differs between colors — using the first row: “{_cell(first.get(f))}”')
        for f, label in (('name', 'Hebrew name'), ('brand', 'Brand'), ('category', 'Category')):
            if not _cell(first.get(f)):
                W('warning', f'{label} is empty')

        variants, colors = [], []
        for i in items:
            color = _cell(i.get('color'))
            label = color or ''
            if len(items) > 1 and not color:
                W('warning', f'SKU {i["_sku"]} has no color — customers can\'t tell this variant apart')
                label = i['_sku']
            if label in colors:
                W('warning', f'Color “{label}” appears twice (SKU {i["_sku"]}) — renamed to “{label} {i["_sku"]}”')
                label = f'{label} {i["_sku"]}'
            colors.append(label)
            cost = _num(i.get('costIncl'))
            if cost is None and _num(i.get('costExcl')) is not None:
                cost = round(_num(i.get('costExcl')) * 1.18, 2)
            stock = _num(i.get('stock'))
            stock = int(stock) if stock is not None and stock > 0 else 0
            if cost and i['_price'] < cost:
                W('error', f'SKU {i["_sku"]}: sale price ₪{i["_price"]:g} is BELOW cost ₪{cost:g} — sold at a loss')
            elif cost and i['_price'] < cost * 1.05:
                W('warning', f'SKU {i["_sku"]}: very low margin ({(i["_price"] / cost - 1) * 100:.1f}%)')
            if stock == 0:
                W('info', f'SKU {i["_sku"]} ({label or "—"}) is out of stock')
            variants.append({
                'sku': i['_sku'], 'attributes': {COLOR_OPTION: label} if label else {},
                'price': i['_price'], 'stock': stock, 'supplierPrice': cost,
                'barcode': _cell(i.get('barcode')), 'row': i['_row'],
            })

        prices = [v['price'] for v in variants]
        if len(set(prices)) > 1:
            W('info', f'Price differs between colors (₪{min(prices):g}–₪{max(prices):g})')

        badges = [b.strip() for b in re.split(r'[,|;]', _cell(first.get('badges'))) if b.strip()]
        long_d = _cell(first.get('longDescription'))
        specs = _specs_to_details(_cell(first.get('specs')))
        details = []
        if long_d:
            details.append({'title': 'תיאור המוצר', 'body': long_d})
        if specs:
            details.append({'title': 'מפרט טכני', 'body': specs})
        if not long_d and not _cell(first.get('description')):
            W('warning', 'No description')

        existing = existing_lookup([v['sku'] for v in variants], first['_nameEn']) if existing_lookup else None
        products.append({
            'key': key,
            'nameEn': first['_nameEn'],
            'name': _cell(first.get('name')) or first['_nameEn'],
            'brand': _cell(first.get('brand')),
            'category': _cell(first.get('category')),
            'subCategory': _cell(first.get('subCategory')),
            'badges': badges,
            'description': _cell(first.get('description')),
            'details': details,
            'variants': variants,
            'colors': [c for c in colors if c],
            'priceMin': min(prices), 'priceMax': max(prices),
            'stock': sum(v['stock'] for v in variants),
            'action': 'update' if existing else 'create',
            'existingId': str(existing['_id']) if existing else None,
            'warnings': warns,
        })
    products.sort(key=lambda p: (p['brand'], p['nameEn']))
    return products, row_errors


def summary(products, row_errors, rows_count):
    lv = lambda l: sum(1 for p in products for w in p['warnings'] if w['level'] == l)
    return {
        'rows': rows_count,
        'products': len(products),
        'variants': sum(len(p['variants']) for p in products),
        'create': sum(1 for p in products if p['action'] == 'create'),
        'update': sum(1 for p in products if p['action'] == 'update'),
        'skippedRows': len(row_errors),
        'errors': lv('error'), 'warnings': lv('warning'), 'infos': lv('info'),
    }


# ── Écriture en base ─────────────────────────────────────────────────────────

def make_lookup(col):
    def lookup(skus, name_en):
        doc = col.find_one({'$or': [{'sku': {'$in': skus}}, {'variants.sku': {'$in': skus}}]})
        if doc:
            return doc
        if name_en:
            return col.find_one({'nameEn': {'$regex': f'^{re.escape(name_en)}$', '$options': 'i'}})
        return None
    return lookup


def apply(products, col, mark_new=False):
    """Crée / met à jour. Retourne {created, updated}."""
    from app.models.product import _derive_pricing
    now = datetime.utcnow()
    created = updated = 0
    try:
        promos = {str(d['_id']): d for d in col.database['promotions'].find()}
    except Exception:
        promos = {}
    for p in products:
        old = col.find_one({'_id': __import__('bson').ObjectId(p['existingId'])}) if p['existingId'] else None
        old_vars = {(v.get('sku') or '').strip(): v for v in ((old or {}).get('variants') or [])}
        variants = []
        for v in p['variants']:
            ov = old_vars.get(v['sku'], {})
            item = {
                'sku': v['sku'], 'attributes': v['attributes'], 'price': v['price'], 'originalPrice': None,
                'stock': v['stock'], 'supplierPrice': v['supplierPrice'], 'barcode': v['barcode'],
                'image': ov.get('image', ''), 'images': ov.get('images', []) or ([ov['image']] if ov.get('image') else []),
            }
            promo = promos.get(ov.get('promoId')) if ov.get('promoId') else None
            if promo:
                # Variante en promotion : on garde la promo, recalculée sur le nouveau prix normal de l'Excel
                from app.models.promotion import compute
                new = compute(v['price'], promo.get('mode'), promo.get('value'))
                if new is not None:
                    item.update({'basePrice': v['price'], 'price': new, 'originalPrice': v['price'], 'promoId': ov['promoId']})
            elif (ov.get('originalPrice') or 0) > v['price']:
                item['originalPrice'] = ov['originalPrice']      # prix barré mis à la main dans l'admin
            variants.append(item)
        doc = {
            'name': p['name'], 'nameEn': p['nameEn'], 'brand': p['brand'],
            'category': p['category'], 'subCategory': p['subCategory'], 'badges': p['badges'],
            'description': p['description'], 'details': p['details'],
            'sku': variants[0]['sku'], 'colors': p['colors'],
            'options': [{'name': COLOR_OPTION, 'values': p['colors']}] if p['colors'] else [],
            'variants': variants,
            'supplierPrice': variants[0]['supplierPrice'],
            'isKosher': True,
            'updatedAt': now,
        }
        _derive_pricing(doc)
        if old:
            col.update_one({'_id': old['_id']}, {'$set': doc})
            updated += 1
        else:
            # mark_new=False → pas de badge « חדש » automatique (ex. 1er import de tout le catalogue)
            doc.update({'noAutoNew': not mark_new})
            doc.update({'images': [], 'rating': 0, 'reviewCount': 0, 'salesCount': 0, 'isNew': False,
                        'isTopRated': False, 'isFeatured': False, 'isAccessory': False, 'tags': [],
                        'specs': {}, 'note': '', 'sizes': [], 'createdAt': now})
            col.insert_one(doc)
            created += 1
    return {'created': created, 'updated': updated}
