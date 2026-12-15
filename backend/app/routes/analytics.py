"""
analytics.py — statistiques de la boutique (sans outil externe, tout est dans MongoDB).

  POST /api/analytics/event      → public : le site envoie un événement (page vue, recherche, etc.)
  GET  /api/analytics/overview   → admin  : toutes les stats d'une période (?days=1|7|30|90|365)

Événements enregistrés (collection `events`, effacés automatiquement après ~13 mois) :
  pageview        page vue
  search          recherche (q, nombre de résultats)
  product_view    fiche produit ouverte
  add_to_cart     ajout au panier
  begin_checkout  arrivée sur la page de paiement

Les commandes et le chiffre d'affaires viennent directement de la collection `orders`.
Visiteur = navigateur (id anonyme en localStorage) ; session = visite (30 min d'inactivité max).
"""
import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt, verify_jwt_in_request
from bson import ObjectId

from app.db import get_db

analytics_bp = Blueprint('analytics', __name__)

EVENT_TYPES = {'pageview', 'search', 'product_view', 'add_to_cart', 'begin_checkout'}
RETENTION_DAYS = 400
BOT_RE = re.compile(r'bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp/', re.I)

try:
    from zoneinfo import ZoneInfo
    IL_TZ = ZoneInfo('Asia/Jerusalem')
except Exception:                       # Python < 3.9 : approximation UTC+2
    IL_TZ = timezone(timedelta(hours=2))


# ── Utilitaires ──────────────────────────────────────────────────────────────

def _events():
    return get_db()['events']


def create_indexes():
    col = _events()
    try:
        col.create_index('ts', expireAfterSeconds=RETENTION_DAYS * 86400, name='ts_ttl')
    except Exception as e:
        print(f'[ANALYTICS] index ts: {e}')
    col.create_index([('type', 1), ('ts', 1)])
    col.create_index('sid')


def _is_admin():
    try:
        verify_jwt_in_request()
        return get_jwt().get('role', 'user') == 'admin'
    except Exception:
        return False


def _il(dt_utc):
    """datetime UTC naïf → datetime heure d'Israël."""
    return dt_utc.replace(tzinfo=timezone.utc).astimezone(IL_TZ)


def _il_midnight_utc(days_back=0):
    """Minuit (heure d'Israël) il y a `days_back` jours, exprimé en UTC naïf."""
    now_il = datetime.now(IL_TZ)
    mid = (now_il - timedelta(days=days_back)).replace(hour=0, minute=0, second=0, microsecond=0)
    return mid.astimezone(timezone.utc).replace(tzinfo=None)


def _s(v, n=200):
    return str(v)[:n] if v is not None else ''


def _source(ref, utm):
    """Classe la provenance d'une visite."""
    if utm:
        u = utm.lower()
        for k in ('google', 'facebook', 'instagram', 'whatsapp', 'tiktok', 'email', 'youtube'):
            if k in u:
                return k
        return u[:30]
    if not ref:
        return 'direct'
    host = (urlparse(ref).hostname or '').lower().replace('www.', '')
    if not host:
        return 'direct'
    for k, label in (('google', 'google'), ('bing', 'bing'), ('yahoo', 'yahoo'), ('duckduckgo', 'duckduckgo'),
                     ('facebook', 'facebook'), ('fb.', 'facebook'), ('instagram', 'instagram'),
                     ('whatsapp', 'whatsapp'), ('wa.me', 'whatsapp'), ('t.co', 'twitter'), ('twitter', 'twitter'),
                     ('tiktok', 'tiktok'), ('youtube', 'youtube'), ('zap.co.il', 'zap')):
        if k in host:
            return label
    return host[:40]


def _norm_q(q):
    return re.sub(r'\s+', ' ', (q or '').strip().lower())[:80]


# ── POST /api/analytics/event ────────────────────────────────────────────────

@analytics_bp.route('/event', methods=['POST'])
def track_event():
    # Envoyé par navigator.sendBeacon (text/plain) → on lit le corps brut
    try:
        raw = request.get_data(cache=False, as_text=True) or '{}'
        if len(raw) > 4000:
            return ('', 204)
        d = json.loads(raw)
    except Exception:
        return ('', 204)

    t = d.get('type')
    vid, sid = _s(d.get('vid'), 40), _s(d.get('sid'), 40)
    if t not in EVENT_TYPES or not vid or not sid:
        return ('', 204)
    if BOT_RE.search(request.headers.get('User-Agent', '')):
        return ('', 204)

    now = datetime.utcnow()
    il = _il(now)
    doc = {
        'type': t, 'vid': vid, 'sid': sid, 'ts': now,
        'day': il.strftime('%Y-%m-%d'), 'hour': il.hour, 'dow': (il.weekday() + 1) % 7,   # 0 = dimanche
        'path': _s(d.get('path'), 200),
        'device': d.get('device') if d.get('device') in ('mobile', 'tablet', 'desktop') else 'desktop',
    }
    if d.get('landing'):                                  # 1er événement de la visite
        doc['landing'] = True
        doc['newVisitor'] = bool(d.get('newVisitor'))
        doc['source'] = _source(_s(d.get('ref'), 300), _s(d.get('utm'), 60))
    if t == 'search':
        doc['q'] = _s(d.get('q'), 80)
        doc['qn'] = _norm_q(d.get('q'))
        try:
            doc['results'] = max(0, int(d.get('results', 0)))
        except (TypeError, ValueError):
            doc['results'] = 0
        doc['voice'] = bool(d.get('voice'))
        if not doc['qn']:
            return ('', 204)
    if t in ('product_view', 'add_to_cart'):
        doc['productId'] = _s(d.get('productId'), 40)
        doc['productName'] = _s(d.get('productName'), 160)
        if not doc['productId']:
            return ('', 204)
        if t == 'add_to_cart':
            try:
                doc['qty'] = max(1, min(99, int(d.get('qty', 1))))
            except (TypeError, ValueError):
                doc['qty'] = 1
    if t == 'begin_checkout':
        try:
            doc['value'] = float(d.get('value', 0))
        except (TypeError, ValueError):
            doc['value'] = 0

    try:
        _events().insert_one(doc)
    except Exception as e:
        print(f'[ANALYTICS] insert failed: {e}')
    return ('', 204)


# ── Agrégations ──────────────────────────────────────────────────────────────

def _traffic_totals(since, until):
    m = {'ts': {'$gte': since, '$lt': until}}
    r = list(_events().aggregate([
        {'$match': m},
        {'$group': {'_id': None,
                    'pv': {'$sum': {'$cond': [{'$eq': ['$type', 'pageview']}, 1, 0]}},
                    'v': {'$addToSet': '$vid'}, 's': {'$addToSet': '$sid'}}},
    ]))
    if not r:
        return {'pageviews': 0, 'visitors': 0, 'sessions': 0}
    return {'pageviews': r[0]['pv'], 'visitors': len(r[0]['v']), 'sessions': len(r[0]['s'])}


def _orders_in(since, until):
    q = {'createdAt': {'$gte': since, '$lt': until}, 'paymentMethod': {'$ne': 'test'}, 'deleted': {'$ne': True}}
    return list(get_db()['orders'].find(q, {'createdAt': 1, 'total': 1, 'status': 1, 'paymentStatus': 1,
                                            'items': 1, 'userId': 1, 'customer.email': 1}))


def _order_totals(orders):
    from app.models.order import normalize_status
    valid = [o for o in orders if normalize_status(o.get('status')) != 'cancelled']
    revenue = sum(float(o.get('total') or 0) for o in valid)
    return {
        'orders': len(valid),
        'revenue': round(revenue, 2),
        'aov': round(revenue / len(valid), 2) if valid else 0,
        'paid': sum(1 for o in valid if o.get('paymentStatus') == 'paid'),
        'cancelled': len(orders) - len(valid),
    }


def _kpis(since, until):
    t = _traffic_totals(since, until)
    o = _order_totals(_orders_in(since, until))
    t.update(o)
    t['conversion'] = round(o['orders'] / t['sessions'] * 100, 2) if t['sessions'] else 0
    t['pagesPerSession'] = round(t['pageviews'] / t['sessions'], 2) if t['sessions'] else 0
    return t


def _group_count(match, key, limit=None, extra=None, sort=-1):
    pipe = [{'$match': match}, {'$group': {'_id': f'${key}', 'n': {'$sum': 1}, **(extra or {})}},
            {'$sort': {'n': sort}}]
    if limit:
        pipe.append({'$limit': limit})
    return list(_events().aggregate(pipe))


# ── GET /api/analytics/overview ──────────────────────────────────────────────

@analytics_bp.route('/overview', methods=['GET'])
def overview():
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    try:
        days = max(1, min(400, int(request.args.get('days', 30))))
    except ValueError:
        days = 30

    until = datetime.utcnow()
    since = _il_midnight_utc(days - 1)                     # « 1 jour » = aujourd'hui depuis minuit
    span = until - since
    prev_since, prev_until = since - span, since
    rng = {'ts': {'$gte': since, '$lt': until}}
    db = get_db()

    kpis = _kpis(since, until)
    prev = _kpis(prev_since, prev_until)

    # Courbe quotidienne (visiteurs, sessions, pages vues, commandes, CA)
    daily = {}
    d0 = _il(since).date()
    for i in range(days):
        k = (d0 + timedelta(days=i)).strftime('%Y-%m-%d')
        daily[k] = {'date': k, 'visitors': 0, 'sessions': 0, 'pageviews': 0, 'orders': 0, 'revenue': 0}
    for r in _events().aggregate([
        {'$match': rng},
        {'$group': {'_id': '$day', 'pv': {'$sum': {'$cond': [{'$eq': ['$type', 'pageview']}, 1, 0]}},
                    'v': {'$addToSet': '$vid'}, 's': {'$addToSet': '$sid'}}},
    ]):
        if r['_id'] in daily:
            daily[r['_id']].update(pageviews=r['pv'], visitors=len(r['v']), sessions=len(r['s']))
    from app.models.order import normalize_status
    orders = _orders_in(since, until)
    for o in orders:
        if normalize_status(o.get('status')) == 'cancelled' or not o.get('createdAt'):
            continue
        k = _il(o['createdAt']).strftime('%Y-%m-%d')
        if k in daily:
            daily[k]['orders'] += 1
            daily[k]['revenue'] = round(daily[k]['revenue'] + float(o.get('total') or 0), 2)

    # Entonnoir de conversion (nombre de sessions ayant atteint chaque étape)
    steps = {r['_id']: r['n'] for r in _events().aggregate([
        {'$match': {**rng, 'type': {'$in': ['product_view', 'add_to_cart', 'begin_checkout']}}},
        {'$group': {'_id': {'s': '$sid', 't': '$type'}}},
        {'$group': {'_id': '$_id.t', 'n': {'$sum': 1}}},
    ])}
    funnel = [
        {'key': 'sessions', 'label': 'Visits', 'n': kpis['sessions']},
        {'key': 'product_view', 'label': 'Viewed a product', 'n': steps.get('product_view', 0)},
        {'key': 'add_to_cart', 'label': 'Added to cart', 'n': steps.get('add_to_cart', 0)},
        {'key': 'begin_checkout', 'label': 'Reached checkout', 'n': steps.get('begin_checkout', 0)},
        {'key': 'orders', 'label': 'Ordered', 'n': kpis['orders']},
    ]

    # Heures / jours de la semaine (pages vues, heure d'Israël)
    pv = {**rng, 'type': 'pageview'}
    hours = [0] * 24
    for r in _group_count(pv, 'hour'):
        if isinstance(r['_id'], int) and 0 <= r['_id'] < 24:
            hours[r['_id']] = r['n']
    weekdays = [0] * 7
    for r in _group_count(pv, 'dow'):
        if isinstance(r['_id'], int) and 0 <= r['_id'] < 7:
            weekdays[r['_id']] = r['n']

    # Appareils, provenance, nouveaux / fidèles (sur la 1re page de chaque visite)
    land = {**rng, 'landing': True}
    devices = [{'name': r['_id'] or 'desktop', 'n': r['n']} for r in _group_count(land, 'device')]
    sources = [{'name': r['_id'] or 'direct', 'n': r['n']} for r in _group_count(land, 'source', 12)]
    new_ret = {('new' if r['_id'] else 'returning'): r['n'] for r in _group_count(land, 'newVisitor')}

    # Pages les plus vues
    top_pages = [{'path': r['_id'], 'n': r['n']} for r in _group_count(pv, 'path', 12)]

    # Recherches
    srch = {**rng, 'type': 'search'}
    total_searches = _events().count_documents(srch)
    top_searches = [{'q': r['_id'], 'n': r['n'], 'results': round(r.get('avg') or 0)}
                    for r in _group_count(srch, 'qn', 20, {'avg': {'$avg': '$results'}})]
    zero_searches = [{'q': r['_id'], 'n': r['n']}
                     for r in _group_count({**srch, 'results': 0}, 'qn', 20)]
    zero_total = _events().count_documents({**srch, 'results': 0})
    voice_total = _events().count_documents({**srch, 'voice': True})

    # Produits : vus, ajoutés au panier, vendus
    views = {r['_id']: r for r in _group_count({**rng, 'type': 'product_view'}, 'productId',
                                               extra={'name': {'$last': '$productName'}})}
    carts = {r['_id']: r for r in _events().aggregate([
        {'$match': {**rng, 'type': 'add_to_cart'}},
        {'$group': {'_id': '$productId', 'n': {'$sum': 1}, 'qty': {'$sum': '$qty'}, 'name': {'$last': '$productName'}}},
    ])}
    sold = {}
    for o in orders:
        if normalize_status(o.get('status')) == 'cancelled':
            continue
        for it in o.get('items') or []:
            pid = str(it.get('product') or '')
            s = sold.setdefault(pid, {'qty': 0, 'revenue': 0, 'name': it.get('name', '')})
            s['qty'] += int(it.get('qty') or 1)
            s['revenue'] = round(s['revenue'] + float(it.get('price') or 0) * int(it.get('qty') or 1), 2)

    # Catalogue (noms + images à jour, et pour trouver les produits jamais vus)
    catalog = {}
    for p in db['products'].find({}, {'name': 1, 'images': 1, 'stock': 1, 'price': 1, 'priceMin': 1}):
        imgs = p.get('images') or []
        catalog[str(p['_id'])] = {'name': p.get('name', ''), 'image': imgs[0] if imgs else '',
                                  'stock': p.get('stock', 0), 'price': p.get('priceMin') or p.get('price') or 0}

    def prow(pid):
        c = catalog.get(pid, {})
        v, a, s = views.get(pid, {}), carts.get(pid, {}), sold.get(pid, {})
        nv = v.get('n', 0)
        return {'id': pid, 'name': c.get('name') or v.get('name') or a.get('name') or s.get('name') or pid,
                'image': c.get('image', ''), 'stock': c.get('stock'), 'price': c.get('price'),
                'views': nv, 'carts': a.get('n', 0), 'sold': s.get('qty', 0), 'revenue': s.get('revenue', 0),
                'cartRate': round(a.get('n', 0) / nv * 100, 1) if nv else 0}

    ids = set(views) | set(carts) | set(sold)
    rows = [prow(pid) for pid in ids if pid]
    most_viewed = sorted(rows, key=lambda r: -r['views'])[:10]
    most_carted = sorted([r for r in rows if r['carts']], key=lambda r: -r['carts'])[:10]
    best_sellers = sorted([r for r in rows if r['sold']], key=lambda r: (-r['sold'], -r['revenue']))[:10]
    least_viewed = sorted([prow(pid) for pid in catalog], key=lambda r: (r['views'], r['name']))[:10]
    low_stock = sorted([{'id': pid, **c} for pid, c in catalog.items() if (c.get('stock') or 0) <= 2],
                       key=lambda r: (r.get('stock') or 0, r['name']))[:10]
    viewed_not_bought = sorted([r for r in rows if r['views'] >= 5 and not r['sold']],
                               key=lambda r: -r['views'])[:10]

    # Clients
    users_new = db['users'].count_documents({'createdAt': {'$gte': since, '$lt': until}})

    # En direct : visiteurs actifs ces 5 dernières minutes
    live = len(_events().distinct('vid', {'ts': {'$gte': until - timedelta(minutes=5)}}))

    return jsonify({
        'range': {'days': days, 'since': _il(since).isoformat(), 'until': _il(until).isoformat()},
        'kpis': kpis, 'prev': prev, 'live': live,
        'daily': list(daily.values()),
        'funnel': funnel,
        'hours': hours, 'weekdays': weekdays,
        'devices': devices, 'sources': sources,
        'visitorsType': {'new': new_ret.get('new', 0), 'returning': new_ret.get('returning', 0)},
        'topPages': top_pages,
        'search': {'total': total_searches, 'zeroTotal': zero_total, 'voice': voice_total,
                   'top': top_searches, 'zero': zero_searches},
        'products': {'mostViewed': most_viewed, 'mostCarted': most_carted, 'bestSellers': best_sellers,
                     'leastViewed': least_viewed, 'viewedNotBought': viewed_not_bought,
                     'lowStock': low_stock},
        'usersNew': users_new,
    })
