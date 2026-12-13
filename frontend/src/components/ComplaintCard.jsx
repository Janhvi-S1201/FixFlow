import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { StatusBadge, PriorityBadge } from './Badges'

export default function ComplaintCard({ complaint, to }) {
  const c = complaint
  return (
    <Link
      to={to || `/complaints/${c._id}`}
      className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60 transition hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-900">{c.title}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3 w-3" />
            {c.location?.building} · Floor {c.location?.floor} · Room {c.location?.room}
          </p>
        </div>
        {c.imageUrl && (
          <img src={c.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover" />
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <StatusBadge status={c.status} />
        <PriorityBadge priority={c.priority} />
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          {c.category}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        Reported {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
      </p>
    </Link>
  )
}
