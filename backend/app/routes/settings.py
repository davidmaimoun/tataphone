"""
settings.py (routes) — API des paramètres boutique.
  GET  /api/settings        → public (lecture, pour cart/checkout/bannière)
  PUT  /api/settings        → admin (modification)

À enregistrer dans create_app() :
  from app.routes.settings import settings_bp
  app.register_blueprint(settings_bp, url_prefix='/api/settings')
"""
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt, verify_jwt_in_request

from app.models import settings as SettingsModel
from app.models import product as ProductModel

settings_bp = Blueprint('settings', __name__)


def _is_admin():
    try:
        verify_jwt_in_request()
        return get_jwt().get('role', 'user') == 'admin'
    except Exception:
        return False


@settings_bp.route('', methods=['GET'])
@settings_bp.route('/', methods=['GET'])
def get_settings():
    """Public — lecture des settings (cart, checkout, bannière promo)."""
    s = SettingsModel.get_settings()
    # On peut exposer tout : ce sont des infos publiques (TVA, livraison, infos boutique)
    return jsonify(s)


@settings_bp.route('/banner', methods=['GET'])
def get_banner_products():
    """Public — config du hero banner : tabs (slides) avec produits peuplés + legacy flat."""
    s = SettingsModel.get_settings()

    # legacy : liste plate (compat ascendante)
    flat = []
    for pid in (s.get('bannerProductIds') or []):
        p = ProductModel.get_by_id(pid)
        if p:
            flat.append(p)

    # tabs
    slides = []
    for sl in (s.get('heroSlides') or []):
        out = dict(sl)
        prods = []
        if sl.get('type') != 'image':
            for pid in (sl.get('productIds') or []):
                p = ProductModel.get_by_id(pid)
                if p:
                    prods.append(p)
        out['products'] = prods
        slides.append(out)

    return jsonify({'products': flat, 'slides': slides})


@settings_bp.route('/banner-image', methods=['POST'])
def upload_banner_image():
    """Admin — upload d'une image de banner vers R2, renvoie son URL."""
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    f = request.files.get('file') or request.files.get('image')
    if not f:
        return jsonify({'error': 'Aucun fichier'}), 400
    try:
        from app.services.r2_storage import upload_to_r2
        url = upload_to_r2(f)
        return jsonify({'url': url})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@settings_bp.route('', methods=['PUT'])
@settings_bp.route('/', methods=['PUT'])
def update_settings():
    """Admin — modification des settings."""
    if not _is_admin():
        return jsonify({'error': 'Admin only'}), 403
    data = request.get_json() or {}
    updated = SettingsModel.update_settings(data)
    return jsonify(updated)