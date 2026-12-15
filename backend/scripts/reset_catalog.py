#!/usr/bin/env python3
"""
reset_catalog.py — repartir de zéro : supprime TOUS les produits et TOUTES leurs photos (Cloudflare R2).

Ce qui est supprimé :
  - collection `products` (tous les produits, variantes comprises)
  - avis produits (`reviews`) et contenu des wishlists (les comptes clients restent)
  - photos produits sur R2 (dossier products/) — SAUF les images des bannières / tuiles promo
  - produits choisis dans les bannières (heroSlides.productIds / bannerProductIds) → vidés
  - avec --meta : aussi les listes marques / catégories / couleurs / tailles (meta_*)

Ce qui est GARDÉ : commandes (historique + factures), clients, réglages, bannières, statistiques.

Avant de supprimer, une copie JSON de tous les produits est écrite dans ~/backups/.

Usage (sur le serveur, depuis backend/ avec le venv) :
    python scripts/reset_catalog.py              → simulation : affiche ce qui serait supprimé
    python scripts/reset_catalog.py --yes        → supprime vraiment
    python scripts/reset_catalog.py --yes --meta → + vide marques/catégories/couleurs/tailles
    python scripts/reset_catalog.py --orphans    → supprime seulement les photos R2 plus utilisées par personne
"""
import os, sys, json, argparse
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.env'))
except Exception:
    pass


def urls_in(obj):
    """Toutes les URLs d'images trouvées dans un document (récursif)."""
    out = set()
    if isinstance(obj, dict):
        for v in obj.values():
            out |= urls_in(v)
    elif isinstance(obj, list):
        for v in obj:
            out |= urls_in(v)
    elif isinstance(obj, str) and obj.startswith('http') and '/products/' in obj:
        out.add(obj)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--yes', action='store_true', help='supprimer pour de vrai')
    ap.add_argument('--meta', action='store_true', help='vider aussi marques/catégories/couleurs/tailles')
    ap.add_argument('--orphans', action='store_true', help='ne supprimer que les photos R2 inutilisées')
    a = ap.parse_args()

    from app import create_app
    from app.db import get_db
    from app.services import r2_storage as r2
    app = create_app()
    with app.app_context():
        db = get_db()
        settings = db['settings'].find_one({'_id': 'shop'}) or {}
        products = list(db['products'].find({}))

        # Clés R2 à garder : images des bannières / tuiles (+ photos produits si --orphans)
        keep_urls = urls_in(settings)
        if a.orphans:
            keep_urls |= urls_in(products)
        keep_keys = {r2._key_from_url(u) for u in keep_urls} - {None}

        # Liste de toutes les photos produits sur R2
        try:
            cli = r2._client()
            keys = []
            for page in cli.get_paginator('list_objects_v2').paginate(Bucket=r2.R2_BUCKET, Prefix='products/'):
                keys += [o['Key'] for o in page.get('Contents', [])]
        except Exception as e:
            print(f'⚠️  R2 inaccessible ({e}) — les photos ne seront pas supprimées')
            cli, keys = None, []
        to_delete = [k for k in keys if k not in keep_keys]

        print('════════════════════════════════════════')
        if a.orphans:
            print(f'Photos R2 : {len(keys)} au total, {len(to_delete)} inutilisées à supprimer')
        else:
            print(f'Produits à supprimer      : {len(products)}')
            print(f'Avis à supprimer          : {db["reviews"].count_documents({})}')
            print(f'Wishlists à vider         : {db["wishlists"].count_documents({})}')
            print(f'Photos R2 à supprimer     : {len(to_delete)} / {len(keys)} (gardées : images des bannières)')
            print(f'Marques/catégories (meta) : {"VIDÉES" if a.meta else "gardées"}')
            print(f'Commandes / clients       : gardés ({db["orders"].count_documents({})} commandes)')
        print('════════════════════════════════════════')

        if not a.yes:
            print('Simulation uniquement. Relance avec --yes pour supprimer.')
            return

        if not a.orphans:
            # 1) Sauvegarde JSON des produits
            bdir = os.path.expanduser('~/backups'); os.makedirs(bdir, exist_ok=True)
            bfile = os.path.join(bdir, f'products_before_reset_{datetime.now():%Y-%m-%d_%H-%M-%S}.json')
            with open(bfile, 'w', encoding='utf-8') as f:
                json.dump(products, f, ensure_ascii=False, default=str, indent=1)
            print(f'✓ Sauvegarde des produits : {bfile}')

            # 2) Base
            db['products'].delete_many({})
            db['reviews'].delete_many({})
            db['wishlists'].update_many({}, {'$set': {'productIds': []}})
            slides = settings.get('heroSlides') or []
            for s in slides:
                if isinstance(s, dict):
                    s['productIds'] = []
            db['settings'].update_one({'_id': 'shop'}, {'$set': {'heroSlides': slides, 'bannerProductIds': []}})
            if a.meta:
                for c in ('meta_brands', 'meta_categories', 'meta_colors', 'meta_sizes'):
                    db[c].delete_many({})
            print('✓ Produits, avis et wishlists supprimés')

        # 3) Photos R2 (par paquets de 1000)
        if cli and to_delete:
            for i in range(0, len(to_delete), 1000):
                chunk = to_delete[i:i + 1000]
                cli.delete_objects(Bucket=r2.R2_BUCKET, Delete={'Objects': [{'Key': k} for k in chunk], 'Quiet': True})
            print(f'✓ {len(to_delete)} photos supprimées de R2')
        print('Terminé.')


if __name__ == '__main__':
    main()
