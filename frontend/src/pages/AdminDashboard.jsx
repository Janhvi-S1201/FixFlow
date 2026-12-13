import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../context/AuthContext'
import { adminService } from '../services/admin'
import { complaintService } from '../services/complaints'
import { normalizeList } from '../utils'
import StatCard from '../components/StatCard'
import ComplaintTable from '../components/ComplaintTable'
import LoadingSpinner from '../components/LoadingSpinner'

const PIE_COLORS = ['#6366f1', '#0ea5e9', '#f59e0b', '#10b981', '#f97316', '#ef4444', '#8b5cf6']

const Empty = ({ children = 'No data yet' }) => (
  <p className="py-16 text-center text-sm text-slate-500">{children}</p>
)

export default function AdminDashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [dash, an, list] = await Promise.allSettled([
        adminService.dashboard(),
        adminService.analytics(),
        complaintService.list({ limit: 8, sort: 'newest' }),
      ])
      if (dash.status === 'fulfilled') setDashboard(dash.value)
      if (an.status === 'fulfilled') setAnalytics(an.value)
      if (list.status === 'fulfilled') setRecent(normalizeList(list.value).items)
      if (dash.status === 'rejected' && an.status === 'rejected') {
        toast.error(dash.reason?.message || 'Failed to load dashboard')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const d = dashboard || {}
  const stats = d.stats || {}
  const byStatus = stats.byStatus || {}
  const workload = analytics?.workload || d.workload || []
  const resolution = analytics?.resolution

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back, {user?.name?.split(' ')[0]} — here's the maintenance overview.
        </p>
      </div>

      {typeof stats.overdue === 'number' && stats.overdue > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {stats.overdue} complaint{stats.overdue === 1 ? ' is' : 's are'} overdue.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon="total" accent="indigo" />
        <StatCard label="Pending" value={byStatus.Pending} icon="pending" accent="amber" />
        <StatCard label="Assigned" value={byStatus.Assigned} icon="assigned" accent="blue" />
        <StatCard label="In progress" value={(byStatus.Accepted || 0) + (byStatus['In Progress'] || 0)} icon="progress" accent="cyan" />
        <StatCard label="Resolved" value={byStatus.Resolved} icon="resolved" accent="emerald" />
        <StatCard label="Overdue" value={stats.overdue} icon="pending" accent="red" />
      </div>

      {resolution && (
        <div className="grid grid-cols-3 gap-4">
          <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/60">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Resolved</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{resolution.resolved ?? 0}</p>
          </div>
          <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/60">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Avg resolution</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {resolution.averageResolutionHours != null ? `${resolution.averageResolutionHours}h` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-200/60">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Avg rating</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {resolution.averageRating != null ? `${resolution.averageRating} ★` : '—'}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
          <h2 className="mb-4 font-semibold text-slate-900">Complaints by status</h2>
          {analytics?.byStatus?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={analytics.byStatus} dataKey="count" nameKey="label" innerRadius={50} outerRadius={85} paddingAngle={2}>
                  {analytics.byStatus.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
          <h2 className="mb-4 font-semibold text-slate-900">Complaints by category</h2>
          {analytics?.byCategory?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={analytics.byCategory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
          <h2 className="mb-4 font-semibold text-slate-900">Monthly trends (last 6 months)</h2>
          {analytics?.monthly?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={analytics.monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
          <h2 className="mb-4 font-semibold text-slate-900">Priority distribution</h2>
          {analytics?.byPriority?.length ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={analytics.byPriority} dataKey="count" nameKey="label" innerRadius={50} outerRadius={85} paddingAngle={2}>
                  {analytics.byPriority.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Empty />
          )}
        </div>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
        <h2 className="mb-4 font-semibold text-slate-900">Technician workload</h2>
        {workload.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-4">Technician</th>
                  <th className="py-2 pr-4">Open tasks</th>
                  <th className="py-2">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {workload.map((w, i) => (
                  <tr key={w._id || w.name || i}>
                    <td className="py-2.5 pr-4 font-medium text-slate-800">{w.name || '—'}</td>
                    <td className="py-2.5 pr-4">{w.openTasks ?? 0}</td>
                    <td className="py-2.5">{w.resolvedTasks ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No technicians yet</Empty>
        )}
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Recent complaints</h2>
          <Link to="/admin/complaints" className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ComplaintTable
          complaints={recent}
          loading={false}
          showResident
          showTechnician
          detailBase="/admin/complaints"
        />
      </div>
    </div>
  )
}
