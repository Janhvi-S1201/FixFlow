import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '../services/auth'

const AuthContext = createContext(null)

const readCachedUser = () => {
  try {
    return JSON.parse(localStorage.getItem('fixflow_user'))
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readCachedUser)
  const [loading, setLoading] = useState(true)

  // The session lives in an HttpOnly cookie, so /auth/me is the source of truth.
  useEffect(() => {
    authService
      .me()
      .then((data) => {
        const u = data?.user || data
        setUser(u || null)
        if (u) localStorage.setItem('fixflow_user', JSON.stringify(u))
        else localStorage.removeItem('fixflow_user')
      })
      .catch(() => {
        setUser(null)
        localStorage.removeItem('fixflow_user')
      })
      .finally(() => setLoading(false))
  }, [])

  const persist = useCallback((data) => {
    const u = data?.user || data
    if (u) {
      localStorage.setItem('fixflow_user', JSON.stringify(u))
      setUser(u)
    }
    return u
  }, [])

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials)
      return persist(data)
    },
    [persist]
  )

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload)
      return persist(data)
    },
    [persist]
  )

  const logout = useCallback(async () => {
    await authService.logout()
    localStorage.removeItem('fixflow_user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
