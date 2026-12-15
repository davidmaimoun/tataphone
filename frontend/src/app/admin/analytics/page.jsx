'use client'
import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Users, MousePointerClick, Eye, Percent, ShoppingBag, Wallet, Receipt, UserPlus, RefreshCw, Search, SearchX, Smartphone, Globe, Clock, Package } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts'
import {
  C, useOverview, bucket, RangePicker, LiveDot, KpiCard, Panel, Empty, ChartTooltip, RankBars, Donut, Funnel,
  buildInsights, Insights, fmtInt, fmtMoney, fmtPct, pct,
} from '@/components/admin/analytics/kit'
import { productHref } from '@/lib/seo'

const METRICS = [
  { key: 'visitors', label: 'Visitors', color: C.primary },
  { key: 'sessions', label: 'Visits', color: C.blue },
  { key: 'pageviews', label: 'Page views', color: C.violet },
  { key: 'orders', label: 'Orders', color: C.green },
  { key: 'revenue', label: 'Revenue', color: C.amber, money: true },
]
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const PRODUCT_TABS = [
  { key: 'mostViewed', label: 'Most viewed' },
  { key: 'mostCarted', label: 'Most added to cart' },
  { key: 'bestSellers', label: 'Best sellers' },
  { key: 'viewedNotBought', label: 'Viewed, never bought' },
  { key: 'leastViewed', label: 'Least viewed' },
  { key: 'lowStock', label: 'Low stock' },
]

function Thumb({ src }) {
  return src
    ? <img src={src} alt="" className="w-10 h-10 rounded-lg object-contain bg-slate-50 border border-slate-100 flex-shrink-0" />
    : <span className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0"><Package className="w-4 h-4 text-slate-300" /></span>
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(30)
  const [metric, setMetric] = useState('visitors')
  const [ptab, setPtab] = useState('mostViewed')
  const { data: d, loading, error, reload } = useOverview(days)

  const k = d?.kpis || {}, p = d?.prev || {}
  const series = useMemo(() => bucket(d?.daily, days), [d, days])
  const spark = key => (d?.daily || []).map(x => x[key] || 0)
  const insights = useMemo(() => buildInsights(d), [d])
  const m = METRICS.find(x => x.key === metric)
  const products = d?.products?.[ptab] || []
  const hours = (d?.hours || Array(24).fill(0)).map((n, h) => ({ label: `${String(h).padStart(2, '0')}h`, n }))
  const peakHour = Math.max(...hours.map(h => h.n))
  const weekdays = (d?.weekdays || Array(7).fill(0)).map((n, i) => ({ label: DOW[i], n }))
  const peakDay = Math.max(...weekdays.map(w => w.n))
  const vt = d?.visitorsType || {}

  return (
    <div className="p-5 lg:p-8 max-w-[1500px]">
      {/* En-tête */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[26px] font-black text-slate-900">Analytics</h1>
            {d && <LiveDot n={d.live || 0} />}
          </div>
          <p className="text-[13px] text-slate-400 mt-0.5">Traffic, searches, products and conversion — compared to the previous period</p>
        </div>
        <div className="flex items-center gap-2">
          <RangePicker value={days} onChange={setDays} />
          <button onClick={reload} title="Refresh" className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-900">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && <div className="mb-5 p-4 rounded-xl bg-rose-50 text-rose-700 text-[13px] font-semibold">Could not load statistics. Check that the API is up to date (route /api/analytics).</div>}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-5">
        <KpiCard loading={loading} icon={Users} label="Visitors" value={fmtInt(k.visitors)} cur={k.visitors} prev={p.visitors} spark={spark('visitors')} color={C.primary} hint={`${fmtInt(vt.new)} new · ${fmtInt(vt.returning)} returning visits`} />
        <KpiCard loading={loading} icon={MousePointerClick} label="Visits" value={fmtInt(k.sessions)} cur={k.sessions} prev={p.sessions} spark={spark('sessions')} color={C.blue} hint={`${k.pagesPerSession || 0} pages per visit`} />
        <KpiCard loading={loading} icon={Eye} label="Page views" value={fmtInt(k.pageviews)} cur={k.pageviews} prev={p.pageviews} spark={spark('pageviews')} color={C.violet} />
        <KpiCard loading={loading} icon={Percent} label="Conversion rate" value={fmtPct(k.conversion)} cur={k.conversion} prev={p.conversion} color={C.rose} hint="Orders ÷ visits" />
        <KpiCard loading={loading} icon={ShoppingBag} label="Orders" value={fmtInt(k.orders)} cur={k.orders} prev={p.orders} spark={spark('orders')} color={C.green} hint={k.cancelled ? `${k.cancelled} cancelled (excluded)` : undefined} />
        <KpiCard loading={loading} icon={Wallet} label="Revenue" value={fmtMoney(k.revenue)} cur={k.revenue} prev={p.revenue} spark={spark('revenue')} color={C.amber} />
        <KpiCard loading={loading} icon={Receipt} label="Avg. order value" value={fmtMoney(k.aov)} cur={k.aov} prev={p.aov} color={C.primaryDark} />
        <KpiCard loading={loading} icon={UserPlus} label="New accounts" value={fmtInt(d?.usersNew)} color={C.ink} hint="Customers who signed up" />
      </div>

      {/* Courbe principale */}
      <Panel className="mb-5" title="Over time"
        subtitle={days > 120 ? 'Grouped by month' : days > 45 ? 'Grouped by week' : 'Per day'}
        right={
          <div className="flex flex-wrap gap-1">
            {METRICS.map(x => (
              <button key={x.key} onClick={() => setMetric(x.key)}
                className={`px-2.5 py-1 rounded-lg text-[12px] font-bold border transition-colors ${metric === x.key ? 'text-white border-transparent' : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800'}`}
                style={metric === x.key ? { background: x.color } : undefined}>{x.label}</button>
            ))}
          </div>
        }>
        {loading ? <div className="h-[260px] rounded-xl bg-slate-50 animate-pulse" /> : !series.some(s => s[metric]) ? <Empty /> : (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={series} margin={{ left: -10, right: 8, top: 6 }}>
              <defs><linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={m.color} stopOpacity={0.28} /><stop offset="100%" stopColor={m.color} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} minTickGap={16} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={v => (m.money ? `₪${v >= 1000 ? `${Math.round(v / 1000)}k` : v}` : v)} />
              <Tooltip content={<ChartTooltip money={['revenue']} />} />
              <Area type="monotone" dataKey={metric} name={m.label} stroke={m.color} strokeWidth={2.5} fill="url(#gm)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Panel>

      {/* Entonnoir + conseils */}
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5 mb-5">
        <Panel title="Conversion funnel" subtitle="How many visits reach each step">
          {loading ? <div className="h-56 rounded-xl bg-slate-50 animate-pulse" /> : <Funnel steps={d?.funnel} />}
        </Panel>
        <Panel title="Insights" subtitle="Automatic tips based on your numbers">
          {loading ? <div className="h-56 rounded-xl bg-slate-50 animate-pulse" /> : <Insights items={insights} />}
        </Panel>
      </div>

      {/* Quand */}
      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-5 mb-5">
        <Panel title={<span className="flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400" />Busiest hours</span>} subtitle="Page views by hour (Israel time)">
          {!hours.some(h => h.n) ? <Empty /> : (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={hours} margin={{ left: -20, right: 4 }}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} interval={1} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="n" name="Page views" radius={[5, 5, 0, 0]}>
                  {hours.map((h, i) => <Cell key={i} fill={h.n === peakHour ? C.primary : `${C.primary}55`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
        <Panel title="Busiest days" subtitle="Page views by day of the week">
          {!weekdays.some(h => h.n) ? <Empty /> : (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={weekdays} margin={{ left: -20, right: 4 }}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="n" name="Page views" radius={[6, 6, 0, 0]}>
                  {weekdays.map((w, i) => <Cell key={i} fill={w.n === peakDay ? C.violet : `${C.violet}55`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      {/* Qui / d'où */}
      <div className="grid md:grid-cols-3 gap-5 mb-5">
        <Panel title={<span className="flex items-center gap-2"><Smartphone className="w-4 h-4 text-slate-400" />Devices</span>}>
          <Donut data={d?.devices || []} label="visits" colors={[C.primary, C.blue, C.violet]} />
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><Globe className="w-4 h-4 text-slate-400" />Traffic sources</span>} subtitle="Where visits come from">
          <RankBars rows={(d?.sources || []).slice(0, 7)} color={C.blue} />
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" />New vs returning</span>}>
          <Donut data={[{ name: 'new', n: vt.new || 0 }, { name: 'returning', n: vt.returning || 0 }].filter(x => x.n)} label="visits" colors={[C.green, C.amber]} />
        </Panel>
      </div>

      {/* Recherches */}
      <div className="grid lg:grid-cols-2 gap-5 mb-5">
        <Panel title={<span className="flex items-center gap-2"><Search className="w-4 h-4 text-slate-400" />Top searches</span>}
          subtitle={`${fmtInt(d?.search?.total)} searches · ${fmtInt(d?.search?.voice)} by voice`}>
          {!d?.search?.top?.length ? <Empty /> : (
            <table className="w-full text-[13px]">
              <thead><tr className="text-left text-[11.5px] text-slate-400 uppercase tracking-wide"><th className="pb-2 font-bold">Search</th><th className="pb-2 font-bold text-right">Searches</th><th className="pb-2 font-bold text-right">Avg. results</th></tr></thead>
              <tbody>
                {d.search.top.map(s => (
                  <tr key={s.q} className="border-t border-slate-100">
                    <td className="py-2 font-semibold text-slate-700 text-left" dir="auto">{s.q}</td>
                    <td className="py-2 text-right font-bold tabular-nums">{fmtInt(s.n)}</td>
                    <td className="py-2 text-right tabular-nums">{s.results === 0 ? <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 font-bold text-[11.5px]">0</span> : s.results}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><SearchX className="w-4 h-4 text-rose-400" />Searches with no results</span>}
          subtitle={d?.search?.total ? `${fmtPct(pct(d.search.zeroTotal, d.search.total))} of searches — products people want but can't find` : 'Products people want but can’t find'}>
          <RankBars rows={d?.search?.zero || []} labelKey="q" color={C.rose} />
        </Panel>
      </div>

      {/* Produits */}
      <Panel className="mb-5" title="Products"
        right={<Link href="/admin/products" className="text-[12.5px] font-bold text-primary-600 hover:underline">Manage products →</Link>}>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {PRODUCT_TABS.map(t => (
            <button key={t.key} onClick={() => setPtab(t.key)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-bold transition-colors ${ptab === t.key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {t.label} {d?.products?.[t.key]?.length ? <span className="opacity-60">({d.products[t.key].length})</span> : null}
            </button>
          ))}
        </div>
        {!products.length ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[720px]">
              <thead>
                <tr className="text-left text-[11.5px] text-slate-400 uppercase tracking-wide">
                  <th className="pb-2 font-bold w-8">#</th><th className="pb-2 font-bold">Product</th>
                  {ptab === 'lowStock' ? <><th className="pb-2 font-bold text-right">Price</th><th className="pb-2 font-bold text-right">Stock</th></> : <>
                    <th className="pb-2 font-bold text-right">Views</th><th className="pb-2 font-bold text-right">Added to cart</th>
                    <th className="pb-2 font-bold text-right">Cart rate</th><th className="pb-2 font-bold text-right">Sold</th><th className="pb-2 font-bold text-right">Revenue</th>
                  </>}
                </tr>
              </thead>
              <tbody>
                {products.map((r, i) => (
                  <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                    <td className="py-2 text-slate-400 font-bold">{i + 1}</td>
                    <td className="py-2">
                      <Link href={productHref({ ...r, _id: r.id })} target="_blank" className="flex items-center gap-3 group">
                        <Thumb src={r.image} />
                        <span className="font-semibold text-slate-700 group-hover:text-primary-600 line-clamp-2" dir="auto">{r.name}</span>
                      </Link>
                    </td>
                    {ptab === 'lowStock' ? <>
                      <td className="py-2 text-right tabular-nums">{fmtMoney(r.price)}</td>
                      <td className="py-2 text-right"><span className={`px-2 py-0.5 rounded-md font-bold text-[12px] ${r.stock > 0 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'}`}>{r.stock > 0 ? r.stock : 'Out'}</span></td>
                    </> : <>
                      <td className="py-2 text-right font-bold tabular-nums">{fmtInt(r.views)}</td>
                      <td className="py-2 text-right tabular-nums">{fmtInt(r.carts)}</td>
                      <td className="py-2 text-right tabular-nums">{r.views ? fmtPct(r.cartRate) : '—'}</td>
                      <td className="py-2 text-right font-bold tabular-nums text-emerald-700">{fmtInt(r.sold)}</td>
                      <td className="py-2 text-right tabular-nums">{r.revenue ? fmtMoney(r.revenue) : '—'}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Pages */}
      <Panel title="Top pages" subtitle="Most visited pages of the site">
        <RankBars rows={(d?.topPages || []).map(x => ({ name: x.path, n: x.n }))} color={C.violet} />
      </Panel>

      <p className="text-[11.5px] text-slate-400 mt-6">
        Visits from logged-in admins are not counted. A visit ends after 30 minutes without activity. Data is kept for 13 months.
      </p>
    </div>
  )
}
