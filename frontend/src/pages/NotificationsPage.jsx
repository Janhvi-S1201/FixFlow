import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Bell, CheckCheck } from 'lucide-react'
import { notificationService } from '../services/notifications'
import { normalizeList } from '../utils'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

export default function NotificationsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await notificationService.list()
      setItems(normalizeList(data).items)
    } catch (err) {
      toast.error(err.message || 'Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (n) => {
    if (n.isRead) return
    try {
      await notificationService.markRead(n._id)
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)))
    } catch {
      // ignore
    }
  }

  const markAll = async () => {
    try {
      await notificationService.markAllRead()
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })))
      toast.success('All notifications marked as read')
    } catch (err) {
      toast.error(err.message || 'Failed to mark all as read')
    }
  }

  const unread = items.filter((n) => !n.isRead).length

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unread > 0 ? `${unread} unread` : 'You are all caught up'}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={markAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-indigo-600 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState title="No notifications" message="Status updates and assignments will appear here." />
      ) : (
        <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200/60">
          {items.map((n) => (
            <button
              key={n._id}
              onClick={() => markRead(n)}
              className={`flex w-full items-start gap-3 border-b border-slate-100 px-5 py-4 text-left last:border-0 hover:bg-slate-50 ${
                n.isRead ? 'opacity-70' : 'bg-indigo-50/40'
              }`}
            >
              <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${n.isRead ? 'bg-slate-100' : 'bg-indigo-100'}`}>
                <Bell className={`h-4 w-4 ${n.isRead ? 'text-slate-400' : 'text-indigo-600'}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-800">{n.message}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  {n.type ? ` · ${n.type}` : ''}
                </p>
              </div>
              {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
