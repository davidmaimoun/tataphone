'use client'
// Bouton panier flottant (au-dessus de WhatsApp) : apparaît en « pop » dès qu'il y a un article,
// rebondit à chaque ajout, puis un petit balancement discret toutes les 5 s.
// Affiche le total au survol et ouvre le tiroir panier.
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingCart } from 'lucide-react'
import useCartStore from '@/stores/cartStore'
import useCartUiStore from '@/stores/cartUiStore'

export default function FloatingCart() {
  const pathname = usePathname()
  const items = useCartStore(s => s.items)
  const open = useCartUiStore(s => s.open)
  const openCart = useCartUiStore(s => s.openCart)
  const count = items.reduce((s, i) => s + i.qty, 0)
  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  // Inutile sur la page de commande (le panier y est déjà) ; caché quand le tiroir est ouvert
  const visible = count > 0 && !open && !pathname?.startsWith('/checkout')

  return (
    <AnimatePresence>
      {visible && (
        <motion.button key="fcart" type="button" onClick={openCart} aria-label={`עגלת קניות — ${count} פריטים`}
          initial={{ scale: 0, opacity: 0, y: 30, rotate: -20 }} animate={{ scale: 1, opacity: 1, y: 0, rotate: 0 }}
          exit={{ scale: 0, opacity: 0, y: 20 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}
          className={`fcart ${pathname?.startsWith('/contact') ? 'fcart-up' : ''}`} dir="ltr">
          <motion.span key={count} className="fcart-ic" initial={{ rotate: -18, scale: .85 }} animate={{ rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 12 }}>
            <ShoppingCart className="w-6 h-6" strokeWidth={1.8} />
          </motion.span>
          <motion.span key={`c${count}`} className="fcart-count" initial={{ scale: 1.6 }} animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 600, damping: 14 }}>{count > 9 ? '9+' : count}</motion.span>
          <span className="fcart-total"><bdi dir="ltr">₪&#8239;{total.toLocaleString()}</bdi></span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
