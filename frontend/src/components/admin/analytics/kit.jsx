'use client'
// Petits composants partagés par le Dashboard et la page Analytics de l'admin.
import { useEffect, useState, useCallback } from 'react'
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import api from '@/services/api'

export const C = {
  primary: '#CC785C', primaryDark: '#9D4B2E', green: '#059669', violet: '#7C3AED',
  amber: '#D97706', blue: '#2563EB', rose: '#E11D48', slate: '#94A3B8', ink: '#2A1C16',
}
export const PALETTE = [C.primary, C.green, C.violet, C.amber, C.blue, C.rose, '#0EA5E9', '#64748B']

export const RANGES = [
  { label: 'Today', days: 1 }, { label: '7 days', days: 7 }, { label: '30 days', days: 30 },
  { label: '90 days', days: 90 }, { label: '12 months', days: 365 },
]

export const fmtInt = n => (Number(n) || 0).toLocaleString('en-US')
export const fmtMoney = n => `₪${Math.round(Number(n) || 0).toLocaleString('en-US')}`
export const fmtPct = n => `${(Number(n) || 0).toFixed(Number(n) >= 10 ? 0 : 1)}%`
export const pct = (a, b) => (b ? (a / b) * 100 : 0)

// Charge /analytics/overview pour une période
export function useOverview(days) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const load = useCallback(() => {
    setLoading(true); setError(false)
    api.get(`/analytics/overview?days=${days}`)
      .then(r => setData(r.data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [days])
  useEffect(() => { load() }, [load])
  return { data, loading, error, reload: load }
}

// Regroupe la série quotidienne par mois (12 mois) ou par semaine (90 jours) pour des courbes lisibles
export function bucket(daily, days) {
  if (!daily?.length) return []
  const mode = days > 120 ? 'month' : days > 45 ? 'week' : 'day'
  if (mode === 'day') return daily.map(d => ({ ...d, label: new Date(d.date + 'T12:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }))
  const out = new Map()
  daily.forEach(d => {
    const dt = new Date(d.date + 'T12:00')
    let key, label
    if (mode === 'month') { key = d.date.slice(0, 7); label = dt.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }) }
    else { const s = new Date(dt); s.setDate(dt.getDate() - dt.getDay()); key = s.toISOString().slice(0, 10); label = s.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) }
    const b = out.get(key) || { label, visitors: 0, sessions: 0, pageviews: 0, orders: 0, revenue: 0 }
    ;['visitors', 'sessions', 'pageviews', 'orders', 'revenue'].forEach(k => { b[k] += d[k] || 0 })
    out.set(key, b)
  })
  return [...out.values()]
}

export function RangePicker({ value, onChange }) {
  return (
    <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-sm">
      {RANGES.map(r => (
        <button key={r.days} onClick={() => onChange(r.days)}
          className={`px-3 py-1.5 rounded-lg text-[12.5px] font-bold transition-all ${value === r.days ? 'bg-slate-900 text-white shadow' : 'text-slate-500 hover:text-slate-900'}`}>
          {r.label}
        </button>
      ))}
    </div>
  )
}

export function LiveDot({ n }) {
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-[12.5px] font-bold text-emerald-700">
      <span className="relative flex w-2 h-2"><span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" /><span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" /></span>
      {n} online now
    </span>
  )
}

export function Delta({ cur, prev, invert = false }) {
  if (!prev && !cur) return <span className="text-[12px] text-slate-400">—</span>
  if (!prev) return <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-emerald-600"><ArrowUpRight className="w-3.5 h-3.5" />new</span>
  const d = ((cur - prev) / prev) * 100
  if (Math.abs(d) < 0.5) return <span className="inline-flex items-center gap-0.5 text-[12px] font-bold text-slate-400"><Minus className="w-3.5 h-3.5" />0%</span>
  const good = invert ? d < 0 : d > 0
  const Icon = d > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11.5px] font-bold ${good ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
      <Icon className="w-3.5 h-3.5" />{Math.abs(d).toFixed(Math.abs(d) >= 10 ? 0 : 1)}%
    </span>
  )
}

export function Sparkline({ values = [], color = C.primary, h = 34 }) {
  if (values.length < 2) return <div style={{ height: h }} />
  const w = 120, max = Math.max(...values, 1), min = Math.min(...values, 0)
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const id = `sp${color.replace('#', '')}`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full" style={{ height: h }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".25" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function KpiCard({ icon: Icon, label, value, cur, prev, spark, color = C.primary, hint, invert, loading }) {
  return (
    <div className="group relative bg-white rounded-2xl border border-slate-200/70 p-4 shadow-[0_1px_2px_rgba(0,0,0,.03)] hover:shadow-[0_10px_30px_rgba(15,23,42,.07)] transition-shadow overflow-hidden">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}14` }}><Icon className="w-4 h-4" style={{ color }} /></span>
          <span className="text-[12.5px] font-semibold text-slate-500">{label}</span>
        </div>
        {!loading && <Delta cur={cur} prev={prev} invert={invert} />}
      </div>
      <p className="text-[26px] leading-tight font-black text-slate-900 tracking-tight">{loading ? <span className="inline-block w-20 h-7 rounded bg-slate-100 animate-pulse" /> : value}</p>
      {hint && <p className="text-[11.5px] text-slate-400 mt-0.5">{hint}</p>}
      {spark && <div className="mt-2 -mx-1 opacity-90"><Sparkline values={spark} color={color} /></div>}
    </div>
  )
}

export function Panel({ title, subtitle, right, children, className = '' }) {
  return (
    <section className={`bg-white rounded-2xl border border-slate-200/70 shadow-[0_1px_2px_rgba(0,0,0,.03)] p-5 ${className}`}>
      {(title || right) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {title && <h2 className="font-black text-[15.5px] text-slate-900">{title}</h2>}
            {subtitle && <p className="text-[12.5px] text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Empty({ text = 'No data yet for this period' }) {
  return <div className="flex items-center justify-center h-28 rounded-xl bg-slate-50 text-[13px] text-slate-400">{text}</div>
}

export const ChartTooltip = ({ active, payload, label, money = [] }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-900 text-white rounded-xl shadow-xl px-3 py-2 text-[12px]">
      <p className="font-bold mb-1 text-slate-300">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="flex items-center gap-2 font-semibold">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color || p.stroke || p.fill }} />
          {p.name}: {money.includes(p.dataKey) ? fmtMoney(p.value) : fmtInt(p.value)}
        </p>
      ))}
    </div>
  )
}

// Liste classée avec barre de proportion
export function RankBars({ rows, color = C.primary, format = fmtInt, labelKey = 'name', valueKey = 'n', max }) {
  if (!rows?.length) return <Empty />
  const top = max || Math.max(...rows.map(r => r[valueKey] || 0), 1)
  return (
    <ul className="space-y-2.5">
      {rows.map((r, i) => (
        <li key={i}>
          <div className="flex items-center justify-between gap-3 text-[13px] mb-1">
            <span className="font-semibold text-slate-700 truncate" dir="auto">{r[labelKey]}</span>
            <span className="font-bold text-slate-900 tabular-nums">{format(r[valueKey])}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(2, (r[valueKey] / top) * 100)}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Donut({ data, total, label, colors = PALETTE, format = fmtInt }) {
  const sum = total ?? data.reduce((s, d) => s + (d.n || 0), 0)
  if (!sum) return <Empty />
  return (
    <div className="flex items-center gap-5">
      <div className="relative w-[132px] h-[132px] flex-shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="n" nameKey="name" innerRadius={44} outerRadius={64} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[18px] font-black text-slate-900">{format(sum)}</span>
          {label && <span className="text-[10.5px] text-slate-400 font-semibold">{label}</span>}
        </div>
      </div>
      <ul className="flex-1 min-w-0 space-y-1.5">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 text-[13px]">
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: colors[i % colors.length] }} />
            <span className="flex-1 truncate text-slate-600 capitalize">{d.name}</span>
            <span className="font-bold text-slate-900 tabular-nums">{fmtPct(pct(d.n, sum))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Entonnoir de conversion
export function Funnel({ steps }) {
  if (!steps?.length || !steps[0].n) return <Empty />
  const top = steps[0].n
  const colors = [C.slate, C.blue, C.violet, C.amber, C.green]
  return (
    <div className="space-y-2">
      {steps.map((s, i) => {
        const w = Math.max(3, pct(s.n, top))
        return (
          <div key={s.key}>
            <div className="flex items-center gap-3">
              <div className="w-36 flex-shrink-0 text-[13px] font-semibold text-slate-600">{s.label}</div>
              <div className="flex-1 h-9 rounded-lg bg-slate-50 overflow-hidden relative">
                <div className="h-full rounded-lg transition-[width] duration-700 flex items-center px-3" style={{ width: `${w}%`, background: `linear-gradient(90deg, ${colors[i]}, ${colors[i]}cc)` }}>
                  <span className="text-[12.5px] font-black text-white whitespace-nowrap drop-shadow-sm">{fmtInt(s.n)}</span>
                </div>
              </div>
              <div className="w-16 text-right text-[12.5px] font-bold text-slate-900 tabular-nums">{fmtPct(pct(s.n, top))}</div>
            </div>
            {i < steps.length - 1 && (
              <div className="ml-36 pl-3 py-0.5 text-[11px] text-slate-400">
                ↓ {fmtPct(pct(steps[i + 1].n, s.n))} continue · <span className="text-rose-500">{fmtPct(100 - pct(steps[i + 1].n, s.n))} drop</span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Conseils automatiques tirés des chiffres
export function buildInsights(d) {
  if (!d) return []
  const out = []
  const k = d.kpis || {}, p = d.prev || {}
  if (k.sessions && p.sessions) {
    const ch = ((k.sessions - p.sessions) / p.sessions) * 100
    if (Math.abs(ch) >= 10) out.push({ tone: ch > 0 ? 'good' : 'bad', text: `Traffic is ${ch > 0 ? 'up' : 'down'} ${Math.abs(ch).toFixed(0)}% compared to the previous period.` })
  }
  if (d.search?.zero?.length) {
    const top = d.search.zero.slice(0, 3).map(z => `“${z.q}”`).join(', ')
    out.push({ tone: 'warn', text: `${fmtInt(d.search.zeroTotal)} searches found nothing (${fmtPct(pct(d.search.zeroTotal, d.search.total))}). Most wanted: ${top} — consider adding these products.` })
  }
  const f = d.funnel || []
  const cart = f.find(s => s.key === 'add_to_cart')?.n || 0
  const ord = f.find(s => s.key === 'orders')?.n || 0
  if (cart >= 5) out.push({ tone: 'warn', text: `${fmtPct(100 - pct(ord, cart))} of visits with an item in the cart don't end in an order. Simplify checkout or follow up on WhatsApp.` })
  if (d.hours?.some(Boolean)) {
    const h = d.hours.indexOf(Math.max(...d.hours))
    out.push({ tone: 'info', text: `Peak traffic is around ${String(h).padStart(2, '0')}:00–${String((h + 1) % 24).padStart(2, '0')}:00 — the best time to post promotions.` })
  }
  const dev = d.devices || [], devSum = dev.reduce((s, x) => s + x.n, 0)
  const mob = dev.find(x => x.name === 'mobile')?.n || 0
  if (devSum >= 10 && pct(mob, devSum) >= 50) out.push({ tone: 'info', text: `${fmtPct(pct(mob, devSum))} of visits are on mobile — always check new pages on a phone first.` })
  const src = (d.sources || []).filter(s => s.name !== 'direct')[0]
  if (src) out.push({ tone: 'info', text: `Your top traffic source is ${src.name} (${fmtInt(src.n)} visits).` })
  const vnb = d.products?.viewedNotBought?.[0]
  if (vnb) out.push({ tone: 'warn', text: `“${vnb.name}” was viewed ${fmtInt(vnb.views)} times but never ordered — check its price, photos or description.` })
  if (d.products?.lowStock?.length) out.push({ tone: 'bad', text: `${d.products.lowStock.length} products are almost out of stock.` })
  return out
}

export function Insights({ items }) {
  if (!items?.length) return <Empty text="Insights will appear once visitors start coming in" />
  const tone = { good: ['#ECFDF5', '#059669', '▲'], bad: ['#FFF1F2', '#E11D48', '!'], warn: ['#FFFBEB', '#D97706', '•'], info: ['#EFF6FF', '#2563EB', 'i'] }
  return (
    <ul className="space-y-2.5">
      {items.map((it, i) => {
        const [bg, fg, sym] = tone[it.tone] || tone.info
        return (
          <li key={i} className="flex gap-3 p-3 rounded-xl text-[13px] leading-5 text-slate-700" style={{ background: bg }}>
            <span className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-black text-white" style={{ background: fg }}>{sym}</span>
            <span>{it.text}</span>
          </li>
        )
      })}
    </ul>
  )
}
