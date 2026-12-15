# Tataphone — import Excel du catalogue + badges + noms hébreu/anglais + URL SEO

Dézipper À LA RACINE du repo en remplaçant, puis :
  git add -A && git commit -m "catalog import + badges + seo urls" && git push
  sur le serveur : sudo -u tataphone ./update_tataphone.sh   (backend ET frontend)

Ensuite : Admin > Import > « Import the product catalog (Excel) » → choisir l'Excel du client tel quel
→ vérifier l'aperçu (produits, couleurs, prix, marges, avertissements) → « Import … products ».
Puis Admin > Images pour les photos (fichiers nommés <מק"ט>.jpg, <מק"ט>_2.jpg …).

Backend
- app/services/catalog_import.py (nouveau)  lecture Excel, regroupement par English name, variantes par Color, avertissements
- app/routes/products.py      POST /api/products/import-catalog/preview et /commit
- app/models/product.py       champs badges + noAutoNew, filtre ?sub= (sous-catégorie), recherche par מק"ט de variante, code-barres gardé
- app/routes/orders.py        coût d'achat de la variante enregistré sur la commande (comptabilité)

Frontend
- components/admin/CatalogImport.jsx (nouveau) + app/admin/import/page.jsx   écran d'import avec aperçu
- app/admin/products/page.jsx   champs « English name » et « Badges » dans la fiche produit admin
- components/product/ProductCard.jsx + app/globals.css   ruban bleu (badge), חדש vert, מבצע rouge, nom anglais sous le titre
- app/products/[id]/*            nom anglais sous le titre, badges, URL /products/<nom-anglais>-<id>, redirections
- src/middleware.js (nouveau)    anciennes URL /products/<id> → redirection 308 vers la nouvelle URL
- lib/seo.js                     productHref() / productSlug() — toutes les URL produit
- app/products/page.jsx          filtre « סוג » (sous-catégorie)
- + tous les liens vers les fiches produit (cartes, recherche, panier, sitemap, etc.)
