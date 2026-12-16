'use client'
import { useState, useEffect } from 'react'
import { Save, Loader2, Store, Truck, Percent, Megaphone, ShoppingCart } from 'lucide-react'
import settingsService from '@/services/settingsService'
import toast from 'react-hot-toast'

export default function AdminSettingsPage() {
  const [s, setS] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    settingsService.get()
      .then(data => setS(data))
      .catch(() => toast.error('Failed to load settings'))
      .finally(() => setLoading(false))
  }, [])

  const set = (k, v) => setS(p => ({ ...p, [k]: v }))
  const setBanner = (k, v) => setS(p => ({ ...p, promoBanner: { ...p.promoBanner, [k]: v } }))

  const save = async () => {
    setSaving(true)
    try {
      const updated = await settingsService.update(s)
      setS(updated)
      toast.success('✅ Settings saved')
    } catch {
      toast.error('Failed to save')
    } finally { setSaving(false) }
  }

  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
  if (!s) return <div className="text-center py-20 text-slate-400">Could not load settings</div>

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-slate-900">Store settings</h1>
        <button onClick={save} disabled={saving} className="btn btn-primary px-5 py-2.5 disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save
        </button>
      </div>

      {/* ── Commandes en ligne ── */}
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

      {/* ── TVA ── */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Percent className="w-5 h-5 text-primary-600" />VAT</div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">VAT rate (%)</label>
          <input type="number" value={s.vatRate} onChange={e => set('vatRate', e.target.value)} className="input w-full" />
          <p className="text-[11px] text-slate-400 mt-1">Prices include VAT. This value is for display only (how much VAT is included).</p>
        </div>
      </section>

      {/* ── Livraison ── */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Truck className="w-5 h-5 text-primary-600" />Shipping</div>

        {/* Deux modes de réception proposés au client sur la page de commande */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Self pickup — איסוף עצמי (₪)</label>
            <input type="number" min="0" value={s.pickupPrice ?? 10} onChange={e => set('pickupPrice', e.target.value)} className="input w-full" />
          </div>
          <div>
            <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Home delivery — משלוח עד הבית (₪)</label>
            <input type="number" min="0" value={s.homeDeliveryPrice ?? 30} onChange={e => set('homeDeliveryPrice', e.target.value)} className="input w-full" />
          </div>
        </div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Pickup address (shown to the customer, Hebrew)</label>
          <input type="text" dir="rtl" value={s.pickupAddress || ''} onChange={e => set('pickupAddress', e.target.value)} className="input w-full" placeholder="לדוגמה: רחוב הרב כהנמן 100, בני ברק" />
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={s.freeShippingEnabled} onChange={e => set('freeShippingEnabled', e.target.checked)} />
            <span className="text-[14px] font-semibold text-slate-700">Free shipping above a certain amount</span>
          </label>
          {s.freeShippingEnabled && (
            <div>
              <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Minimum amount for free shipping (₪)</label>
              <input type="number" value={s.freeShippingThreshold} onChange={e => set('freeShippingThreshold', e.target.value)} className="input w-full" />
              <p className="text-[11px] text-slate-400 mt-1">Orders at or above this amount ship for free.</p>
            </div>
          )}
        </div>
      </section>

      {/* ── Infos boutique ── */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Store className="w-5 h-5 text-primary-600" />Store details</div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Store name</label>
          <input type="text" value={s.shopName} onChange={e => set('shopName', e.target.value)} className="input w-full" />
        </div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Contact email</label>
          <input type="email" value={s.shopEmail} onChange={e => set('shopEmail', e.target.value)} className="input w-full" dir="ltr" />
        </div>
        <div>
          <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Phone</label>
          <input type="tel" value={s.shopPhone} onChange={e => set('shopPhone', e.target.value)} className="input w-full" dir="ltr" />
        </div>
      </section>

      {/* ── Bannière promo ── */}
      <section className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
        <div className="flex items-center gap-2 font-bold text-slate-800"><Megaphone className="w-5 h-5 text-primary-600" />Top announcement bar</div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={s.promoBanner?.enabled} onChange={e => setBanner('enabled', e.target.checked)} />
          <span className="text-[14px] font-semibold text-slate-700">Show the bar at the top of the site</span>
        </label>
        {s.promoBanner?.enabled && (
          <div>
            <label className="block text-[13px] font-semibold text-slate-600 mb-1.5">Bar text</label>
            <input type="text" value={s.promoBanner?.text || ''} onChange={e => setBanner('text', e.target.value)} className="input w-full" placeholder="משלוח חינם מעל ₪500! 🚚" />
          </div>
        )}
      </section>

      <button onClick={save} disabled={saving} className="btn btn-primary w-full py-3 disabled:opacity-50">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}Save settings
      </button>
    </div>
  )
}