import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Inbox,
  Wrench,
} from 'lucide-react'

const ICONS = {
  total: ClipboardList,
  pending: Inbox,
  assigned: AlertTriangle,
  progress: Wrench,
  resolved: CheckCircle2,
}

export default function StatCard({ label, value, icon = 'total', accent = 'indigo' }) {
  const Icon = ICONS[icon] || ClipboardList
  const accents = {
    indigo: 'bg-indigo-50 text-indigo-600',
    amber: 'bg-amber-50 text-amber-600',
    blue: 'bg-blue-50 text-blue-600',
    cyan: 'bg-cyan-50 text-cyan-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600',
  }
  return (
    <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-bold text-slate-900">{value ?? 0}</p>
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${accents[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}
