import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { complaintService } from '../services/complaints'
import { technicianService } from '../services/technician'
import { normalizeList } from '../utils'
import ComplaintFilters from '../components/ComplaintFilters'
import ComplaintTable from '../components/ComplaintTable'

const EMPTY_FILTERS = { search: '', category: '', priority: '', status: '', from: '', to: '', page: 1 }

export default function ComplaintListPage({ role }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [list, setList] = useState({ items: [], page: 1, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const base = `/${role}`

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = {
        page,
        limit: 10,
        search: filters.search || undefined,
        category: filters.category || undefined,
        priority: filters.priority || undefined,
        status: filters.status || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
        sort: 'newest',
      }
      const data =
        role === 'technician'
          ? await technicianService.tasks(params)
          : await complaintService.list(params)
      setList(normalizeList(data))
    } catch (err) {
      toast.error(err.message || 'Failed to load complaints')
      setList({ items: [], page: 1, totalPages: 1 })
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, page, filters])

  useEffect(() => {
    load()
  }, [load])

  const onFilterChange = (f) => {
    setFilters(f)
    setPage(f.page || 1)
  }

  const title =
    role === 'admin' ? 'All complaints' : role === 'technician' ? 'My tasks' : 'My complaints'

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {role === 'admin'
            ? 'Search, filter and manage every maintenance request.'
            : role === 'technician'
              ? 'Complaints assigned to you.'
              : 'All maintenance requests you have submitted.'}
        </p>
      </div>
      <ComplaintFilters filters={filters} onChange={onFilterChange} />
      <ComplaintTable
        complaints={list.items}
        loading={loading}
        page={page}
        totalPages={list.totalPages}
        onPage={setPage}
        showResident={role === 'admin'}
        showTechnician={role === 'admin'}
        detailBase={`${base}/complaints`}
      />
    </div>
  )
}
