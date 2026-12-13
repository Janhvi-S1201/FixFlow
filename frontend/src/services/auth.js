import api from './api'

const unwrap = (res) => res.data?.data ?? res.data

export const authService = {
  async login(credentials) {
    const res = await api.post('/auth/login', credentials)
    return unwrap(res)
  },

  async register(payload) {
    const res = await api.post('/auth/register', payload)
    return unwrap(res)
  },

  async me() {
    const res = await api.get('/auth/me')
    return unwrap(res)
  },

  async logout() {
    try {
      await api.post('/auth/logout')
    } catch {
      // best-effort; local session is cleared regardless
    }
  },
}
