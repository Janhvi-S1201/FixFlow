import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { StatusBadge, PriorityBadge } from './Badges'
import EmptyState from './EmptyState'
import LoadingSpinner from './LoadingSpinner'
import Pagination from './Pagination'

const cell = 'px-4 py-3 text-sm text-slate-700'

export default function ComplaintTable({
  complaints,
  loading,
  page = 1,
  totalPages = 1,
  onPage,
  showResident = false,
  showTechnician = false,
  detailBase = '/complaints',
  actions,
}) {
  const navigate = useNavigate()
  const [imgError, setImgError] = useState({})

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!complaints?.length) {
    return <EmptyState title="No complaints found" message="Try adjusting your search or filters." />
  }

  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/60">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Complaint</th>
              {showResident && <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Resident</th>}
              {showTechnician && <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Technician</th>}
              <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Category</th>
              <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Priority</th>
              <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Status</th>
              <th className={`${cell} text-left text-xs font-semibold uppercase tracking-wide text-slate-500`}>Date</th>
              <th className={`${cell} text-right text-xs font-semibold uppercase tracking-wide text-slate-500`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {complaints.map((c) => (
              <tr key={c._id} className="hover:bg-slate-50/60">
                <td className={cell}>
                  <div className="flex items-center gap-3">
                    {c.imageUrl && !imgError[c._id] ? (
                      <img
                        src={c.imageUrl}
                        alt=""
                        className="h-9 w-9 rounded-lg object-cover"
                        onError={() => setImgError((s) => ({ ...s, [c._id]: true }))}
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600">
                        {c.title?.charAt(0)?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="max-w-[220px] truncate font-medium text-slate-900">{c.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {c.location?.building} · {c.location?.room}
                      </p>
                    </div>
                  </div>
                </td>
                {showResident && (
                  <td className={cell}>{c.reportedBy?.name || c.reportedByName || '—'}</td>
                )}
                {showTechnician && (
                  <td className={cell}>{c.assignedTo?.name || 'Unassigned'}</td>
                )}
                <td className={cell}>{c.category}</td>
                <td className={cell}><PriorityBadge priority={c.priority} /></td>
                <td className={cell}><StatusBadge status={c.status} /></td>
                <td className={`${cell} whitespace-nowrap text-slate-500`}>
                  {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                </td>
                <td className={`${cell} text-right`}>
                  <div className="flex items-center justify-end gap-2">
                    {actions?.(c)}
                    <button
                      onClick={() => navigate(`${detailBase}/${c._id}`)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-100 px-4 py-3">
        <Pagination page={page} totalPages={totalPages} onPage={onPage} />
      </div>
    </div>
  )
}
