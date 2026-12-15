from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt

from app.models import promotion as Promo

promotions_bp = Blueprint('promotions', __name__)


def _is_admin():
    return get_jwt().get('role', 'user') == 'admin'


# GET /api/promotions — public (l'accueil affiche les campagnes) ; termine au passage les promos expirées
@promotions_bp.route('/', methods=['GET'])
def list_promotions():
    return jsonify(Promo.get_all())


# POST /api/promotions — crée une campagne ou un prix spécial ET applique les prix
#   { kind: 'campaign'|'single', name, subtitle?, mode: 'percent'|'amount'|'price', value, productIds:[...],
#     showOnHome?, endDate? ('2026-12-20T23:59', heure d'Israël) }
@promotions_bp.route('/', methods=['POST'])
@jwt_required()
def create_promotion():
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    try:
        promo, skipped = Promo.create(request.get_json() or {})
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    return jsonify({'promotion': promo, 'skipped': skipped}), 201


# PUT /api/promotions/:id — nom / sous-titre / affichage accueil / date de fin (les prix ne changent pas)
@promotions_bp.route('/<promo_id>', methods=['PUT'])
@jwt_required()
def update_promotion(promo_id):
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    data = request.get_json() or {}
    upd = {k: data[k] for k in ('name', 'subtitle', 'showOnHome') if k in data}
    if data.get('style') in Promo.STYLES:
        upd['style'] = data['style']
    if 'endDate' in data:
        upd['endDate'] = Promo._parse_end(data['endDate'])
    Promo.col().update_one({'_id': Promo._oid(promo_id)}, {'$set': upd})
    return jsonify(Promo.serialize(Promo.col().find_one({'_id': Promo._oid(promo_id)})))


# DELETE /api/promotions/:id — termine la promo : les prix normaux sont remis
@promotions_bp.route('/<promo_id>', methods=['DELETE'])
@jwt_required()
def delete_promotion(promo_id):
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    return jsonify({'restored': Promo.remove(promo_id)})


# DELETE /api/promotions/:id/products/:pid — retire un seul produit de la promo (prix normal remis)
@promotions_bp.route('/<promo_id>/products/<product_id>', methods=['DELETE'])
@jwt_required()
def remove_product(promo_id, product_id):
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    Promo.remove_product(promo_id, product_id)
    return jsonify({'ok': True})
