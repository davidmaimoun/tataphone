'use client'
import Link from 'next/link'
import ProductImage from '@/components/product/ProductImage'
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowLeft, ShieldCheck, BadgeCheck, Truck, Lock } from 'lucide-react'
import { OrdersClosedNotice, AdminTestBadge } from '@/components/cart/OrdersGate'

// Contenu du tiroir panier. 4 ambiances (variant) : cream | aurora | editorial | noir
// Typo plus grande et plus légère, fond travaillé, éléments aérés.
export default function CartPanel({ variant = 'cream', items, total, count, saved = 0, onQty, onRemove, keyOf, close, orders }) {
  const n = count === 1 ? 'מוצר אחד בעגלה' : `${count} מוצרים בעגלה`
  return (
    <div className={`cpn cpn-${variant}`} dir="rtl">
      <div className="cpn-bg" aria-hidden />

      {/* En-tête */}
      <header className="cpn-head">
        <div className="min-w-0">
          <p className="cpn-eyebrow">טאטעפון · העגלה</p>
          <h2 className="cpn-title">העגלה שלך</h2>
          <p className="cpn-sub">{items.length ? n : 'עדיין לא נבחרו מוצרים'}</p>
        </div>
        <button onClick={close} className="cpn-close" aria-label="סגור"><X className="w-5 h-5" strokeWidth={1.6} /></button>
      </header>

      {items.length === 0 ? (
        <div className="cpn-empty">
          <div className="cpn-empty-ic"><ShoppingBag className="w-9 h-9" strokeWidth={1.3} /></div>
          <p className="cpn-empty-t">העגלה מחכה למכשיר הבא שלך</p>
          <p className="cpn-empty-s">טלפונים כשרים, נגנים וטאבלטים — באחריות יבואן רשמי</p>
          <button onClick={close} className="cpn-cta mt-4">להתחיל לקנות</button>
        </div>
      ) : (
        <>
          <div className="cpn-list">
            {items.map(item => (
              <article key={keyOf(item)} className="cpn-item">
                <div className="cpn-img">
                  <ProductImage src={item.images?.[0]} alt={item.name} className="w-full h-full object-contain p-1.5" brandSize={11} />
                </div>
                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      {item.brand && <p className="cpn-brand">{item.brand}</p>}
                      <p className="cpn-name">{item.name}</p>
                      {item.nameEn && <p className="cpn-en" dir="ltr">{item.nameEn}</p>}
                      {item.variantLabel && <span className="cpn-var">{item.variantLabel}</span>}
                    </div>
                    <button onClick={() => onRemove(keyOf(item))} className="cpn-del" aria-label="הסר"><Trash2 className="w-4 h-4" strokeWidth={1.6} /></button>
                  </div>
                  <div className="flex items-end justify-between gap-2 mt-auto pt-2">
                    <div className="cpn-qty">
                      <button onClick={() => onQty(keyOf(item), item.qty + 1)} aria-label="הוסף"><Plus className="w-4 h-4" strokeWidth={1.8} /></button>
                      <span>{item.qty}</span>
                      <button onClick={() => onQty(keyOf(item), item.qty - 1)} aria-label="הפחת"><Minus className="w-4 h-4" strokeWidth={1.8} /></button>
                    </div>
                    <div className="text-left">
                      {item.originalPrice > item.price && <p className="cpn-was"><bdi dir="ltr">₪ {(item.originalPrice * item.qty).toLocaleString()}</bdi></p>}
                      <p className="cpn-price"><bdi dir="ltr">₪ {(item.price * item.qty).toLocaleString()}</bdi></p>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            <ul className="cpn-perks">
              <li><ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.6} />מכשירים כשרים בהכשר מהדרין</li>
              <li><BadgeCheck className="w-[18px] h-[18px]" strokeWidth={1.6} />אחריות יבואן רשמי</li>
              <li><Truck className="w-[18px] h-[18px]" strokeWidth={1.6} />משלוח וקופונים יחושבו בקופה</li>
            </ul>
          </div>

          <footer className="cpn-foot" style={{ paddingBottom: 'max(1.1rem, env(safe-area-inset-bottom))' }}>
            {saved > 0 && <p className="cpn-saved">חסכת <bdi dir="ltr">₪ {saved.toLocaleString()}</bdi> במבצעים 🎉</p>}
            <div className="cpn-total"><span>סכום ביניים</span><b><bdi dir="ltr">₪ {total.toLocaleString()}</bdi></b></div>
            {orders.open ? (
              <>
                <Link href="/checkout" onClick={close} className="cpn-cta"><Lock className="w-[18px] h-[18px]" strokeWidth={1.8} />לתשלום מאובטח<ArrowLeft className="cpn-cta-arrow w-[18px] h-[18px]" strokeWidth={1.8} /></Link>
                {orders.isAdmin && !orders.enabled && <AdminTestBadge />}
              </>
            ) : <OrdersClosedNotice compact />}
            <button onClick={close} className="cpn-cta-2">המשך בקניות</button>
          </footer>
        </>
      )}
    </div>
  )
}
