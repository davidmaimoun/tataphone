"""
Meta collections: categories, brands, colors, sizes.
Admin can add entries; products reference them by name.
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt
from app.db import get_db
import datetime

meta_bp = Blueprint('meta', __name__)

COLLECTIONS = ['categories', 'subcategories', 'brands', 'colors', 'sizes', 'tags']


def _col(name):
    return get_db()[f'meta_{name}']


def _is_admin():
    try:
        return get_jwt().get('role') == 'admin'
    except Exception:
        return False


# ── GET /api/meta/<collection> ────────────────────────────────────────────────
@meta_bp.route('/<collection>', methods=['GET'])
def get_all(collection):
    if collection not in COLLECTIONS:
        return jsonify({'error': 'Invalid collection'}), 400
    docs = list(_col(collection).find().sort('name', 1))
    return jsonify({collection: [d['name'] for d in docs]})


# ── POST /api/meta/<collection> ───────────────────────────────────────────────
@meta_bp.route('/<collection>', methods=['POST'])
@jwt_required()
def add_entry(collection):
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    if collection not in COLLECTIONS:
        return jsonify({'error': 'Invalid collection'}), 400
    name = (request.get_json() or {}).get('name', '').strip()
    if not name:
        return jsonify({'error': 'name required'}), 400
    # Upsert — no duplicate
    _col(collection).update_one(
        {'name': name},
        {'$setOnInsert': {'name': name, 'createdAt': datetime.datetime.utcnow()}},
        upsert=True
    )
    return jsonify({'ok': True, 'name': name})


# ── DELETE /api/meta/<collection>/<name> ─────────────────────────────────────
@meta_bp.route('/<collection>/<name>', methods=['DELETE'])
@jwt_required()
def delete_entry(collection, name):
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    if collection not in COLLECTIONS:
        return jsonify({'error': 'Invalid collection'}), 400
    _col(collection).delete_one({'name': name})
    return jsonify({'ok': True})


# ── GET /api/meta/categories/images ──────────────────────────────────────────
@meta_bp.route('/categories/images', methods=['GET'])
def category_images():
    """Public — catégories avec leur image (pour la barre de catégories)."""
    docs = list(_col('categories').find().sort('name', 1))
    return jsonify({'items': [{'name': d['name'], 'image': d.get('image', '')} for d in docs]})


# ── PUT /api/meta/categories/image ───────────────────────────────────────────
@meta_bp.route('/categories/image', methods=['PUT'])
@jwt_required()
def set_category_image():
    """Admin — définit (ou efface) l'image d'une catégorie."""
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    image = (data.get('image') or '').strip()
    if not name:
        return jsonify({'error': 'name required'}), 400
    _col('categories').update_one(
        {'name': name},
        {'$set': {'image': image}, '$setOnInsert': {'name': name, 'createdAt': datetime.datetime.utcnow()}},
        upsert=True
    )
    return jsonify({'ok': True})


# ── GET /api/meta/brands/logos ───────────────────────────────────────────────
@meta_bp.route('/brands/logos', methods=['GET'])
def brand_logos():
    """Public — marques de la bande défilante de l'accueil : toutes les marques qui ont des produits
    (+ celles ajoutées à la main), avec leur logo. Triées par nombre de produits."""
    db = get_db()
    counts = {}
    for r in db['products'].aggregate([{'$group': {'_id': '$brand', 'n': {'$sum': 1}}}]):
        b = (r['_id'] or '').strip()
        if b:
            key = b.upper()
            counts[key] = counts.get(key, 0) + r['n']
    meta = {(d['name'] or '').strip().upper(): d for d in _col('brands').find()}
    names = {k: (meta[k]['name'] if k in meta else k) for k in set(counts) | set(meta)}
    items = []
    for key, name in names.items():
        d = meta.get(key, {})
        items.append({'name': name, 'logo': d.get('logo', ''), 'products': counts.get(key, 0),
                      'hidden': bool(d.get('hidden'))})
    items.sort(key=lambda x: (-x['products'], x['name']))
    return jsonify({'items': items})


# ── PUT /api/meta/brands/logo  { name, logo?, hidden? } ─────────────────────────
@meta_bp.route('/brands/logo', methods=['PUT'])
@jwt_required()
def set_brand_logo():
    """Admin — logo d'une marque (URL R2) et affichage dans la bande défilante."""
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    data = request.get_json() or {}
    name = (data.get('name') or '').strip()
    if not name:
        return jsonify({'error': 'name required'}), 400
    upd = {}
    if 'logo' in data:
        upd['logo'] = (data.get('logo') or '').strip()
    if 'hidden' in data:
        upd['hidden'] = bool(data.get('hidden'))
    import re as _re
    existing = _col('brands').find_one({'name': {'$regex': f'^{_re.escape(name)}$', '$options': 'i'}})
    if existing:
        _col('brands').update_one({'_id': existing['_id']}, {'$set': upd})
    else:
        _col('brands').insert_one({'name': name, 'createdAt': datetime.datetime.utcnow(), **upd})
    return jsonify({'ok': True})


# ── POST /api/meta/seed ───────────────────────────────────────────────────────
@meta_bp.route('/seed', methods=['POST'])
@jwt_required()
def seed():
    """Seed initial data from existing products + defaults."""
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403

    db = get_db()
    products = list(db['products'].find({}, {'brand':1,'category':1,'colors':1,'sizes':1}))

    seeds = {
        'categories': ['smartphones','cameras','headphones','watches','accessories','tablets','batteries'],
        'sizes':      ['XS','S','M','L','XL','XXL','64GB','128GB','256GB','512GB'],
        'brands':     list({p['brand'] for p in products if p.get('brand')}),
        'colors':     list({'שחור','לבן','כסף','אפור','זהב','ורוד','אדום','כחול','ירוק','סגול','כתום','טיטניום','שמפניה'} |
                          {c for p in products for c in (p.get('colors') or []) if c}),
    }
    # Add categories and sizes from products
    seeds['categories'] += [p['category'] for p in products if p.get('category')]
    seeds['categories'] = list(set(seeds['categories']))

    now = datetime.datetime.utcnow()
    totals = {}
    for col, names in seeds.items():
        count = 0
        for name in names:
            if not name: continue
            r = _col(col).update_one(
                {'name': name},
                {'$setOnInsert': {'name': name, 'createdAt': now}},
                upsert=True
            )
            if r.upserted_id:
                count += 1
        totals[col] = count

    return jsonify({'seeded': totals})