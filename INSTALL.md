# Bannière home : image mobile séparée par slide

À installer après tataphone-trust4.zip.

1. Dézipper à la racine du repo.
   frontend : HeroBanner.jsx, app/admin/banner/page.jsx, 3 images mobiles (public/banner/*-m.jpg)
   backend  : app/models/settings.py (champ mobileImage des slides)
2. git add -A && git commit -m "Hero: image mobile par slide" && git push
3. Sur le serveur : sudo -u tataphone ./update_tataphone.sh  (redémarre aussi l'API)

Dans Admin › Banner : pour chaque slide, cliquer sur le carré « Mobile » pour charger
l'image mobile (carrée 1080×1080), puis Save. Sans image mobile → l'image PC est utilisée.
