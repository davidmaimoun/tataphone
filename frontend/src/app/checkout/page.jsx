'use client'
// Page de commande unique : panier → mode de réception → coordonnées → adresse → paiement.
// Chaque étape apparaît (« time-lapse ») dès que la précédente est remplie ; le récapitulatif reste à gauche.
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Mail, Phone, MessageSquare, FlaskConical, Check, ShieldCheck, Store, Truck, Plus, Minus, Trash2,
  MapPin, Building2, KeyRound, Layers, DoorOpen, Lock, ShoppingBag, BadgeCheck, PiggyBank } from 'lucide-react'
import useCartStore from '@/stores/cartStore'
import useAuthStore from '@/stores/authStore'
import ProductImage from '@/components/product/ProductImage'
import PaymentSection from '@/components/checkout/PaymentSection'
import AddressAutocomplete from '@/components/checkout/AddressAutocomplete'
import Field from '@/components/common/Field'
import settingsService, { deliveryPrice } from '@/services/settingsService'
import toast from 'react-hot-toast'
import { track } from '@/lib/analytics'
import { useOrdersOpen, OrdersClosedNotice, AdminTestBadge } from '@/components/cart/OrdersGate'

const TEST_DATA = { firstName: 'David', lastName: 'Maimoun', email: 'davidmaimoun@hotmail.com', phone: '0501234567',
  city: 'בני ברק', street: 'רבי עקיבא', houseNumber: '12', entrance: 'ב', floor: '3', apartment: '8', doorCode: '', notes: 'Test' }

const validatePhone = (phone) => { const d = String(phone || '').replace(/\D/g, ''); return d.length >= 9 && d.length <= 10 }
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim())
// ₪ un peu détaché du montant (espace fine insécable)
// (isolé en LTR pour que ₪ reste à gauche du chiffre, comme partout sur le site)
const money = (n) => `\u2066₪\u202F${Number(n || 0).toLocaleString()}\u2069`

// Bloc d'étape (numéro, titre, coche verte quand terminé) — apparaît en glissant
// current : l'étape à remplir maintenant → bordure terracotta ; link : petite barre qui descend vers l'étape suivante
function Step({ n, title, sub, done, current, link, children, id }) {
  return (
    <motion.section id={id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }} className={`co-step ${current ? 'is-current' : ''} ${done ? 'is-done' : ''}`}>
      {link && <span className={`co-link ${done ? 'is-filled' : ''}`} aria-hidden><i /></span>}
      <header className="co-step-head">
        <span className={`co-num ${done ? 'is-done' : ''}`}>{done ? <Check className="w-4 h-4" strokeWidth={2.6} /> : n}</span>
        <div>
          <h2 className="co-step-title">{title}</h2>
          {sub && <p className="co-step-sub">{sub}</p>}
        </div>
      </header>
      {children}
    </motion.section>
  )
}

function DeliveryCard({ active, onClick, Icon, title, desc, price, free }) {
  return (
    <button type="button" onClick={onClick} className={`co-dcard ${active ? 'is-active' : ''}`} aria-pressed={active}>
      <span className="co-dcard-check">{active && <Check className="w-3.5 h-3.5" strokeWidth={3} />}</span>
      <span className="co-dcard-ic"><Icon className="w-7 h-7" strokeWidth={1.5} /></span>
      <span className="co-dcard-title">{title}</span>
      <span className="co-dcard-desc">{desc}</span>
      <span className={`co-dcard-price ${free ? 'is-free' : ''}`}>{free ? 'חינם' : `+${money(price)}`}</span>
    </button>
  )
}

export default function CheckoutPage() {
  const items = useCartStore(s => s.items)
  const clearCart = useCartStore(s => s.clearCart)
  const removeItem = useCartStore(s => s.removeItem)
  const updateQty = useCartStore(s => s.updateQty)
  const lineKey = useCartStore(s => s.lineKey)
  const user = useAuthStore(s => s.user)
  const orders = useOrdersOpen()
  const isAdmin = user?.role === 'admin'
  const router = useRouter()
  const [settings, setSettings] = useState(null)
  const [agreed, setAgreed] = useState(false)
  const [delivery, setDelivery] = useState(null)       // 'pickup' | 'home'
  const [form, setForm] = useState({
    firstName: user?.name?.split(' ')[0] || '', lastName: user?.name?.split(' ').slice(1).join(' ') || '',
    email: user?.email || '', phone: '', city: '', street: '', houseNumber: '', entrance: '', floor: '', apartment: '', doorCode: '', notes: '',
  })
  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  useEffect(() => { settingsService.get().then(setSettings).catch(() => {}) }, [])
  useEffect(() => { if (items.length) track('begin_checkout', { value: items.reduce((s, i) => s + i.price * i.qty, 0) }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Étapes ──
  const detailsOk = !!(form.firstName.trim() && form.lastName.trim() && validatePhone(form.phone) && validEmail(form.email))
  const addressOk = !!(form.city.trim() && form.street.trim() && form.houseNumber.trim())
  const ready = !!delivery && detailsOk && (delivery === 'pickup' || addressOk)
  const showAddress = delivery === 'home' && detailsOk
  const cur = !delivery ? 2 : !detailsOk ? 3 : (delivery === 'home' && !addressOk) ? 4 : 0   // étape en cours

  // Fait défiler doucement vers l'étape qui vient d'apparaître
  const seen = useRef({})
  const reveal = (id, cond) => { if (cond && !seen.current[id]) { seen.current[id] = true; setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350) } }
  useEffect(() => reveal('step-details', !!delivery), [delivery]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => reveal('step-address', showAddress), [showAddress]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Montants (prix produits TTC) ──
  const productsTotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const saved = items.reduce((s, i) => s + (i.originalPrice > i.price ? (i.originalPrice - i.price) * i.qty : 0), 0)
  const count = items.reduce((s, i) => s + i.qty, 0)
  const pickupPrice = deliveryPrice('pickup', productsTotal, settings)
  const homePrice = deliveryPrice('home', productsTotal, settings)
  const shipping = delivery ? deliveryPrice(delivery, productsTotal, settings) : 0
  const totalTTC = productsTotal + shipping
  const vatRate = settings ? Number(settings.vatRate) / 100 : 0.18
  const subtotal = Math.round(productsTotal / (1 + vatRate))
  const vatAmount = productsTotal - subtotal

  // Adresse lisible pour le livreur / la facture
  const composedAddress = delivery === 'pickup'
    ? `איסוף עצמי${settings?.pickupAddress ? ` — ${settings.pickupAddress}` : ''}`
    : [
        [form.street, form.houseNumber].filter(Boolean).join(' '),
        form.entrance && `כניסה ${form.entrance}`, form.floor && `קומה ${form.floor}`,
        form.apartment && `דירה ${form.apartment}`, form.doorCode && `קוד ${form.doorCode}`,
      ].filter(Boolean).join(', ')
  const formForPayment = { ...form, address: composedAddress, city: delivery === 'pickup' ? (form.city || 'איסוף עצמי') : form.city }
  const deliveryInfo = delivery ? { method: delivery, price: shipping } : null

  const fillTestData = () => { setForm(TEST_DATA); setDelivery(d => d || 'home'); setAgreed(true); toast.success('הטופס מולא') }
  const handlePaymentSuccess = async () => { clearCart(); router.push('/order-success') }

  if (items.length === 0) return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-center px-4">
      <div className="cpn-empty-ic"><ShoppingBag className="w-9 h-9" strokeWidth={1.3} /></div>
      <p className="text-[24px] font-medium text-slate-800 mt-3">העגלה ריקה</p>
      <p className="text-[16px] text-slate-500">עדיין לא הוספתם מוצרים לעגלה</p>
      <Link href="/products" className="cpn-cta mt-4 w-full max-w-[280px]">להתחיל לקנות</Link>
    </div>
  )

  return (
    <div className="co-page max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10" dir="rtl">
      {/* En-tête */}
      <div className="flex items-end justify-between gap-4 mb-8 flex-wrap">
        <div>
          <p className="co-eyebrow">טאטעפון · קופה מאובטחת</p>
          <h1 className="co-title">השלמת הזמנה</h1>
          <p className="co-sub">כמה צעדים קצרים — והמכשיר בדרך אליכם</p>
        </div>
        {isAdmin && <button onClick={fillTestData} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-bold bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100"><FlaskConical className="w-3.5 h-3.5" />מלא טופס בדיקה</button>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 lg:gap-8 items-start">
        <div className="co-steps flex flex-col min-w-0">
          {/* 1. Panier */}
          <Step n={1} title="העגלה שלך" sub={count === 1 ? 'מוצר אחד' : `${count} מוצרים`} done link>
            <div className="flex flex-col gap-3">
              {items.map(item => (
                <article key={lineKey(item)} className="co-item relative">
                  <div className="cpn-img"><ProductImage src={item.images?.[0]} alt={item.name} className="w-full h-full object-contain p-1.5" brandSize={11} /></div>
                  <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="min-w-0 flex-1">
                      {item.brand && <p className="cpn-brand">{item.brand}</p>}
                      <p className="cpn-name">{item.name}</p>
                      {item.nameEn && <p className="cpn-en" dir="ltr">{item.nameEn}</p>}
                      {item.variantLabel && <span className="cpn-var">{item.variantLabel}</span>}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 flex-wrap">
                      <div className="cpn-qty">
                        <button onClick={() => updateQty(lineKey(item), item.qty + 1)} aria-label="הוסף"><Plus className="w-4 h-4" strokeWidth={1.8} /></button>
                        <span>{item.qty}</span>
                        <button onClick={() => updateQty(lineKey(item), item.qty - 1)} aria-label="הפחת"><Minus className="w-4 h-4" strokeWidth={1.8} /></button>
                      </div>
                      <div className="text-left sm:min-w-[84px] ms-auto sm:ms-0">
                        {item.originalPrice > item.price && <p className="cpn-was">{money(item.originalPrice * item.qty)}</p>}
                        <p className="cpn-price">{money(item.price * item.qty)}</p>
                      </div>
                      <button onClick={() => removeItem(lineKey(item))} className="cpn-del co-del" aria-label="הסר"><Trash2 className="w-[18px] h-[18px]" strokeWidth={1.6} /></button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Step>

          {/* 2. Mode de réception */}
          <Step n={2} title="איך תרצו לקבל את ההזמנה?" done={!!delivery} current={cur === 2} link={!!delivery}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DeliveryCard active={delivery === 'pickup'} onClick={() => setDelivery('pickup')} Icon={Store} title="איסוף עצמי"
                desc={settings?.pickupAddress ? `מ${settings.pickupAddress}` : 'נתאם איתכם טלפונית את מועד ומקום האיסוף'} price={pickupPrice} free={pickupPrice === 0} />
              <DeliveryCard active={delivery === 'home'} onClick={() => setDelivery('home')} Icon={Truck} title="משלוח עד הבית"
                desc="שליח עד דלת הבית, לכל הארץ" price={homePrice} free={homePrice === 0} />
            </div>
          </Step>

          <AnimatePresence>
            {/* 3. Coordonnées — dès qu'un mode est choisi */}
            {delivery && (
              <Step key="details" id="step-details" n={3} title="פרטים אישיים" sub="כדי שנוכל לעדכן אתכם על ההזמנה" done={detailsOk} current={cur === 3} link={showAddress}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="שם פרטי" icon={User} type="text" value={form.firstName} onChange={set('firstName')} required placeholder="ישראל" />
                  <Field label="שם משפחה" type="text" value={form.lastName} onChange={set('lastName')} required placeholder="ישראלי" />
                  <div>
                    <Field label="טלפון נייד" icon={Phone} type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} required placeholder="050-0000000" />
                    {form.phone && !validatePhone(form.phone) && <p className="co-hint">9-10 ספרות, כולל קידומת</p>}
                  </div>
                  <div>
                    <Field label="אימייל (לחשבונית)" icon={Mail} type="email" value={form.email} onChange={set('email')} required placeholder="your@email.com" />
                    {form.email && !validEmail(form.email) && <p className="co-hint">כתובת אימייל לא תקינה</p>}
                  </div>
                </div>
                {delivery === 'pickup' && <Notes value={form.notes} onChange={set('notes')} />}
              </Step>
            )}

            {/* 4. Adresse — livraison à domicile, une fois les coordonnées remplies */}
            {showAddress && (
              <Step key="address" id="step-address" n={4} title="כתובת למשלוח" sub="לאן לשלוח את ההזמנה?" done={addressOk} current={cur === 4}>
                <div className="grid grid-cols-6 gap-4">
                  <div className="col-span-6 sm:col-span-2"><Field label="עיר" icon={MapPin} type="text" value={form.city} onChange={set('city')} required placeholder="בני ברק" /></div>
                  <div className="col-span-4 sm:col-span-3">
                    <AddressAutocomplete label="רחוב" value={form.street} onChange={(val) => setForm(p => ({ ...p, street: val }))}
                      onSelect={(s) => setForm(p => ({ ...p, street: s.street || p.street, city: s.city || p.city, houseNumber: s.houseNumber || p.houseNumber }))} required placeholder="רבי עקיבא" />
                  </div>
                  <div className="col-span-2 sm:col-span-1"><Field label="מס׳ בית" type="text" inputMode="numeric" value={form.houseNumber} onChange={set('houseNumber')} required placeholder="12" /></div>
                  <div className="col-span-3 sm:col-span-2"><Field label="כניסה / בניין" icon={Building2} type="text" value={form.entrance} onChange={set('entrance')} placeholder="ב׳" /></div>
                  <div className="col-span-3 sm:col-span-1"><Field label="קומה" icon={Layers} type="text" inputMode="numeric" value={form.floor} onChange={set('floor')} placeholder="3" /></div>
                  <div className="col-span-3 sm:col-span-1"><Field label="דירה" icon={DoorOpen} type="text" inputMode="numeric" value={form.apartment} onChange={set('apartment')} placeholder="8" /></div>
                  <div className="col-span-3 sm:col-span-2"><Field label="קוד כניסה (אופציונלי)" icon={KeyRound} type="text" value={form.doorCode} onChange={set('doorCode')} placeholder="1234#" /></div>
                </div>
                <Notes value={form.notes} onChange={set('notes')} placeholder="הערות לשליח — למשל: להשאיר אצל השכן" />
              </Step>
            )}
          </AnimatePresence>
        </div>

        {/* Récapitulatif + paiement */}
        <aside className="co-summary lg:sticky lg:top-[120px]">
          <div className="co-sum-head">
            <h2 className="co-sum-title">סיכום הזמנה</h2>
            <span className="co-sum-count">{count === 1 ? 'מוצר אחד' : `${count} מוצרים`}</span>
          </div>
          <div className="co-sum-lines">
            <div><span>מוצרים ({count})</span><span>{money(productsTotal)}</span></div>
            <div><span>{delivery === 'pickup' ? 'איסוף עצמי' : delivery === 'home' ? 'משלוח עד הבית' : 'משלוח'}</span>
              <span>{!delivery ? <em>בחרו אפשרות</em> : shipping === 0 ? <b className="text-emerald-600 font-medium">חינם</b> : money(shipping)}</span></div>
            {vatRate > 0 && <div className="is-muted"><span>מתוכם מע״מ</span><span>{money(vatAmount)}</span></div>}
          </div>
          <div className="co-sum-total"><span>סה״כ לתשלום</span><b>{money(totalTTC)}</b></div>
          {saved > 0 && (
            <div className="co-saved">
              <span className="co-saved-ic"><PiggyBank className="w-5 h-5" strokeWidth={1.7} /></span>
              <span className="flex-1">חסכתם במבצעים</span>
              <b>{money(saved)}</b>
            </div>
          )}

          <label className="co-terms">
            <span onClick={(e) => { e.preventDefault(); setAgreed(v => !v) }} className={`co-check ${agreed ? 'is-on' : ''}`}>{agreed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}</span>
            <span>קראתי ואני מסכים/ה ל<a href="/terms" className="underline mx-0.5">תנאי השימוש</a>ול<a href="/privacy" className="underline mx-0.5">מדיניות הפרטיות</a></span>
          </label>

          {!orders.open ? <OrdersClosedNotice /> : ready ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              {isAdmin && !orders.enabled && <div className="mb-3"><AdminTestBadge /></div>}
              <PaymentSection form={formForPayment} totalTTC={totalTTC} vatAmount={vatAmount} subtotal={subtotal} shipping={shipping}
                delivery={deliveryInfo} items={items} agreed={agreed} validatePhone={validatePhone} onSuccess={handlePaymentSuccess} />
            </motion.div>
          ) : (
            <div className="co-locked">
              <Lock className="w-5 h-5" strokeWidth={1.6} />
              <div>
                <p className="font-medium text-slate-700">אמצעי התשלום יופיעו כאן</p>
                <p>{!delivery ? 'בחרו איך לקבל את ההזמנה' : !detailsOk ? 'השלימו את הפרטים האישיים' : 'השלימו את כתובת המשלוח'}</p>
              </div>
            </div>
          )}

          <ul className="co-trust">
            <li><ShieldCheck className="w-4 h-4" strokeWidth={1.7} />תשלום מאובטח · SSL מוצפן</li>
            <li><BadgeCheck className="w-4 h-4" strokeWidth={1.7} />אחריות יבואן רשמי</li>
          </ul>
        </aside>
      </div>
    </div>
  )
}

function Notes({ value, onChange, placeholder = 'הערות להזמנה (אופציונלי)' }) {
  return (
    <div className="mt-4 relative">
      <MessageSquare className="absolute top-3.5 right-3.5 w-4 h-4 text-slate-400 pointer-events-none" />
      <textarea value={value} onChange={onChange} rows={2} dir="rtl" placeholder={placeholder} className="input pr-10 resize-none w-full" style={{ minHeight: 64 }} />
    </div>
  )
}
