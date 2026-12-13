import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Star,
  Trash2,
  User,
  Wrench,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { complaintService } from '../services/complaints'
import { adminService } from '../services/admin'
import { technicianService } from '../services/technician'
import { StatusBadge, PriorityBadge } from '../components/Badges'
import ComplaintTimeline from '../components/ComplaintTimeline'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import { PRIORITIES } from '../constants'

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

function InfoRow({ label, children }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <div className="mt-0.5 text-sm text-slate-800">{children}</div>
    </div>
  )
}

export default function ComplaintDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const role = user?.role

  const [complaint, setComplaint] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)

  const [techs, setTechs] = useState([])
  const [assignTo, setAssignTo] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [showReject, setShowReject] = useState(false)
  const [note, setNote] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [reopenReason, setReopenReason] = useState('')
  const [showReopen, setShowReopen] = useState(false)
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' })
  const [feedbackSent, setFeedbackSent] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, a] = await Promise.allSettled([
        complaintService.getById(id),
        complaintService.activity(id),
      ])
      if (c.status === 'fulfilled') setComplaint(c.value?.complaint || null)
      else toast.error(c.reason?.message || 'Failed to load complaint')
      if (a.status === 'fulfilled') {
        setActivity(a.value?.activity || [])
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (role === 'admin') {
      adminService
        .technicians()
        .then((d) => setTechs(d?.technicians || []))
        .catch(() => setTechs([]))
    }
  }, [role])

  const refresh = load

  const run = async (fn, successMsg) => {
    setActionLoading(true)
    try {
      await fn()
      if (successMsg) toast.success(successMsg)
      setNote('')
      await refresh()
      return true
    } catch (err) {
      toast.error(err.message || 'Action failed')
      return false
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!complaint) {
    return (
      <div className="rounded-xl bg-white p-10 text-center shadow-sm">
        <p className="text-slate-500">Complaint not found or you don't have access.</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          Go back
        </button>
      </div>
    )
  }

  const c = complaint
  const loc = c.location || {}
  const reporter = typeof c.reportedBy === 'object' ? c.reportedBy : null
  const assignee = typeof c.assignedTo === 'object' ? c.assignedTo : null

  const isAdmin = role === 'admin'
  const isAssignedTech = role === 'technician' && assignee?._id === user?._id
  const canReopen = role === 'resident' && c.status === 'Resolved' && !showReopen
  const canFeedback =
    role === 'resident' && c.status === 'Resolved' && !feedbackSent && !c.feedback?.rating
  const canDelete = role === 'resident' && c.status === 'Pending'

  const submitFeedback = () =>
    run(async () => {
      await complaintService.feedback(id, {
        rating: feedback.rating,
        comment: feedback.comment.slice(0, 500),
      })
      setFeedbackSent(true)
    }, 'Thank you for your feedback!')

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{c.title}</h1>
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-4 w-4" />
                  {loc.building} · Floor {loc.floor} · Room {loc.room}
                </p>
              </div>
              <div className="flex gap-2">
                <StatusBadge status={c.status} />
                <PriorityBadge priority={c.priority} />
              </div>
            </div>

            {c.imageUrl && (
              <img
                src={c.imageUrl}
                alt="Complaint evidence"
                className="mt-4 max-h-72 w-full rounded-lg object-cover"
              />
            )}

            <div className="mt-5">
              <h2 className="text-sm font-semibold text-slate-900">Description</h2>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{c.description}</p>
            </div>

            {c.dueAt && c.status !== 'Resolved' && (
              <p className="mt-3 text-xs text-slate-400">
                Due by {new Date(c.dueAt).toLocaleDateString()}
              </p>
            )}

            {c.resolutionNotes && (
              <div className="mt-5 rounded-lg bg-emerald-50 p-4">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> Resolution notes
                </h2>
                <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-700">
                  {c.resolutionNotes}
                </p>
                {c.resolvedAt && (
                  <p className="mt-1 text-xs text-emerald-600">
                    Resolved {new Date(c.resolvedAt).toLocaleString()}
                  </p>
                )}
              </div>
            )}

            {c.rejectionReason && (
              <div className="mt-5 rounded-lg bg-red-50 p-4">
                <h2 className="text-sm font-semibold text-red-800">Rejection reason</h2>
                <p className="mt-1 text-sm text-red-700">{c.rejectionReason}</p>
              </div>
            )}
          </div>

          {/* Resident actions */}
          {role === 'resident' && (
            <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
              <h2 className="font-semibold text-slate-900">Actions</h2>

              {canReopen && (
                <button
                  onClick={() => setShowReopen(true)}
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Reopen complaint
                </button>
              )}

              {showReopen && (
                <div className="space-y-3 rounded-lg border border-orange-200 bg-orange-50 p-4">
                  <label className={labelCls}>Reason for reopening</label>
                  <textarea
                    className={`${inputCls} min-h-20`}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="The issue is still present because…"
                  />
                  <div className="flex gap-3">
                    <button
                      disabled={actionLoading || reopenReason.trim().length < 5}
                      onClick={() =>
                        run(async () => {
                          await complaintService.reopen(id, reopenReason.trim())
                          setShowReopen(false)
                          setReopenReason('')
                        }, 'Complaint reopened')
                      }
                      className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                    >
                      Confirm reopen
                    </button>
                    <button
                      onClick={() => setShowReopen(false)}
                      className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {canFeedback && (
                <div className="space-y-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-4">
                  <h3 className="text-sm font-semibold text-slate-900">Rate this resolution</h3>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setFeedback({ ...feedback, rating: s })}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            s <= feedback.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    className={inputCls}
                    rows={2}
                    maxLength={500}
                    value={feedback.comment}
                    onChange={(e) => setFeedback({ ...feedback, comment: e.target.value })}
                    placeholder="Optional feedback…"
                  />
                  <button
                    disabled={actionLoading || feedback.rating === 0}
                    onClick={submitFeedback}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    Submit feedback
                  </button>
                </div>
              )}
              {c.feedback?.rating && (
                <p className="text-sm text-slate-500">
                  You rated this resolution{' '}
                  <span className="font-medium text-amber-500">
                    {'★'.repeat(c.feedback.rating)}
                    {'☆'.repeat(5 - c.feedback.rating)}
                  </span>
                  {c.feedback.comment ? ` — “${c.feedback.comment}”` : ''}
                </p>
              )}

              {canDelete && (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" /> Delete complaint
                </button>
              )}
            </div>
          )}

          {/* Admin actions */}
          {isAdmin && (
            <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
              <h2 className="font-semibold text-slate-900">Management</h2>

              <div>
                <label className={labelCls}>Priority</label>
                <select
                  className={inputCls}
                  value={c.priority}
                  disabled={actionLoading || c.status === 'Resolved'}
                  onChange={(e) =>
                    run(
                      () => adminService.setPriority(id, e.target.value),
                      'Priority updated'
                    )
                  }
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                {c.status === 'Resolved' && (
                  <p className="mt-1 text-xs text-slate-400">Resolved complaints keep their priority.</p>
                )}
              </div>

              {c.status === 'Rejected' && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm text-amber-800">
                    This task was rejected by the technician. Review it and return it to the
                    pending queue, or reassign it below.
                  </p>
                  <button
                    disabled={actionLoading}
                    onClick={() =>
                      run(
                        () => complaintService.updateStatus(id, 'Pending', 'Returned to pending queue by admin'),
                        'Complaint returned to pending'
                      )
                    }
                    className="mt-3 rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    Return to pending
                  </button>
                </div>
              )}

              <div>
                <label className={labelCls}>
                  {assignee ? 'Reassign technician' : 'Assign technician'}
                </label>
                <div className="flex gap-2">
                  <select
                    className={inputCls}
                    value={assignTo}
                    onChange={(e) => setAssignTo(e.target.value)}
                  >
                    <option value="">Select technician…</option>
                    {techs.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.name} ({t.openTasks ?? 0} open / {t.resolvedTasks ?? 0} resolved)
                      </option>
                    ))}
                  </select>
                  <button
                    disabled={actionLoading || !assignTo}
                    onClick={() =>
                      run(async () => {
                        await complaintService.assign(id, assignTo)
                        setAssignTo('')
                      }, 'Technician assigned')
                    }
                    className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {assignee ? 'Reassign' : 'Assign'}
                  </button>
                </div>
                {techs.length === 0 && (
                  <p className="mt-1 text-xs text-slate-400">
                    No active technicians found — add one under Technicians.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Technician actions */}
          {role === 'technician' && isAssignedTech && (
            <div className="space-y-4 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
              <h2 className="flex items-center gap-2 font-semibold text-slate-900">
                <Wrench className="h-4 w-4 text-indigo-600" /> Task actions
              </h2>

              {c.status === 'Assigned' && (
                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={actionLoading}
                    onClick={() => run(() => technicianService.accept(id), 'Task accepted')}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Accept task
                  </button>
                  <button
                    disabled={actionLoading}
                    onClick={() => setShowReject(true)}
                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-60"
                  >
                    Reject task
                  </button>
                </div>
              )}

              {['Accepted', 'In Progress'].includes(c.status) && (
                <div className="space-y-3">
                  <label className={labelCls}>Work progress / resolution notes</label>
                  <textarea
                    className={`${inputCls} min-h-24`}
                    maxLength={2000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a progress update or resolution notes…"
                  />
                  <div className="flex flex-wrap gap-3">
                    {c.status === 'Accepted' && (
                      <>
                        <button
                          disabled={actionLoading || !note.trim()}
                          onClick={() =>
                            run(
                              () => technicianService.updateStatus(id, { note: note.trim() }),
                              'Progress note added'
                            )
                          }
                          className="rounded-lg bg-slate-600 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
                        >
                          Add note
                        </button>
                        <button
                          disabled={actionLoading}
                          onClick={() =>
                            run(
                              () => technicianService.updateStatus(id, { status: 'In Progress' }),
                              'Marked in progress'
                            )
                          }
                          className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                        >
                          Start work
                        </button>
                      </>
                    )}
                    {c.status === 'In Progress' && (
                      <button
                        disabled={actionLoading || !note.trim()}
                        onClick={() =>
                          run(
                            () =>
                              technicianService.updateStatus(id, {
                                status: 'Resolved',
                                note: note.trim(),
                              }),
                            'Task resolved'
                          )
                        }
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        Mark resolved
                      </button>
                    )}
                  </div>
                  {c.status === 'In Progress' && !note.trim() && (
                    <p className="text-xs text-slate-400">
                      Resolution notes are required to mark this task resolved.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Activity timeline */}
          <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
            <h2 className="mb-4 font-semibold text-slate-900">Activity history</h2>
            <ComplaintTimeline logs={activity} loading={false} />
          </div>
        </div>

        {/* Details sidebar */}
        <div className="space-y-6">
          <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200/60">
            <h2 className="mb-4 font-semibold text-slate-900">Details</h2>
            <div className="space-y-4">
              <InfoRow label="Category">{c.category}</InfoRow>
              <InfoRow label="Reported by">
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4 text-slate-400" />
                  {reporter?.name || 'Resident'}
                </span>
              </InfoRow>
              <InfoRow label="Assigned to">
                {assignee?.name || 'Unassigned'}
              </InfoRow>
              <InfoRow label="Reopened">{c.reopenCount || 0} time{(c.reopenCount || 0) === 1 ? '' : 's'}</InfoRow>
              <InfoRow label="Created">
                {c.createdAt ? new Date(c.createdAt).toLocaleString() : '—'}
              </InfoRow>
              <InfoRow label="Updated">
                {c.updatedAt ? new Date(c.updatedAt).toLocaleString() : '—'}
              </InfoRow>
              {c.resolvedAt && (
                <InfoRow label="Resolved at">{new Date(c.resolvedAt).toLocaleString()}</InfoRow>
              )}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete complaint?"
        message="This will remove the complaint from active lists. This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={actionLoading}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          const ok = await run(() => complaintService.remove(id))
          if (ok) {
            setConfirmDelete(false)
            navigate('/resident/complaints')
          }
        }}
      />

      {/* Reject task modal (reason required by backend) */}
      {showReject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setShowReject(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900">Reject this task?</h3>
            <p className="mt-1 text-sm text-slate-500">
              A reason is required — the admin will see it.
            </p>
            <textarea
              className={`${inputCls} mt-3 min-h-24`}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Why can't you take this task?"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                onClick={() => setShowReject(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading || rejectReason.trim().length < 5}
                onClick={async () => {
                  const ok = await run(
                    () => technicianService.reject(id, rejectReason.trim()),
                    'Task rejected'
                  )
                  if (ok) {
                    setShowReject(false)
                    setRejectReason('')
                  }
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                Reject task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
