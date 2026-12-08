# Tataphone — correctif page « משהו השתבש »

Cause : Navbar.jsx (zip retouches mobile) appelait la fonction prune() du correctif wishlist, qui n avait pas été installé.

Dézipper À LA RACINE du repo en remplaçant, puis git push + sudo -u tataphone ./update_tataphone.sh (backend ET frontend).
