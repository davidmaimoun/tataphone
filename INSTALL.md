# Tataphone — photos « remplacer » corrigé + remise à zéro du catalogue

Dézipper À LA RACINE du repo en remplaçant, puis git push + sudo -u tataphone ./update_tataphone.sh

- backend/app/routes/products.py      Admin > Images en mode « Replace » : les anciennes photos de la variante
                                       sont maintenant retirées (avant, les nouvelles s'ajoutaient).
- backend/scripts/reset_catalog.py    supprime tous les produits + leurs photos R2 (voir commandes dans le chat).
