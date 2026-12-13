import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

export const technicianService = {
  async dashboard() {
    const res = await api.get('/technician/dashboard')
    return unwrap(res)
  },

  async tasks(params = {}) {
    const q = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') q.append(k, v)
    })
    const res = await api.get(`/technician/tasks?${q.toString()}`)
    return unwrap(res)
  },

  async accept(id) {
    const res = await api.patch(`/technician/tasks/${id}/accept`)
    return unwrap(res)
  },

  async reject(id, reason) {
    const res = await api.patch(`/technician/tasks/${id}/reject`, { reason })
    return unwrap(res)
  },

  async updateStatus(id, payload) {
    const res = await api.patch(`/technician/tasks/${id}/status`, payload)
    return unwrap(res)
  },
}
