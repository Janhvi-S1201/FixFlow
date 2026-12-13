import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

const qs = (params = {}) => {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.append(k, v)
  })
  return q.toString()
}

export const adminService = {
  async dashboard() {
    const res = await api.get('/admin/dashboard')
    return unwrap(res)
  },

  async technicians(params = {}) {
    const res = await api.get(`/admin/technicians?${qs(params)}`)
    return unwrap(res)
  },

  async residents(params = {}) {
    const res = await api.get(`/admin/residents?${qs(params)}`)
    return unwrap(res)
  },

  async analytics() {
    const res = await api.get('/admin/analytics')
    return unwrap(res)
  },

  async setPriority(id, priority) {
    const res = await api.patch(`/admin/complaints/${id}/priority`, { priority })
    return unwrap(res)
  },
}
