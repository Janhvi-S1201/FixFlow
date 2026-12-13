import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { adminService } from '../services/admin'
import { normalizeList } from '../utils'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import Pagination from '../components/Pagination'

const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500'
const td = 'px-4 py-3 text-sm text-slate-700'

function StatusPill({ active }) {
  return (
    <span
      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
        active === false ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
      }`}
    >
      {active === false ? 'Inactive' : 'Active'}
    </span>
  )
}

function UserTable({ head, rows, loading, page, totalPages, onPage }) {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" />
      </div>
    )
  }
  if (!rows.length) return <EmptyState title="No users found" />
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/60">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>{head}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{rows}</tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="border-t border-slate-100 px-4 py-3">
          <Pagination page={page} totalPages={totalPages} onPage={onPage} />
        </div>
      )}
    </div>
  )
}

export function AdminTechnicians() {
  const [techs, setTechs] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminService.technicians()
      setTechs(data?.technicians || [])
    } catch (err) {
      toast.error(err.message || 'Failed to load technicians')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Technicians</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage technician accounts and monitor their workload.
        </p>
      </div>
      <UserTable
        loading={loading}
        page={1}
        totalPages={1}
        head={
          <>
            <th className={th}>Name</th>
            <th className={th}>Email</th>
            <th className={th}>Phone</th>
            <th className={th}>Open tasks</th>
            <th className={th}>Resolved</th>
            <th className={th}>Status</th>
          </>
        }
        rows={techs.map((t) => (
          <tr key={t._id} className="hover:bg-slate-50/60">
            <td className={`${td} font-medium text-slate-900`}>{t.name}</td>
            <td className={td}>{t.email}</td>
            <td className={td}>{t.phone || '—'}</td>
            <td className={td}>{t.openTasks ?? 0}</td>
            <td className={td}>{t.resolvedTasks ?? 0}</td>
            <td className={td}><StatusPill active={t.isActive} /></td>
          </tr>
        ))}
      />
    </div>
  )
}

export function AdminResidents() {
  const [list, setList] = useState({ items: [], page: 1, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminService.residents({ page, limit: 10, search: search || undefined })
      setList(normalizeList(data))
    } catch (err) {
      toast.error(err.message || 'Failed to load residents')
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Residents</h1>
        <p className="mt-1 text-sm text-slate-500">View registered residents.</p>
      </div>
      <div className="flex max-w-sm">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Search by name or email…"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
      </div>
      <UserTable
        loading={loading}
        page={page}
        totalPages={list.totalPages}
        onPage={setPage}
        head={
          <>
            <th className={th}>Name</th>
            <th className={th}>Email</th>
            <th className={th}>Phone</th>
            <th className={th}>Joined</th>
            <th className={th}>Status</th>
          </>
        }
        rows={list.items.map((u) => (
          <tr key={u._id} className="hover:bg-slate-50/60">
            <td className={`${td} font-medium text-slate-900`}>{u.name}</td>
            <td className={td}>{u.email}</td>
            <td className={td}>{u.phone || '—'}</td>
            <td className={td}>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</td>
            <td className={td}><StatusPill active={u.isActive} /></td>
          </tr>
        ))}
      />
    </div>
  )
}
