# Tataphone — commandes en ligne fermées (interrupteur admin)

Dézipper À LA RACINE du repo en remplaçant, puis git push + sudo -u tataphone ./update_tataphone.sh (backend ET frontend).

Par défaut : commandes FERMÉES. Pour ouvrir plus tard : Admin > Settings > « Online orders » > Save.

- backend/app/models/settings.py       nouveau réglage ordersEnabled (false par défaut)
- backend/app/routes/orders.py         l'API refuse les commandes (403) quand c'est fermé, sauf pour l'admin
- frontend/src/components/cart/OrdersGate.jsx   (nouveau) message « ההזמנות באתר ייפתחו בקרוב » + bouton WhatsApp
- frontend/src/components/ui/CartDrawer.jsx     bouton « לתשלום » remplacé quand c'est fermé
- frontend/src/app/cart/page.jsx                idem
- frontend/src/app/checkout/page.jsx            paiement remplacé par le message
- frontend/src/app/admin/settings/page.jsx      interrupteur « Online orders »
