# Nouvelles bannières home (3)

À installer après tataphone-nav-sticky.zip.

1. Dézipper à la racine du repo (3 images dans frontend/public/banner + HeroBanner.jsx).
2. git add -A && git commit -m "Home: 3 nouvelles bannières" && git push
3. Sur le serveur : sudo -u tataphone ./update_tataphone.sh

Important : ces bannières sont les bannières PAR DÉFAUT. Si des slides sont déjà
configurées dans Admin › Banner, ce sont elles qui s'affichent. Dans ce cas, soit supprimer
ces slides, soit y charger les 3 images (liens : /products?brand=ESCOLLS, /products?sale=true,
page « טלפונים כשרים »).
Les anciennes images orange restent dans le dossier (non utilisées), on peut les supprimer plus tard.
