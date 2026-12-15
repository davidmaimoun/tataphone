'use client'
import { useState, useEffect } from 'react'
import { Mail, Search, Trash2, ChevronUp, ChevronDown, ChevronsUpDown, AlertTriangle, Archive, ArchiveRestore, FlaskConical, X } from 'lucide-react'
import orderService from '@/services/orderService'
import useAuthStore from '@/stores/authStore'
import toast from 'react-hot-toast'
import { ORDER_STATUSES, statusLabel, statusStyle, normalizeStatus } from '@/utils/adminOrderStatus'

// Numéro de commande affiché : séquentiel (#1001) si dispo, sinon fallback sur l'ID court.
function orderRef(o) {
  return o.orderNumber ? `#${o.orderNumber}` : o._id?.slice(-6).toUpperCase()
}

function fmtDateOnly(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'2-digit', year:'2-digit' }) }
  catch { return '—' }
}
function fmtTimeOnly(d) {
  if (!d) return '—'
  try { return new Date(d).toLocaleTimeString('en-GB', { hour:'2-digit', minute:'2-digit' }) }
  catch { return '—' }
}

const PER_PAGE_OPTIONS = [25, 50, 100, 'all']

export default function AdminOrders() {
  const logout = useAuthStore(s => s.logout)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [expanded, setExpanded] = useState(null)
  const [sendingInvoice, setSendingInvoice] = useState(null)

  const [sortBy, setSortBy] = useState('createdAt')
  const [sortDir, setSortDir] = useState('desc')

  const [perPage, setPerPage] = useState(50)
  const [page, setPage] = useState(1)

  const [toDelete, setToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Vue : commandes actives ou archivées (les archivées restent en base, hors stats/compta)
  const [view, setView] = useState('active')            // 'active' | 'archived'
  const [archivedCount, setArchivedCount] = useState(0)
  const [selected, setSelected] = useState([])          // ids cochés
  const [bulkBusy, setBulkBusy] = useState(false)
  const [confirmForever, setConfirmForever] = useState(false)

  const load = (v = view) => {
    setLoading(true); setSelected([])
    orderService.getAll(v === 'archived' ? { archived: 'true' } : {})
      .then(d => { setOrders(d.orders || (Array.isArray(d) ? d : [])); setError(null) })
      .catch(err => {
        const status = err?.response?.status
        if (status === 401 || status === 422) { logout(); window.location.href = '/login' }
        else { setError('Failed to load orders'); toast.error('Failed to load orders') }
      })
      .finally(() => setLoading(false))
    orderService.getAll({ archived: 'true', limit: 1 }).then(d => setArchivedCount(d.total ?? (d.orders || []).length)).catch(() => {})
  }
  useEffect(() => { load(view) }, [view]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSel = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const runBulk = async (action) => {
    if (!selected.length) return
    setBulkBusy(true)
    try {
      const r = await orderService.bulk(selected, action)
      const verb = { archive: 'archived', restore: 'restored', delete: 'deleted forever' }[action]
      toast.success(`${r.count} order(s) ${verb}`)
      setConfirmForever(false)
      load(view)
    } catch { toast.error('Action failed') } finally { setBulkBusy(false) }
  }

  const updateStatus = async (id, status) => {
    try {
      await orderService.updateStatus(id, status)
      setOrders(prev => prev.map(o => o._id === id ? { ...o, status } : o))
      toast.success('Status updated')
    } catch { toast.error('Failed to update status') }
  }

  const sendInvoice = async (id) => {
    setSendingInvoice(id)
    try { await orderService.sendInvoice(id); toast.success('Summary sent! 📧') }
    catch { toast.error('Error') } finally { setSendingInvoice(null) }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await orderService.delete(toDelete._id)
      setOrders(prev => prev.filter(o => o._id !== toDelete._id))
      setArchivedCount(n => n + 1)
      toast.success('Order archived')
      setToDelete(null)
    } catch { toast.error('Failed to delete') } finally { setDeleting(false) }
  }

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(col); setSortDir(col === 'createdAt' || col === 'total' ? 'desc' : 'asc') }
  }

  const filtered = orders.filter(o => {
    const q = search.toLowerCase()
    const c = o.customer || {}
    const matchSearch = !q || `${c.firstName||''} ${c.lastName||''}`.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) || c.phone?.includes(q) ||
      o._id?.includes(q) || String(o.orderNumber||'').includes(q)
    return matchSearch && (filterStatus === 'all' || normalizeStatus(o.status) === filterStatus)
  })

  const sorted = [...filtered].sort((a, b) => {
    let av, bv
    switch (sortBy) {
      case 'ref':      av = a.orderNumber || 0; bv = b.orderNumber || 0; break
      case 'customer': av = `${a.customer?.firstName||''}`.toLowerCase(); bv = `${b.customer?.firstName||''}`.toLowerCase(); break
      case 'total':    av = a.total || 0; bv = b.total || 0; break
      case 'status':   av = normalizeStatus(a.status); bv = normalizeStatus(b.status); break
      default:         av = new Date(a.createdAt || 0).getTime(); bv = new Date(b.createdAt || 0).getTime()
    }
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ? 1 : -1
    return 0
  })

  const isAll = perPage === 'all'
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(sorted.length / perPage))
  const curPage = Math.min(page, totalPages)
  const paged = isAll ? sorted : sorted.slice((curPage - 1) * perPage, curPage * perPage)

  const pageIds = paged.map(o => o._id)
  const allPageSel = pageIds.length > 0 && pageIds.every(id => selected.includes(id))
  const testIds = sorted.filter(o => o.isTest || o.paymentMethod === 'test').map(o => o._id)

  const totalRev = orders.filter(o => normalizeStatus(o.status) !== 'cancelled').reduce((s,o) => s + (o.total||0), 0)

  const SortTh = ({ col, label, center }) => (
    <th className={`py-3 px-4 text-xs font-black text-slate-400 uppercase tracking-wide cursor-pointer select-none hover:text-primary-600 transition-colors ${center ? 'text-center' : 'text-left'}`}
        onClick={() => toggleSort(col)}>
      <span className={`inline-flex items-center gap-1 ${center ? 'justify-center' : ''}`}>
        {label}
        {sortBy === col
          ? (sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
          : <ChevronsUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  )

  if (error) return <div className="p-8 text-center text-slate-400"><p className="text-5xl mb-4">⚠️</p><p className="font-semibold">{error}</p></div>

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-slate-900 mb-1">Orders</h1>
        <p className="text-sm text-slate-400">
          {view === 'active'
            ? <>{orders.length} orders · revenue: ₪{totalRev.toLocaleString()}</>
            : <>Archived orders are hidden from the list, the dashboard, analytics and accounting. You can restore them or delete them forever.</>}
        </p>
      </div>

      {/* Actives / Archivées */}
      <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 mb-4">
        <button onClick={() => { setView('active'); setPage(1) }} className={`px-4 py-2 rounded-lg text-[13px] font-bold ${view === 'active' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>Active</button>
        <button onClick={() => { setView('archived'); setPage(1) }} className={`px-4 py-2 rounded-lg text-[13px] font-bold flex items-center gap-1.5 ${view === 'archived' ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>
          <Archive className="w-4 h-4" />Archived{archivedCount ? <span className="opacity-70">({archivedCount})</span> : null}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)} className="input" style={{ paddingLeft: 38 }} placeholder="Search customer, email, order number..." />
        </div>
        <div className="flex gap-2 flex-wrap">
          {[{k:'all',l:'All'}, ...ORDER_STATUSES.map(s=>({k:s,l:statusLabel(s)}))].map(({ k, l }) => (
            <button key={k} onClick={() => { setFilterStatus(k); setPage(1) }}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all ${filterStatus===k ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <span className="text-[12px] text-slate-400">Show:</span>
        {PER_PAGE_OPTIONS.map(n => (
          <button key={n} onClick={() => { setPerPage(n); setPage(1) }}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all ${perPage === n ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-500 hover:border-primary-300'}`}>
            {n === 'all' ? 'All' : n}
          </button>
        ))}
        {testIds.length > 0 && (
          <button onClick={() => setSelected(testIds)} className="ml-3 px-3 py-1.5 rounded-lg text-[12px] font-bold bg-amber-50 border border-amber-200 text-amber-700 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5" />Select test orders ({testIds.length})
          </button>
        )}
        <span className="text-[12px] text-slate-400 ml-auto">{sorted.length} results</span>
      </div>

      {/* Barre d'actions groupées */}
      {selected.length > 0 && (
        <div className="sticky top-2 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-slate-900 text-white px-4 py-2.5 shadow-lg">
          <span className="text-[13px] font-bold">{selected.length} selected</span>
          {selected.length < sorted.length && (
            <button onClick={() => setSelected(sorted.map(o => o._id))} className="text-[12.5px] font-bold text-sky-300 hover:underline">Select all {sorted.length} results</button>
          )}
          <button onClick={() => setSelected([])} className="text-[12.5px] font-bold text-slate-300 hover:underline flex items-center gap-1"><X className="w-3.5 h-3.5" />Clear</button>
          <div className="flex-1" />
          {view === 'active' ? (
            <button onClick={() => runBulk('archive')} disabled={bulkBusy} className="px-3.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 disabled:opacity-50 text-[13px] font-bold flex items-center gap-1.5">
              <Archive className="w-4 h-4" />Archive {selected.length}
            </button>
          ) : (
            <>
              <button onClick={() => runBulk('restore')} disabled={bulkBusy} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-[13px] font-bold flex items-center gap-1.5">
                <ArchiveRestore className="w-4 h-4" />Restore
              </button>
              <button onClick={() => setConfirmForever(true)} disabled={bulkBusy} className="px-3.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 disabled:opacity-50 text-[13px] font-bold flex items-center gap-1.5">
                <Trash2 className="w-4 h-4" />Delete forever
              </button>
            </>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead className="border-b border-slate-100 bg-slate-50/60">
            <tr>
              <th className="py-3 pl-4 w-8">
                <input type="checkbox" checked={allPageSel} onChange={() => setSelected(s => allPageSel ? s.filter(id => !pageIds.includes(id)) : [...new Set([...s, ...pageIds])])} className="w-4 h-4 accent-primary-600 cursor-pointer" title="Select this page" />
              </th>
              <SortTh col="ref" label="#" />
              <SortTh col="createdAt" label="Date" />
              <th className="py-3 px-4 text-xs font-black text-slate-400 uppercase tracking-wide text-left">Time</th>
              <SortTh col="customer" label="Customer" />
              <th className="py-3 px-4 text-xs font-black text-slate-400 uppercase tracking-wide text-left">Contact</th>
              <th className="py-3 px-4 text-xs font-black text-slate-400 uppercase tracking-wide text-center">Items</th>
              <SortTh col="total" label="Total" />
              <SortTh col="status" label="Status" />
              <th className="py-3 px-4 text-xs font-black text-slate-400 uppercase tracking-wide text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({length:5}).map((_,i) => (
              <tr key={i} className="border-b border-slate-50 animate-pulse">{Array.from({length:10}).map((_,j) => <td key={j} className="py-3 px-4"><div className="h-4 bg-slate-100 rounded w-16"/></td>)}</tr>
            )) : paged.length === 0 ? (
              <tr><td colSpan={10} className="py-16 text-center text-slate-400">{view === 'archived' ? 'No archived orders' : 'No orders found'}</td></tr>
            ) : paged.map(o => {
              const c = o.customer || {}
              const st = statusStyle(o.status)
              const cur = normalizeStatus(o.status)
              return (
                <>
                  <tr key={o._id} className={`border-b border-slate-50 hover:bg-slate-50/70 transition-colors cursor-pointer ${selected.includes(o._id) ? 'bg-primary-50/50' : ''}`} onClick={() => setExpanded(expanded === o._id ? null : o._id)}>
                    <td className="py-3.5 pl-4" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.includes(o._id)} onChange={() => toggleSel(o._id)} className="w-4 h-4 accent-primary-600 cursor-pointer" />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500 font-bold">{orderRef(o)}{o.isTest && <span className="block text-[9px] text-amber-500 font-bold">TEST</span>}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">{fmtDateOnly(o.createdAt)}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-400">{fmtTimeOnly(o.createdAt)}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{c.firstName} {c.lastName}</td>
                    <td className="py-3.5 px-4 text-slate-500 text-xs"><p>{c.email}</p><p>{c.phone}</p></td>
                    <td className="py-3.5 px-4 text-slate-500 text-center">{o.items?.length}</td>
                    <td className="py-3.5 px-4 text-primary-600">₪{o.total?.toLocaleString()}</td>
                    <td className="py-3.5 px-4">
                      <select value={cur} onClick={e=>e.stopPropagation()} onChange={e=>updateStatus(o._id,e.target.value)}
                        className="text-xs font-bold rounded-xl px-3 py-1.5 border-0 outline-none cursor-pointer" style={{ background:st.bg, color:st.color }}>
                        {ORDER_STATUSES.map(s => <option key={s} value={s}>{statusLabel(s)}</option>)}
                      </select>
                    </td>
                    <td className="py-3.5 px-4" onClick={e=>e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={()=>sendInvoice(o._id)} disabled={sendingInvoice===o._id} className="icon-btn w-8 h-8 disabled:opacity-50" title="Send summary">
                          {sendingInvoice===o._id
                            ? <svg className="animate-spin w-3.5 h-3.5 text-primary-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>
                            : <Mail className="w-3.5 h-3.5"/>}
                        </button>
                        {view === 'active' ? (
                          <button onClick={()=>setToDelete(o)} className="icon-btn w-8 h-8 text-slate-300 hover:text-red-500 hover:bg-red-50" title="Archive order">
                            <Archive className="w-3.5 h-3.5"/>
                          </button>
                        ) : (
                          <button onClick={async () => { await orderService.bulk([o._id], 'restore'); toast.success('Order restored'); load(view) }} className="icon-btn w-8 h-8 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50" title="Restore order">
                            <ArchiveRestore className="w-3.5 h-3.5"/>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  {expanded === o._id && (
                    <tr key={`${o._id}-exp`} className="bg-primary-50/40">
                      <td colSpan={10} className="px-8 py-3">
                        <p className="text-xs font-bold text-slate-500 mb-2">Details:</p>
                        <div className="flex flex-wrap gap-2">
                          {(o.items||[]).map((item,i) => (
                            <div key={i} className="bg-white rounded-xl px-3 py-2 text-xs border border-slate-100">
                              <span className="font-semibold">{item.name||item.product}</span>
                              <span className="text-slate-400 ml-2">×{item.qty}</span>
                              <span className="text-primary-600 ml-1">₪{(item.price*item.qty).toLocaleString()}</span>
                            </div>
                          ))}
                        </div>
                        {c.address && <p className="text-xs text-slate-400 mt-2">📍 {c.address}, {c.city}</p>}
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>

      {!isAll && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4">
          <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={curPage === 1}
            className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-white border border-slate-200 text-slate-500 disabled:opacity-40 hover:border-primary-300">← Previous</button>
          <span className="text-[12px] text-slate-500 font-bold">Page {curPage} of {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={curPage === totalPages}
            className="px-3 py-1.5 rounded-lg text-[12px] font-bold bg-white border border-slate-200 text-slate-500 disabled:opacity-40 hover:border-primary-300">Next →</button>
        </div>
      )}

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !deleting && setToDelete(null)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl" onClick={e => e.stopPropagation()} dir="auto">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="font-black text-slate-900">Archive order {orderRef(toDelete)}</h3>
                <p className="text-[12px] text-slate-400">{toDelete.customer?.firstName} {toDelete.customer?.lastName} · ₪{toDelete.total?.toLocaleString()}</p>
              </div>
            </div>
            <p className="text-[13px] text-slate-600 leading-6 mb-5">
              The order goes to « Archived » (top of this page): hidden from the list, dashboard, analytics and accounting. You can restore it anytime.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setToDelete(null)} disabled={deleting}
                className="flex-1 py-2.5 rounded-xl text-[13px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-50">Cancel</button>
              <button onClick={confirmDelete} disabled={deleting}
                className="flex-1 py-2.5 rounded-xl text-[13px] font-bold bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                {deleting ? <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg> : <Archive className="w-4 h-4" />}
                Archive
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmForever && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => !bulkBusy && setConfirmForever(false)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0"><AlertTriangle className="w-5 h-5 text-red-500" /></div>
              <h3 className="font-black text-slate-900">Delete {selected.length} order(s) forever?</h3>
            </div>
            <p className="text-[13px] text-slate-600 leading-6 mb-5">This cannot be undone. Use it for test orders only — real orders should stay archived (accounting history).</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmForever(false)} disabled={bulkBusy} className="flex-1 py-2.5 rounded-xl text-[13px] font-bold bg-slate-100 text-slate-600">Cancel</button>
              <button onClick={() => runBulk('delete')} disabled={bulkBusy} className="flex-1 py-2.5 rounded-xl text-[13px] font-bold bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" />Delete forever</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}