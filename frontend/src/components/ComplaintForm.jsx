import { useState } from 'react'
import toast from 'react-hot-toast'
import { CATEGORIES, PRIORITIES } from '../constants'
import LoadingSpinner from './LoadingSpinner'

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'
const errorCls = 'mt-1 text-xs text-red-600'

export default function ComplaintForm({ initial, onSubmit, submitLabel = 'Submit complaint', submitting }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    category: initial?.category || '',
    priority: initial?.priority || 'Medium',
    building: initial?.location?.building || '',
    floor: initial?.location?.floor || '',
    room: initial?.location?.room || '',
  })
  const [image, setImage] = useState(null)
  const [errors, setErrors] = useState({})

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const validate = () => {
    const e = {}
    if (!form.title.trim()) e.title = 'Title is required'
    else if (form.title.trim().length < 5) e.title = 'Title must be at least 5 characters'
    else if (form.title.length > 120) e.title = 'Title must be under 120 characters'
    if (!form.description.trim()) e.description = 'Description is required'
    else if (form.description.trim().length < 20) e.description = 'Description must be at least 20 characters'
    else if (form.description.length > 2000) e.description = 'Description must be under 2000 characters'
    if (!form.category) e.category = 'Select a category'
    if (!form.building.trim()) e.building = 'Building is required'
    if (!form.floor.trim()) e.floor = 'Floor is required'
    if (!form.room.trim()) e.room = 'Room number is required'
    if (image) {
      const okTypes = ['image/jpeg', 'image/png', 'image/webp']
      if (!okTypes.includes(image.type)) e.image = 'Only JPEG, PNG or WebP images are allowed'
      else if (image.size > 5 * 1024 * 1024) e.image = 'Image must be under 5 MB'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    if (!validate()) {
      toast.error('Please fix the highlighted fields')
      return
    }
    const fd = new FormData()
    fd.append('title', form.title.trim())
    fd.append('description', form.description.trim())
    fd.append('category', form.category)
    fd.append('priority', form.priority)
    fd.append('building', form.building.trim())
    fd.append('floor', form.floor.trim())
    fd.append('room', form.room.trim())
    if (image) fd.append('image', image)
    await onSubmit(fd)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
      <div>
        <label className={labelCls}>Title</label>
        <input className={inputCls} value={form.title} onChange={set('title')} placeholder="e.g. Leaking tap in bathroom" maxLength={120} />
        {errors.title && <p className={errorCls}>{errors.title}</p>}
      </div>

      <div>
        <label className={labelCls}>Description</label>
        <textarea
          className={`${inputCls} min-h-28`}
          value={form.description}
          onChange={set('description')}
          placeholder="Describe the issue in detail…"
          maxLength={2000}
        />
        {errors.description && <p className={errorCls}>{errors.description}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Category</label>
          <select className={inputCls} value={form.category} onChange={set('category')}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {errors.category && <p className={errorCls}>{errors.category}</p>}
        </div>
        <div>
          <label className={labelCls}>Priority</label>
          <select className={inputCls} value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelCls}>Building</label>
          <input className={inputCls} value={form.building} onChange={set('building')} placeholder="e.g. Tower A" />
          {errors.building && <p className={errorCls}>{errors.building}</p>}
        </div>
        <div>
          <label className={labelCls}>Floor</label>
          <input className={inputCls} value={form.floor} onChange={set('floor')} placeholder="e.g. 3" />
          {errors.floor && <p className={errorCls}>{errors.floor}</p>}
        </div>
        <div>
          <label className={labelCls}>Room</label>
          <input className={inputCls} value={form.room} onChange={set('room')} placeholder="e.g. 301" />
          {errors.room && <p className={errorCls}>{errors.room}</p>}
        </div>
      </div>

      <div>
        <label className={labelCls}>Evidence photo (optional, max 5 MB)</label>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setImage(e.target.files?.[0] || null)}
          className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
        />
        {errors.image && <p className={errorCls}>{errors.image}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting && <LoadingSpinner size="sm" />}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
