'use client'
// Admin › Checkout : tout ce qui concerne la page de commande (commandes en ligne, TVA, livraison)
import { useState, useEffect } from 'react'
import { Save, Loader2, Truck, Percent, ShoppingCart, Store, MapPin } from 'lucide-react'
import settingsService from '@/services/settingsService'
import toast from 'react-hot-toast'

export default function AdminCheckoutPage() {
  const [s, setS] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    settingsService.get().then(setS).catch(() => toast.error('Failed to load settings')).finally(() => setLoading(false))
  }, [])
  const set = (k, v) => setS(p => ({ ...p, [k]: v }))

  const save = async () => {
    setSaving(true)
    try { const u = await settingsService.update(s); setS(u); toast.success('✅ Checkout settings saved') }
    catch { toast.error('Failed to save') } finally { setSaving(false) }
  }

  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
  if (!s) return <div className="text-center py-20 text-slate-400">Could not load settings</div>

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Checkout</h1>
          <p className="text-[13px] text-slate-500">Online orders, VAT and delivery options shown on the order page.</p>
        </div>
        <button onClick={save} disabled={saving} className="btn btn-primary px-5 py-2.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save
        </button>
      </div>

      {/* Commandes en ligne */}
      <section className={`rounded-2xl border-2 p-6 ${s.ordersEnabled ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-bold text-slate-800"><ShoppingCart className="w-5 h-5 text-primary-600" />Online orders</div>
            <p className={`text-[13px] font-semibold mt-1 ${s.ordersEnabled ? 'text-emerald-700' : 'text-amber-700'}`}>
              {s.ordersEnabled ? '🟢 Open — customers can pay and order on the site' : '🔴 Closed — payment buttons are hidden (customers see “orders open soon” + a WhatsApp button)'}
            </p>
            <p className="text-[11.5px] text-slate-500 mt-1">When closed, you (admin) can still go through checkout to test. Click Save after changing.</p>
          </div>
          <button type="button" role="switch" aria-checked={!!s.ordersEnabled} onClick={() => set('ordersEnabled', !s.ordersEnabled)}
            className={`relative flex-shrink-0 w-14 h-8 rounded-full transition-colors ${s.ordersEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
            <span className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow transition-all ${s.ordersEnabled ? 'left-7' : 'left-1'}`} />
          </button>
        </div>
      </section>

      {/* Livraison */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Truck className="w-5 h-5 text-primary-600" />Delivery options</div>
        <p className="text-[12.5px] text-slate-500 -mt-2">The customer picks one of these two cards on the order page. The price is added to the total as-is.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-2 font-semibold text-slate-700 mb-2"><Store className="w-4 h-4 text-primary-600" />Self pickup — איסוף עצמי</p>
            <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">₪</span>
              <input type="number" min="0" value={s.pickupPrice ?? 10} onChange={e => set('pickupPrice', e.target.value)} className="input w-full" style={{ paddingLeft: 28 }} /></div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="flex items-center gap-2 font-semibold text-slate-700 mb-2"><Truck className="w-4 h-4 text-primary-600" />Home delivery — משלוח עד הבית</p>
            <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">₪</span>
              <input type="number" min="0" value={s.homeDeliveryPrice ?? 30} onChange={e => set('homeDeliveryPrice', e.target.value)} className="input w-full" style={{ paddingLeft: 28 }} /></div>
          </div>
        </div>
        <div>
          <label className="flex items-center gap-2 text-[13px] font-semibold text-slate-600 mb-1.5"><MapPin className="w-4 h-4" />Pickup address (shown to the customer, in Hebrew)</label>
          <input type="text" dir="rtl" value={s.pickupAddress || ''} onChange={e => set('pickupAddress', e.target.value)} className="input w-full" placeholder="לדוגמה: רחוב רבי עקיבא 100, בני ברק" />
          <p className="text-[11px] text-slate-400 mt-1">Empty → the card says “we will call you to arrange the pickup”.</p>
        </div>
      </section>

      {/* TVA */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Percent className="w-5 h-5 text-primary-600" />VAT</div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">VAT rate (%)</label>
          <input type="number" value={s.vatRate} onChange={e => set('vatRate', e.target.value)} className="input w-full" />
          <p className="text-[11px] text-slate-400 mt-1">Prices include VAT. This value is for display only (how much VAT is included).</p>
        </div>
      </section>

      <button onClick={save} disabled={saving} className="btn btn-primary w-full py-3 disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save
      </button>
    </div>
  )
}
