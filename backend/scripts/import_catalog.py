#!/usr/bin/env python3
"""
Import du catalogue groupé (variants) SANS ré-uploader les images.

Principe :
  1. Lit les produits EXISTANTS en base → construit la carte  SKU -> [URLs R2].
  2. Injecte ces URLs dans les produits du JSON (par SKU de variante).
  3. Écrit un JSON enrichi (pour vérification).
  4. (sauf --dry-run) Supprime les anciens produits qui portent ces SKU,
     puis crée les nouveaux produits groupés AVEC les images existantes.

Aucune image n'est re-téléversée : on réutilise les URLs déjà sur R2.

Usage (depuis backend/) :
    python scripts/import_catalog.py chemin/vers/products_catalog.json --dry-run
    python scripts/import_catalog.py chemin/vers/products_catalog.json
"""
import sys, os, json, argparse

# ── Cœur testable (sans base) ────────────────────────────────────────────────
def build_image_map(existing_products):
    """SKU -> liste d'URLs. On prend l'image propre de la variante d'abord,
    puis les images du produit en complément."""
    img_by_sku = {}
    for p in existing_products:
        pimgs = [u for u in (p.get('images') or []) if u]
        psku = (p.get('sku') or '').strip()
        if psku:
            img_by_sku.setdefault(psku, [])
            for u in pimgs:
                if u not in img_by_sku[psku]:
                    img_by_sku[psku].append(u)
        for v in (p.get('variants') or []):
            vs = (v.get('sku') or '').strip()
            if not vs:
                continue
            lst = img_by_sku.setdefault(vs, [])
            vimg = v.get('image')
            if vimg and vimg not in lst:
                lst.insert(0, vimg)
            for u in pimgs:
                if u not in lst:
                    lst.append(u)
    return img_by_sku


def enrich(catalog, img_by_sku):
    """Injecte les URLs dans chaque produit/variante. Retourne (catalog, missing_skus)."""
    missing = []
    for prod in catalog:
        prod_imgs = []
        for v in prod.get('variants', []):
            sku = (v.get('sku') or '').strip()
            urls = img_by_sku.get(sku, [])
            v['images'] = urls              # liste complète par variante
            v['image'] = urls[0] if urls else ''
            if not urls:
                missing.append(sku)
            for u in urls:
                if u not in prod_imgs:
                    prod_imgs.append(u)
        prod['images'] = prod_imgs
    return catalog, missing


# ── Partie base de données ───────────────────────────────────────────────────
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('json_path')
    ap.add_argument('--dry-run', action='store_true', help="n'écrit rien en base")
    args = ap.parse_args()

    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from app.db import get_db
    from app.models import product as P

    with open(args.json_path, encoding='utf-8') as f:
        catalog = json.load(f)

    db = get_db()
    col = db['products']
    existing = list(col.find({}, {'sku': 1, 'images': 1, 'variants.sku': 1, 'variants.image': 1}))
    print(f"[info] produits existants en base : {len(existing)}")

    img_by_sku = build_image_map(existing)
    catalog, missing = enrich(catalog, img_by_sku)

    # JSON enrichi (vérification)
    out_path = os.path.splitext(args.json_path)[0] + '.enriched.json'
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
    with_imgs = sum(1 for p in catalog if p.get('images'))
    print(f"[info] JSON enrichi écrit : {out_path}")
    print(f"[info] produits à importer : {len(catalog)}  | avec images : {with_imgs}")
    if missing:
        uniq = sorted(set(missing))
        print(f"[warn] {len(uniq)} SKU sans image trouvée en base : {', '.join(uniq)}")

    if args.dry_run:
        print("[dry-run] rien n'a été modifié en base.")
        return

    created, removed = 0, 0
    for prod in catalog:
        skus = [(''+ (v.get('sku') or '')).strip() for v in prod.get('variants', []) if v.get('sku')]
        if skus:
            ids = [d['_id'] for d in col.find(
                {'$or': [{'sku': {'$in': skus}}, {'variants.sku': {'$in': skus}}]}, {'_id': 1})]
            if ids:
                col.delete_many({'_id': {'$in': ids}})
                removed += len(ids)
        data = {
            'name':        prod.get('name', ''),
            'category':    prod.get('category', 'סלולר'),
            'description': prod.get('description', ''),
            'details':     prod.get('details', []),
            'isKosher':    prod.get('isKosher', False),
            'isPublished': prod.get('isPublished', True),
            'images':      prod.get('images', []),
            'options':     prod.get('options', []),
            'variants':    prod.get('variants', []),
        }
        P.create_product(data)
        created += 1

    print(f"[ok] anciens produits supprimés : {removed}")
    print(f"[ok] nouveaux produits créés    : {created}")
    print("[ok] import terminé — images réutilisées, aucun fichier re-téléversé.")


if __name__ == '__main__':
    main()