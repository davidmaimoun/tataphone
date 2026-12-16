'use client'
import { useState, useEffect } from 'react'
import { Save, Loader2, Store, Megaphone } from 'lucide-react'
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

      <p className="text-[13px] text-slate-500 -mt-2">Online orders, VAT and delivery prices are now in <a href="/admin/checkout" className="text-primary-600 font-semibold underline">Checkout</a>.</p>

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