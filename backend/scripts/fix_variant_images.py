#!/usr/bin/env python3
"""
fix_variant_images.py — répare les photos envoyées AVANT le correctif « photos par couleur ».

Problème : les photos de la 1re couleur d'un produit (ex. le noir) ont été attachées au produit entier
au lieu de la variante → elles s'affichaient aussi quand on choisit le bleu.
Réparation : pour chaque produit à couleurs, les photos du produit qui n'appartiennent à AUCUNE couleur
sont rendues à la 1re couleur (celle dont le מק"ט = le מק"ט du produit), si elle n'a pas encore de photo.

Usage (sur le serveur, depuis backend/) :
    venv/bin/python scripts/fix_variant_images.py         → simulation
    venv/bin/python scripts/fix_variant_images.py --yes   → applique
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env'))
except Exception:
    pass


def plan(products):
    """Retourne [(product_id, name, variant_sku, images)] à corriger. Testable sans base."""
    out = []
    for p in products:
        vars_ = p.get('variants') or []
        if len(vars_) < 2:
            continue
        vimgs = lambda v: [u for u in (list(v.get('images') or []) + [v.get('image')]) if u]
        owned = {u for v in vars_ for u in vimgs(v)}
        orphans = [u for u in (p.get('images') or []) if u and u not in owned]
        if not orphans:
            continue
        psku = (p.get('sku') or '').strip().lower()
        target = next((v for v in vars_ if (v.get('sku') or '').strip().lower() == psku), None)
        if target is None or vimgs(target):
            continue
        out.append((p['_id'], p.get('nameEn') or p.get('name'), target.get('sku'), orphans))
    return out


def main():
    yes = '--yes' in sys.argv
    from app import create_app
    from app.db import get_db
    app = create_app()
    with app.app_context():
        col = get_db()['products']
        todo = plan(list(col.find({'variants.1': {'$exists': True}})))
        for pid, name, sku, imgs in todo:
            print(f'{name}: {len(imgs)} photo(s) → couleur {sku}')
        if not todo:
            print('Rien à corriger.')
            return
        if not yes:
            print(f'\n{len(todo)} produit(s) à corriger. Relance avec --yes pour appliquer.')
            return
        for pid, name, sku, imgs in todo:
            p = col.find_one({'_id': pid})
            new_vars = [({**v, 'images': imgs, 'image': imgs[0]} if v.get('sku') == sku else v) for v in p['variants']]
            col.update_one({'_id': pid}, {'$set': {'variants': new_vars}})
        print(f'✓ {len(todo)} produit(s) corrigé(s)')


if __name__ == '__main__':
    main()
