import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// The backend's CSRF middleware requires this custom header on every mutation.
api.interceptors.request.use((config) => {
  config.headers['x-requested-with'] = 'FixFlow'
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Something went wrong'
    // Expired/invalid session on a protected call — send user to login.
    const url = error.config?.url || ''
    if (
      error.response?.status === 401 &&
      !url.startsWith('/auth') &&
      !window.location.pathname.startsWith('/login')
    ) {
      localStorage.removeItem('fixflow_user')
      window.location.href = '/login'
    }
    return Promise.reject({ ...error, message })
  }
)

export default api
