import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

export const notificationService = {
  async list() {
    const res = await api.get('/notifications')
    return unwrap(res)
  },

  async markRead(id) {
    const res = await api.patch(`/notifications/${id}/read`)
    return unwrap(res)
  },

  async markAllRead() {
    const res = await api.patch('/notifications/read-all')
    return unwrap(res)
  },
}
