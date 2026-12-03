# Tataphone — Analytics + page אודות + nouveau Dashboard

## Installation
1. Dézipper À LA RACINE du repo (là où il y a `backend/` et `frontend/`) en écrasant les fichiers :
   - Windows : clic droit > Extraire tout > choisir le dossier du repo > remplacer
   - ou : `unzip -o tataphone-analytics.zip -d chemin/vers/tataphone`
2. `git add -A && git commit -m "analytics + about" && git push`
3. Sur le serveur : `sudo -u tataphone ./update_tataphone.sh`
   (le backend ET le frontend doivent redémarrer — la nouvelle route API est /api/analytics)
4. Si besoin : Cloudflare > Purge Everything.

Rien à installer : pas de nouvelle dépendance (recharts était déjà là), pas de migration.
La collection MongoDB `events` et ses index se créent toute seule au démarrage de l'API.
Les événements sont effacés automatiquement après ~13 mois.

## Fichiers
Nouveaux :
- backend/app/routes/analytics.py               API : collecte des événements + stats admin
- frontend/src/lib/analytics.js                  fonction track()
- frontend/src/components/analytics/AnalyticsTracker.jsx   pages vues automatiques
- frontend/src/components/admin/analytics/kit.jsx          cartes, graphiques, conseils (partagés)
- frontend/src/app/admin/analytics/page.jsx      onglet Analytics
- frontend/src/app/about/page.jsx                page אודות

Modifiés :
- backend/app/__init__.py                        enregistre /api/analytics
- frontend/src/app/admin/page.jsx                nouveau Dashboard
- frontend/src/app/admin/layout.jsx              lien « Analytics » dans le menu
- frontend/src/components/layout/PublicChrome.jsx   monte le tracker
- frontend/src/app/search/page.jsx               suit les recherches (+ nb de résultats)
- frontend/src/app/products/[id]/ProductDetailClient.jsx   suit les fiches vues
- frontend/src/stores/cartStore.js               suit les ajouts au panier
- frontend/src/app/checkout/page.jsx             suit l'arrivée au paiement
- frontend/src/app/globals.css                   animations de la page אודות (ajout en fin de fichier)
- frontend/src/components/layout/Footer.jsx      lien אודות
- frontend/src/app/sitemap.js                    /about
- Navbar.jsx, HomeHero.jsx, app/products/page.jsx : dernières versions (barre compacte au scroll)
