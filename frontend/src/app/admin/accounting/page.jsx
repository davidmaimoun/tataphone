'use client'
import { useState, useEffect } from 'react'
import { TrendingUp, Package, Wallet, Receipt, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import orderService from '@/services/orderService'
import { ORDER_STATUSES, statusLabel, statusStyle, normalizeStatus, fmtDate } from '@/utils/adminOrderStatus'
import toast from 'react-hot-toast'

// Mois au format « YYYY-MM »
const ymOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
const shiftMonth = (ym, delta) => { const [y, m] = ym.split('-').map(Number); return ymOf(new Date(y, m - 1 + delta, 1)) }
const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }

export default function AdminAccounting() {
  const thisMonth = ymOf(new Date())
  const [month, setMonth] = useState(thisMonth)
  const [includeTest, setIncludeTest] = useState(false)
  const [data, setData] = useState(null)       // rapport financier (completed only)
  const [orders, setOrders] = useState([])     // toutes les commandes (pour sections par statut)
  const [loading, setLoading] = useState(true)
  const [openStatus, setOpenStatus] = useState('completed')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      orderService.accounting(month, includeTest).then(setData).catch(() => toast.error('Failed to load the report')),
      orderService.getAll().then(d => setOrders(d.orders || (Array.isArray(d)?d:[]))).catch(()=>{}),
    ]).finally(() => setLoading(false))
  }, [month, includeTest])

  // Filtre les commandes du mois sélectionné
  const monthOrders = orders.filter(o => {
    if (!o.createdAt) return false
    if (!includeTest && o.isTest) return false
    if (!includeTest && (o.isTest || o.paymentMethod === 'test')) return false
    return String(o.createdAt).slice(0,7) === month
  })
  const ordersByStatus = ORDER_STATUSES.reduce((acc, s) => {
    acc[s] = monthOrders.filter(o => normalizeStatus(o.status) === s); return acc
  }, {})

  const KPIS = data ? [
    { label:'Revenue (completed)', value:`₪${data.revenue?.toLocaleString()}`, icon:TrendingUp, color:'#059669', sub:`${data.orderCount} completed orders` },
    { label:'Owed to supplier', value:`₪${data.supplierCost?.toLocaleString()}`, icon:Receipt, color:'#DC2626', sub:'Cost of goods' },
    { label:'Net profit', value:`₪${data.profit?.toLocaleString()}`, icon:Wallet, color:'#CC785C', sub:'Revenue − cost' },
    { label:'Products sold', value:data.products?.reduce((s,p)=>s+p.qty,0)||0, icon:Package, color:'#7C3AED', sub:`${data.products?.length||0} items` },
  ] : []

  return (
    <div className="p-6 lg:p-8">
      <div className="flex items-center justify-between mb-2 flex-wrap gap-3">
        <h1 className="text-2xl font-black text-slate-900">Accounting</h1>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-500 cursor-pointer">
            <input type="checkbox" checked={includeTest} onChange={e => setIncludeTest(e.target.checked)} className="accent-primary-600" />Include test orders
          </label>
          {/* Choix du mois : ← mois précédent · calendrier (n'importe quel mois) · mois suivant → */}
          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
            <button onClick={() => setMonth(m => shiftMonth(m, -1))} title="Previous month" className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900"><ChevronLeft className="w-4 h-4" /></button>
            <label className="relative flex items-center gap-2 px-2 cursor-pointer">
              <CalendarDays className="w-4 h-4 text-primary-600" />
              <span className="text-[13.5px] font-black text-slate-800 min-w-[120px] text-center">{monthLabel(month)}</span>
              <input type="month" value={month} max={thisMonth} onChange={e => e.target.value && setMonth(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Choose a month" />
            </label>
            <button onClick={() => setMonth(m => shiftMonth(m, 1))} disabled={month >= thisMonth} title="Next month" className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:hover:bg-transparent"><ChevronRight className="w-4 h-4" /></button>
            {month !== thisMonth && <button onClick={() => setMonth(thisMonth)} className="px-2.5 h-8 rounded-lg text-[12px] font-bold text-primary-600 hover:bg-primary-50">This month</button>}
          </div>
        </div>
      </div>
      <p className="text-[13px] text-amber-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-6 inline-block">💡 Profit is calculated only from orders with status "Completed"</p>

      {loading ? <p className="text-slate-400">Loading...</p> : !data ? <p className="text-slate-400">No data</p> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {KPIS.map(({ label, value, icon:Icon, color, sub }) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-100 p-5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{ background:`${color}15` }}><Icon className="w-5 h-5" style={{ color }} /></div>
                <p className="text-2xl font-black text-slate-900">{value}</p>
                <p className="text-[13px] text-slate-400">{label}</p>
                <p className="text-[11px] text-slate-300 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>

          {/* Détail par produit (completed) */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden mb-6">
            <div className="px-5 py-3 border-b border-slate-100"><h2 className="font-black text-slate-800">Profit by product (completed)</h2></div>
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead className="bg-slate-50 text-[12px] font-bold text-slate-500 uppercase">
                  <tr><th className="px-4 py-3">Product</th><th className="px-4 py-3">Sold</th><th className="px-4 py-3">Revenue</th><th className="px-4 py-3">Supplier cost</th><th className="px-4 py-3">Profit</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {data.products.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No completed sales this month</td></tr>
                   : data.products.map((p, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-800 text-[14px]">{p.name}</td>
                      <td className="px-4 py-3"><span className="font-bold text-primary-600">{p.qty}</span></td>
                      <td className="px-4 py-3 text-[14px]">₪{p.revenue?.toLocaleString()}</td>
                      <td className="px-4 py-3 text-[14px] text-red-500">₪{p.supplierCost?.toLocaleString()}</td>
                      <td className="px-4 py-3 font-bold text-[14px] text-green-600">₪{p.profit?.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sections déroulantes par statut (point 3) */}
          <h2 className="font-black text-slate-800 mb-3">Orders by status — {monthLabel(month)}</h2>
          <div className="space-y-2">
            {ORDER_STATUSES.map(s => {
              const list = ordersByStatus[s]
              const st = statusStyle(s)
              const sum = list.reduce((acc,o)=>acc+(o.total||0),0)
              return (
                <div key={s} className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
                  <button onClick={() => setOpenStatus(openStatus===s?null:s)} className="w-full flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="text-[12px] font-bold px-2.5 py-1 rounded-full" style={{ background:st.bg, color:st.color }}>{statusLabel(s)}</span>
                      <span className="text-[13px] text-slate-500">{list.length} orders · ₪{sum.toLocaleString()}</span>
                    </div>
                    {openStatus===s ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>
                  {openStatus===s && (
                    <div className="border-t border-slate-50 divide-y divide-slate-50">
                      {list.length === 0 ? <p className="px-5 py-4 text-[13px] text-slate-400">No orders with this status</p>
                       : list.map(o => (
                        <div key={o._id} className="px-5 py-3 flex items-center justify-between text-[13px]">
                          <div><span className="font-mono text-slate-400 text-[11px]">#{o._id?.slice(-6).toUpperCase()}</span><span className="font-semibold text-slate-700 ml-2">{o.customer?.firstName} {o.customer?.lastName}</span></div>
                          <div className="flex items-center gap-3"><span className="text-slate-400 text-[11px]">{fmtDate(o.createdAt)}</span><span className="font-bold text-primary-600">₪{o.total?.toLocaleString()}</span></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <p className="text-[12px] text-slate-400 mt-3">💡 "Sold" = quantity to deduct from stock. Only "Completed" counts toward profit.</p>
        </>
      )}
    </div>
  )
}
