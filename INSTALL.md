# Tataphone — photos par couleur + nouvelles promotions (campagnes / prix spéciaux)

1. Dézipper À LA RACINE du repo en remplaçant, puis :
     git add -A && git commit -m "promotions + photos couleurs" && git push
   Serveur : sudo -u tataphone ./update_tataphone.sh   (backend ET frontend)

2. Réparer les photos déjà envoyées (celles de la 1re couleur attachées à tout le produit) :
     cd /var/www/tataphone/backend
     sudo -u tataphone venv/bin/python scripts/fix_variant_images.py          # simulation
     sudo -u tataphone venv/bin/python scripts/fix_variant_images.py --yes

Contenu
- backend/app/routes/products.py        Admin > Images : le מק"ט est d'abord cherché dans les COULEURS
- backend/scripts/fix_variant_images.py réparation des photos existantes
- backend/app/models/promotion.py + routes/promotions.py   campagnes (% ou ₪) et prix spéciaux (% ou nouveau prix),
                                         fin automatique à la date choisie, prix normaux remis à la fin
- backend/app/services/catalog_import.py  réimporter l'Excel garde les promos en cours
- backend/app/models/product.py          filtre ?promo=<id>
- frontend/src/app/admin/promotions/page.jsx   nouvelle page Promotions
- frontend/src/components/ui/PromoCampaignSection.jsx + Countdown.jsx + globals.css   titre de campagne (3 styles) + compte à rebours
- frontend/src/app/page.jsx              campagnes EN PREMIER sur l'accueil
- frontend/src/app/products/page.jsx     « לכל מוצרי המבצע » → liste des produits de la campagne
- frontend/src/app/revalidate/route.js + services/api.js   le site se met à jour tout de suite après les changements admin
