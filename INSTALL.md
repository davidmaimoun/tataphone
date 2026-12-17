# Bloc promo = 3 images (comme l'aperçu) + menu qui ne s'ouvre plus au scroll + 🔥 retiré

À installer après tataphone-promo-bento.zip (ou à sa place s'il n'a pas été installé).

1. Dézipper à la racine du repo.
2. Si tataphone-promo-bento.zip avait été installé, supprimer le fichier devenu inutile :
   git rm frontend/src/components/ui/PromoSmallTile.jsx
3. git add -A && git commit -m "Home: bloc promo en images, menu stable au scroll" && git push
4. Sur le serveur : sudo -u tataphone ./update_tataphone.sh

Admin › Banner › Promo tiles : seulement image + lien pour chaque tuile
(vide = image par défaut : bento-promo / bento-nokia / bento-escolls).
