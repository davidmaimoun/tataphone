'use client'
import { useEffect } from 'react'
import CartPanel from '@/components/ui/CartPanel'
import { motion, AnimatePresence } from 'framer-motion'
import useCartStore from '@/stores/cartStore'
import useCartUiStore from '@/stores/cartUiStore'
import { useOrdersOpen } from '@/components/cart/OrdersGate'

// Ambiance du tiroir : 'cream' | 'aurora' | 'editorial'
const CART_VARIANT = 'cream'

export default function CartDrawer() {
  const open = useCartUiStore(s => s.open)
  const close = useCartUiStore(s => s.closeCart)
  const items = useCartStore(s => s.items)
  const removeItem = useCartStore(s => s.removeItem)
  const updateQty = useCartStore(s => s.updateQty)
  const lineKey = useCartStore(s => s.lineKey)
  const orders = useOrdersOpen()

  const total = items.reduce((s, i) => s + i.price * i.qty, 0)
  const count = items.reduce((s, i) => s + i.qty, 0)
  const saved = items.reduce((s, i) => s + (i.originalPrice > i.price ? (i.originalPrice - i.price) * i.qty : 0), 0)

  // lock scroll when open
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={close} className="fixed inset-0 bg-[rgba(30,20,15,0.38)] backdrop-blur-[3px] z-[200]" />
          {/* RTL: panel slides in from the LEFT */}
          <motion.aside initial={{ x:'-100%' }} animate={{ x:0 }} exit={{ x:'-100%' }}
            transition={{ type:'tween', duration:0.38, ease:[0.2,0.8,0.2,1] }}
            className="fixed top-0 left-0 h-full w-full max-w-[460px] z-[201] shadow-[0_0_60px_rgba(43,29,22,0.25)] flex flex-col" dir="rtl">
            <CartPanel variant={CART_VARIANT} items={items} total={total} count={count} saved={saved}
              onQty={updateQty} onRemove={removeItem} keyOf={lineKey} close={close} orders={orders} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
