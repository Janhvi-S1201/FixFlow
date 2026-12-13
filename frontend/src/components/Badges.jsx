import { STATUS_STYLES, PRIORITY_STYLES } from '../constants'

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {status}
    </span>
  )
}

export function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
        PRIORITY_STYLES[priority] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {priority}
    </span>
  )
}
