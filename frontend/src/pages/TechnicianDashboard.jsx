import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { technicianService } from '../services/technician'
import { normalizeList } from '../utils'
import StatCard from '../components/StatCard'
import ComplaintCard from '../components/ComplaintCard'
import LoadingSpinner from '../components/LoadingSpinner'

export default function TechnicianDashboard() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const dash = await technicianService.dashboard()
      setStats(dash?.stats || null)
      setTasks(Array.isArray(dash?.openTasks) ? dash.openTasks : [])
      // Fall back to the full task list if the dashboard payload is thin
      if (!dash?.openTasks) {
        const data = await technicianService.tasks({ limit: 50, sort: 'priority' })
        setTasks(normalizeList(data).items)
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const s = stats || {}

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.name?.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-slate-500">Here are your assigned maintenance tasks.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total tasks" value={s.assigned ?? tasks.length} icon="total" accent="indigo" />
        <StatCard label="Pending acceptance" value={s.pending ?? 0} icon="pending" accent="amber" />
        <StatCard label="Active" value={s.active ?? 0} icon="progress" accent="cyan" />
        <StatCard label="Completed" value={s.completed ?? 0} icon="resolved" accent="emerald" />
      </div>

      {typeof s.overdue === 'number' && s.overdue > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {s.overdue} task{s.overdue === 1 ? ' is' : 's are'} overdue — please prioritise them.
        </div>
      )}

      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Open tasks</h2>
          <Link to="/technician/tasks" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-10">
            <LoadingSpinner />
          </div>
        ) : tasks.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No open tasks right now.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {tasks.slice(0, 6).map((t) => (
              <ComplaintCard key={t._id} complaint={t} to={`/technician/tasks/${t._id}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
