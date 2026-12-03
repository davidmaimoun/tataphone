'use client'
import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { Wallet, ShoppingBag, Users, Percent, RefreshCw, ArrowRight, Plus, GalleryHorizontalEnd, LineChart, SearchX, AlertTriangle, Trophy, Package } from 'lucide-react'
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts'
import orderService from '@/services/orderService'
import useAuthStore from '@/stores/authStore'
import { normalizeStatus, statusLabel, statusStyle } from '@/utils/adminOrderStatus'
import { C, useOverview, bucket, RangePicker, LiveDot, KpiCard, Panel, Empty, ChartTooltip, buildInsights, Insights, fmtInt, fmtMoney, fmtPct } from '@/components/admin/analytics/kit'

const STATUS_ORDER = ['pending', 'approved', 'shipped', 'completed', 'cancelled']
const STATUS_COLORS = { pending: '#F59E0B', approved: C.primary, shipped: C.violet, completed: C.green, cancelled: '#EF4444' }

function timeAgo(d) {
  if (!d) return ''
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function AdminDashboard() {
  const user = useAuthStore(s => s.user)
  const [days, setDays] = useState(30)
  const { data: d, loading, reload } = useOverview(days)
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)

  const loadOrders = () => {
    setOrdersLoading(true)
    orderService.getAll()
      .then(r => setOrders(r.orders || (Array.isArray(r) ? r : [])))
      .catch(() => {})
      .finally(() => setOrdersLoading(false))
  }
  useEffect(() => { loadOrders() }, [])

  const k = d?.kpis || {}, p = d?.prev || {}
  const series = useMemo(() => bucket(d?.daily, days), [d, days])
  const spark = key => (d?.daily || []).map(x => x[key] || 0)
  const insights = useMemo(() => buildInsights(d).slice(0, 4), [d])

  const byStatus = useMemo(() => {
    const acc = Object.fromEntries(STATUS_ORDER.map(s => [s, 0]))
    orders.forEach(o => { acc[normalizeStatus(o.status)] += 1 })
    return acc
  }, [orders])
  const openOrders = byStatus.pending + byStatus.approved + byStatus.shipped
  const recent = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6)
  const statusData = STATUS_ORDER.map(s => ({ name: statusLabel(s), key: s, n: byStatus[s] })).filter(x => x.n)

  return (
    <div className="p-5 lg:p-8 max-w-[1500px]">
      {/* En-tête */}
      <div className="relative overflow-hidden rounded-3xl mb-6 p-6 lg:p-7 text-white"
        style={{ background: 'linear-gradient(120deg, #2A1C16 0%, #4A2A1E 55%, #9D4B2E 100%)' }}>
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full opacity-30" style={{ background: 'radial-gradient(circle, #CC785C, transparent 70%)' }} />
        <div className="absolute right-40 -bottom-24 w-56 h-56 rounded-full opacity-20" style={{ background: 'radial-gradient(circle, #F59E0B, transparent 70%)' }} />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-white/60 text-[13px] font-semibold mb-1">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            <h1 className="text-[26px] lg:text-[30px] font-black leading-tight">{greeting()}{user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋</h1>
            <p className="text-white/70 text-[14px] mt-1">
              {ordersLoading ? 'Loading…' : openOrders ? <>You have <b className="text-white">{openOrders} open order{openOrders > 1 ? 's' : ''}</b> to handle.</> : 'All orders are handled. 🎉'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {d && <LiveDot n={d.live || 0} />}
            <Link href="/admin/products" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-[13px] font-bold transition-colors"><Plus className="w-4 h-4" />Product</Link>
            <Link href="/admin/banner" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-[13px] font-bold transition-colors"><GalleryHorizontalEnd className="w-4 h-4" />Banners</Link>
            <Link href="/admin/analytics" className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-slate-900 hover:bg-white/90 text-[13px] font-bold transition-colors"><LineChart className="w-4 h-4" />Full analytics</Link>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 mb-4">
        <RangePicker value={days} onChange={setDays} />
        <button onClick={() => { reload(); loadOrders() }} title="Refresh" className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-900">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-5">
        <KpiCard loading={loading} icon={Wallet} label="Revenue" value={fmtMoney(k.revenue)} cur={k.revenue} prev={p.revenue} spark={spark('revenue')} color={C.amber} hint={`Avg. order ${fmtMoney(k.aov)}`} />
        <KpiCard loading={loading} icon={ShoppingBag} label="Orders" value={fmtInt(k.orders)} cur={k.orders} prev={p.orders} spark={spark('orders')} color={C.green} />
        <KpiCard loading={loading} icon={Users} label="Visitors" value={fmtInt(k.visitors)} cur={k.visitors} prev={p.visitors} spark={spark('visitors')} color={C.primary} hint={`${fmtInt(k.sessions)} visits`} />
        <KpiCard loading={loading} icon={Percent} label="Conversion" value={fmtPct(k.conversion)} cur={k.conversion} prev={p.conversion} color={C.violet} hint="Orders ÷ visits" />
      </div>

      {/* CA + commandes / statuts */}
      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-5 mb-5">
        <Panel title="Revenue & orders" subtitle={days > 120 ? 'By month' : days > 45 ? 'By week' : 'By day'}
          right={<div className="flex items-center gap-3 text-[12px] font-semibold text-slate-500"><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: C.primary }} />Revenue</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 rounded" style={{ background: C.green }} />Orders</span></div>}>
          {loading ? <div className="h-[260px] rounded-xl bg-slate-50 animate-pulse" /> : !series.some(s => s.revenue || s.orders) ? <Empty text="No orders in this period" /> : (
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={series} margin={{ left: -6, right: -6, top: 6 }}>
                <defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.primary} stopOpacity={0.95} /><stop offset="100%" stopColor={C.primary} stopOpacity={0.55} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} minTickGap={14} />
                <YAxis yAxisId="r" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} tickFormatter={v => `₪${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                <YAxis yAxisId="o" orientation="right" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip money={['revenue']} />} cursor={{ fill: '#F8FAFC' }} />
                <Bar yAxisId="r" dataKey="revenue" name="Revenue" fill="url(#gr)" radius={[6, 6, 0, 0]} maxBarSize={34} />
                <Line yAxisId="o" type="monotone" dataKey="orders" name="Orders" stroke={C.green} strokeWidth={2.5} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </Panel>

        <Panel title="Orders by status" subtitle="All time"
          right={<Link href="/admin/orders" className="text-[12.5px] font-bold text-primary-600 hover:underline">Orders →</Link>}>
          {ordersLoading ? <div className="h-[260px] rounded-xl bg-slate-50 animate-pulse" /> : !statusData.length ? <Empty text="No orders yet" /> : (
            <>
              <div className="relative h-[150px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="n" nameKey="name" innerRadius={50} outerRadius={70} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
                      {statusData.map(s => <Cell key={s.key} fill={STATUS_COLORS[s.key]} />)}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[22px] font-black text-slate-900">{fmtInt(orders.length)}</span>
                  <span className="text-[11px] text-slate-400 font-semibold">orders</span>
                </div>
              </div>
              <ul className="grid grid-cols-2 gap-2 mt-3">
                {STATUS_ORDER.map(s => (
                  <li key={s} className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-50">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLORS[s] }} />
                    <span className="flex-1 text-[12.5px] text-slate-600">{statusLabel(s)}</span>
                    <span className="text-[13px] font-black text-slate-900">{byStatus[s]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      {/* Dernières commandes / meilleures ventes */}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <Panel title="Recent orders" right={<Link href="/admin/orders" className="text-[12.5px] font-bold text-primary-600 hover:underline flex items-center gap-1">View all<ArrowRight className="w-3.5 h-3.5" /></Link>}>
          {ordersLoading ? <div className="h-64 rounded-xl bg-slate-50 animate-pulse" /> : !recent.length ? <Empty text="No orders yet" /> : (
            <ul className="divide-y divide-slate-100">
              {recent.map(o => {
                const st = statusStyle(o.status)
                const name = [o.customer?.firstName, o.customer?.lastName].filter(Boolean).join(' ') || o.customer?.email || 'Guest'
                return (
                  <li key={o._id} className="flex items-center gap-3 py-2.5">
                    <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-[13px] font-black text-slate-600 flex-shrink-0" dir="auto">{name.charAt(0)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-bold text-slate-800 truncate text-left" dir="auto">{name}</p>
                      <p className="text-[12px] text-slate-400">#{o.orderNumber || String(o._id).slice(-6)} · {timeAgo(o.createdAt)} · {(o.items || []).reduce((s, i) => s + (i.qty || 1), 0)} item(s)</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[11.5px] font-bold" style={{ background: st.bg, color: st.color }}>{statusLabel(o.status)}</span>
                    <span className="w-20 text-right text-[14px] font-black text-slate-900 tabular-nums">{fmtMoney(o.total)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel title={<span className="flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" />Best sellers</span>} subtitle="In the selected period">
          {loading ? <div className="h-64 rounded-xl bg-slate-50 animate-pulse" /> : !d?.products?.bestSellers?.length ? <Empty text="No sales in this period" /> : (
            <ul className="space-y-2">
              {d.products.bestSellers.slice(0, 6).map((r, i) => (
                <li key={r.id} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black flex-shrink-0 ${i === 0 ? 'bg-amber-400 text-white' : i === 1 ? 'bg-slate-300 text-white' : i === 2 ? 'bg-orange-300 text-white' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</span>
                  {r.image ? <img src={r.image} alt="" className="w-10 h-10 rounded-lg object-contain bg-slate-50 border border-slate-100 flex-shrink-0" /> : <span className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0"><Package className="w-4 h-4 text-slate-300" /></span>}
                  <span className="flex-1 min-w-0 text-[13px] font-semibold text-slate-700 line-clamp-2" dir="auto">{r.name}</span>
                  <span className="text-right flex-shrink-0">
                    <span className="block text-[13.5px] font-black text-slate-900 tabular-nums">{fmtInt(r.sold)} sold</span>
                    <span className="block text-[11.5px] text-slate-400 tabular-nums">{fmtMoney(r.revenue)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* À surveiller */}
      <div className="grid lg:grid-cols-3 gap-5">
        <Panel className="lg:col-span-1" title="Insights" right={<Link href="/admin/analytics" className="text-[12.5px] font-bold text-primary-600 hover:underline">More →</Link>}>
          {loading ? <div className="h-40 rounded-xl bg-slate-50 animate-pulse" /> : <Insights items={insights} />}
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><SearchX className="w-4 h-4 text-rose-500" />Searched, not found</span>} subtitle="Products customers are asking for">
          {loading ? <div className="h-40 rounded-xl bg-slate-50 animate-pulse" /> : !d?.search?.zero?.length ? <Empty text="Nothing missing 👍" /> : (
            <ul className="flex flex-wrap gap-2">
              {d.search.zero.slice(0, 12).map(z => (
                <li key={z.q} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-100 text-[12.5px] font-semibold text-rose-700" dir="auto">
                  {z.q}<span className="text-[11px] font-black text-rose-400">×{z.n}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-500" />Low stock</span>} subtitle="2 units or fewer">
          {loading ? <div className="h-40 rounded-xl bg-slate-50 animate-pulse" /> : !d?.products?.lowStock?.length ? <Empty text="Stock looks good 👍" /> : (
            <ul className="space-y-2">
              {d.products.lowStock.slice(0, 6).map(r => (
                <li key={r.id} className="flex items-center gap-3 text-[13px]">
                  <span className="flex-1 min-w-0 truncate font-semibold text-slate-700" dir="auto">{r.name}</span>
                  <span className={`px-2 py-0.5 rounded-md font-bold text-[11.5px] flex-shrink-0 ${r.stock > 0 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'}`}>{r.stock > 0 ? `${r.stock} left` : 'Out of stock'}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
