import { Mail, Phone, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

function Row({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="h-4 w-4 text-slate-500" />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="text-sm font-medium text-slate-900">{value || '—'}</p>
      </div>
    </div>
  )
}

export default function Profile() {
  const { user } = useAuth()
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Your account information.</p>
      </div>
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold text-white">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{user?.name}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700">
              <ShieldCheck className="h-3 w-3" /> {user?.role}
            </span>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          <Row icon={Mail} label="Email" value={user?.email} />
          <Row icon={Phone} label="Phone" value={user?.phone} />
          <Row icon={ShieldCheck} label="Account status" value={user?.isActive === false ? 'Inactive' : 'Active'} />
        </div>
        {user?.createdAt && (
          <p className="mt-4 text-xs text-slate-400">
            Member since {new Date(user.createdAt).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  )
}
