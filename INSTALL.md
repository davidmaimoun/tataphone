# Tataphone — bande des marques avec logos

⚠️ À installer APRÈS le zip « promos » (page.jsx et globals.css contiennent aussi ses changements).

Dézipper À LA RACINE du repo en remplaçant, puis git push + sudo -u tataphone ./update_tataphone.sh (backend ET frontend).

Ensuite : Admin > « Categories & brands » > Brand logos → Upload le logo de chaque marque (PNG transparent, format large ~300×100).

- backend/app/routes/meta.py : GET /api/meta/brands/logos (public), PUT /api/meta/brands/logo (admin)
- BrandsStrip.jsx : marques = celles des produits en base, logo si uploadé sinon le nom ; clic → recherche de la marque ; pause au survol
- admin/categories/page.jsx : section « Brand logos » (upload, retirer, masquer de la bande)
