import { redirect } from 'next/navigation'

// Panier + livraison + paiement sont maintenant sur une seule page : /checkout
export default function CartPage() { redirect('/checkout') }
