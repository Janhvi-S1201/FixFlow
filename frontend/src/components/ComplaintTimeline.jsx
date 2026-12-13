import { CheckCircle2 } from 'lucide-react'

const ACTION_LABELS = {
  complaint_created: 'Complaint created',
  complaint_updated: 'Complaint updated',
  complaint_deleted: 'Complaint deleted',
  technician_assigned: 'Technician assigned',
  technician_reassigned: 'Technician reassigned',
  complaint_accepted: 'Task accepted',
  complaint_rejected: 'Task rejected',
  status_changed: 'Status changed',
  work_note_added: 'Work note added',
  complaint_resolved: 'Complaint resolved',
  complaint_reopened: 'Complaint reopened',
  priority_changed: 'Priority changed',
  feedback_submitted: 'Feedback submitted',
}

const label = (action) =>
  ACTION_LABELS[action] || action?.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Update'

export default function ComplaintTimeline({ logs, loading }) {
  if (loading) {
    return <p className="text-sm text-slate-500">Loading activity…</p>
  }
  const items = Array.isArray(logs) ? logs : []
  if (!items.length) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>
  }
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6">
      {items.map((log, i) => (
        <li key={log._id || i} className="relative">
          <span className="absolute -left-[31px] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100">
            <CheckCircle2 className="h-3 w-3 text-indigo-600" />
          </span>
          <p className="text-sm font-medium text-slate-900">{label(log.action)}</p>
          {(log.previousValue || log.newValue) && (
            <p className="text-xs text-slate-500">
              {log.previousValue ? `${log.previousValue} → ` : ''}
              {log.newValue || ''}
            </p>
          )}
          {log.note && <p className="text-sm text-slate-600">{log.note}</p>}
          <p className="mt-0.5 text-xs text-slate-400">
            {log.performedBy?.name && `${log.performedBy.name} · `}
            {log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}
          </p>
        </li>
      ))}
    </ol>
  )
}
