# Tataphone — sous-catégorie (fil d Ariane + badges)

Dézipper À LA RACINE du repo en remplaçant, puis git push + sudo -u tataphone ./update_tataphone.sh (frontend seulement).

- fiche produit : ראשי › מוצרים › סלולר › טלפונים תומכי כשר › produit (cliquable) + badge de sous-catégorie à côté des badges
- cartes : petit badge discret sous le titre (vert = כשרים, bleu = תומכי כשר)
- données Google (BreadcrumbList) avec la sous-catégorie

Pour retirer le badge des cartes si tu ne l aimes pas : dans components/product/ProductCard.jsx, supprimer la ligne « Sous-catégorie : badge discret » et la ligne suivante.
