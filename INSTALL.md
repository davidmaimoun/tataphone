# Tataphone — pages catégorie = même navigateur que כל המוצרים

Dézipper À LA RACINE du repo (remplacer), puis git push + sudo -u tataphone ./update_tataphone.sh (front + back).

- components/product/ProductsBrowser.jsx (nouveau) : tri, drawer de filtres, badges — partagé par /products et /c/<slug>
- app/c/[slug]/page.jsx : catégorie verrouillée, sous-catégories / marques / promo / prix / tri, URL reste /c/<slug>?…
- Promos toujours en premier (tri מומלץ) + légère bordure rouge
- Admin > Products : colonne NEW pour activer/retirer le badge חדש
- backend/app/models/product.py : noAutoNew normalisé (true/false)
- Inclut les zips précédents (survol des cartes, drawer)
