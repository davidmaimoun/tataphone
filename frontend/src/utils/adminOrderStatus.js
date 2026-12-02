// Version ANGLAISE de utils/orderStatus.js pour le panneau admin (LTR).
// Même logique (statuts stockés en anglais en DB + compat ancien hébreu), libellés/dates en anglais.
export { ORDER_STATUSES, STATUS_STYLE, normalizeStatus } from './orderStatus'
import { normalizeStatus, STATUS_STYLE } from './orderStatus'

export const STATUS_LABEL = {
  pending:   'Pending',
  approved:  'Approved',
  shipped:   'Shipped',
  completed: 'Completed',
  cancelled: 'Cancelled',
}
export function statusLabel(s) { return STATUS_LABEL[normalizeStatus(s)] || s }
export function statusStyle(s) { return STATUS_STYLE[normalizeStatus(s)] || { bg:'#F1F5F9', color:'#64748B' } }

export function fmtDate(d, withTime = false) {
  if (!d) return '—'
  try {
    const date = new Date(d)
    const opts = withTime
      ? { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' }
      : { day:'2-digit', month:'2-digit', year:'2-digit' }
    return date.toLocaleDateString('en-GB', opts)
  } catch { return '—' }
}
