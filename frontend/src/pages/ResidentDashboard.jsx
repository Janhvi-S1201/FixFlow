import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { complaintService } from '../services/complaints'
import { normalizeList } from '../utils'
import StatCard from '../components/StatCard'
import ComplaintCard from '../components/ComplaintCard'
import LoadingSpinner from '../components/LoadingSpinner'

export default function ResidentDashboard() {
  const { user } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await complaintService.list({ limit: 50, sort: 'newest' })
      setComplaints(normalizeList(data).items)
    } catch (err) {
      toast.error(err.message || 'Failed to load complaints')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const count = (s) => complaints.filter((c) => c.status === s).length
  const stats = {
    total: complaints.length,
    pending: count('Pending') + count('Reopened'),
    progress: count('Assigned') + count('Accepted') + count('In Progress'),
    resolved: count('Resolved'),
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-slate-500">Track and manage your maintenance requests.</p>
        </div>
        <Link
          to="/resident/complaints/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" /> New complaint
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total complaints" value={stats.total} icon="total" accent="indigo" />
        <StatCard label="Pending" value={stats.pending} icon="pending" accent="amber" />
        <StatCard label="In progress" value={stats.progress} icon="progress" accent="cyan" />
        <StatCard label="Resolved" value={stats.resolved} icon="resolved" accent="emerald" />
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent complaints</h2>
          <Link
            to="/resident/complaints"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner />
          </div>
        ) : complaints.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center">
            <p className="text-sm text-slate-500">No complaints yet.</p>
            <Link
              to="/resident/complaints/new"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Report your first issue →
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {complaints.slice(0, 6).map((c) => (
              <ComplaintCard key={c._id} complaint={c} to={`/resident/complaints/${c._id}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
