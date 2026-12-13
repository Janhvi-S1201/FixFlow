import { Search, X } from 'lucide-react'
import { CATEGORIES, PRIORITIES, STATUSES } from '../constants'

const selectCls =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

export default function ComplaintFilters({ filters, onChange }) {
  const set = (k) => (e) => onChange({ ...filters, [k]: e.target.value, page: 1 })
  const hasActive = Object.entries(filters).some(
    ([k, v]) => !['page'].includes(k) && v !== '' && v !== undefined
  )

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={filters.search || ''}
          onChange={set('search')}
          placeholder="Search complaints…"
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <select className={selectCls} value={filters.category || ''} onChange={set('category')}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <select className={selectCls} value={filters.priority || ''} onChange={set('priority')}>
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <select className={selectCls} value={filters.status || ''} onChange={set('status')}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <label className="flex items-center gap-1.5 text-xs text-slate-500">
        From
        <input type="date" className={selectCls} value={filters.from || ''} onChange={set('from')} />
      </label>
      <label className="flex items-center gap-1.5 text-xs text-slate-500">
        To
        <input type="date" className={selectCls} value={filters.to || ''} onChange={set('to')} />
      </label>
      {hasActive && (
        <button
          onClick={() => onChange({ page: 1 })}
          className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          <X className="h-4 w-4" /> Reset
        </button>
      )}
    </div>
  )
}
