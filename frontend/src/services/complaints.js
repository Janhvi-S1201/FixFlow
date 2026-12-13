import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

const buildQuery = (params = {}) => {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.append(k, v)
  })
  return q.toString()
}

export const complaintService = {
  async list(params = {}) {
    const res = await api.get(`/complaints?${buildQuery(params)}`)
    return unwrap(res)
  },

  async getById(id) {
    const res = await api.get(`/complaints/${id}`)
    return unwrap(res)
  },

  async create(formData) {
    const res = await api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrap(res)
  },

  async update(id, payload) {
    const res = await api.put(`/complaints/${id}`, payload)
    return unwrap(res)
  },

  async remove(id) {
    const res = await api.delete(`/complaints/${id}`)
    return unwrap(res)
  },

  async assign(id, technicianId) {
    const res = await api.patch(`/complaints/${id}/assign`, { technicianId })
    return unwrap(res)
  },

  // status transitions are enforced by the backend; `note` is required
  // for rejection reasons and resolution notes.
  async updateStatus(id, status, note) {
    const res = await api.patch(`/complaints/${id}/status`, { status, note })
    return unwrap(res)
  },

  async addWorkNote(id, note) {
    const res = await api.patch(`/complaints/${id}/status`, { note })
    return unwrap(res)
  },

  async reopen(id, reason) {
    const res = await api.patch(`/complaints/${id}/reopen`, { reason })
    return unwrap(res)
  },

  async activity(id) {
    const res = await api.get(`/complaints/${id}/activity`)
    return unwrap(res)
  },

  async feedback(id, payload) {
    const res = await api.post(`/complaints/${id}/feedback`, payload)
    return unwrap(res)
  },
}
