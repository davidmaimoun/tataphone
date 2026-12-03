# Tataphone — Carrousels Nokia / סלולר / טאבלטים / נגנים (home)

Dézipper À LA RACINE du repo (là où il y a backend/ et frontend/) en remplaçant les fichiers,
puis : git add -A && git commit -m "home carousels" && git push
et sur le serveur : sudo -u tataphone ./update_tataphone.sh

Fichiers :
- frontend/src/app/page.jsx     4 carrousels sous la section « הכל כשר » (10 produits les plus récents chacun,
                                 section masquée s'il n'y a aucun produit). Pour changer une catégorie :
                                 modifier `cat:'...'` dans le Promise.all (valeur EXACTE du champ category en base).
- frontend/src/app/globals.css  mobile : 2 cartes + un bout de la 3e dans TOUS les carrousels
                                 (contient aussi les styles de la page אודות du zip précédent)
