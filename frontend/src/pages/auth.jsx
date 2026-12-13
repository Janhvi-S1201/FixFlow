import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Zap } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { DEMO_ACCOUNTS } from '../constants'
import LoadingSpinner from '../components/LoadingSpinner'

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <div className="hidden flex-1 items-center justify-center bg-indigo-700 p-12 lg:flex">
        <div className="max-w-md text-white">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
              <Zap className="h-5 w-5" />
            </div>
            <span className="text-2xl font-bold">FixFlow</span>
          </div>
          <h2 className="mt-8 text-3xl font-bold leading-tight">
            Maintenance requests, finally under control.
          </h2>
          <p className="mt-3 text-indigo-100">
            Report issues, assign technicians and track every resolution — all in one place.
          </p>
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900">FixFlow</span>
          </div>
          <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200/60">
            <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
        </div>
      </div>
    </div>
  )
}

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const labelCls = 'mb-1 block text-sm font-medium text-slate-700'

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.email) errs.email = 'Email is required'
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email'
    if (!form.password) errs.password = 'Password is required'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      const user = await login(form)
      toast.success(`Welcome back, ${user?.name || 'there'}!`)
      const dest = location.state?.from?.pathname || `/${user?.role || 'resident'}/dashboard`
      navigate(dest, { replace: true })
    } catch (err) {
      toast.error(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      title="Sign in to FixFlow"
      subtitle="Manage maintenance requests in one place."
      footer={
        <>
          New to FixFlow?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Email</label>
          <input
            type="email"
            className={inputCls}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
        </div>
        <div>
          <label className={labelCls}>Password</label>
          <input
            type="password"
            className={inputCls}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading && <LoadingSpinner size="sm" />}
          Sign in
        </button>
      </form>

      <div className="mt-6">
        <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">
          Demo accounts
        </p>
        <div className="grid gap-2">
          {DEMO_ACCOUNTS.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => {
                setForm({ email: d.email, password: d.password })
              }}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-indigo-300 hover:bg-indigo-50/50"
            >
              <span>
                <span className="font-medium text-slate-800">{d.role}</span>
                <span className="block text-xs text-slate-500">{d.hint}</span>
              </span>
              <span className="text-xs font-medium text-indigo-600">Use</span>
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  )
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Name is required'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email'
    if (form.phone && !/^[+\d][\d\s-]{6,}$/.test(form.phone)) errs.phone = 'Enter a valid phone number'
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters'
    if (form.password !== form.confirm) errs.confirm = 'Passwords do not match'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      toast.success('Account created! Welcome to FixFlow.')
      navigate(`/${user?.role || 'resident'}/dashboard`, { replace: true })
    } catch (err) {
      toast.error(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const field = (key, label, props = {}) => (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        className={inputCls}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        {...props}
      />
      {errors[key] && <p className="mt-1 text-xs text-red-600">{errors[key]}</p>}
    </div>
  )

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join FixFlow as a resident to start reporting issues."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {field('name', 'Full name', { placeholder: 'Jane Doe', autoComplete: 'name' })}
        {field('email', 'Email', { type: 'email', placeholder: 'you@example.com', autoComplete: 'email' })}
        {field('phone', 'Phone (optional)', { type: 'tel', placeholder: '+1 555 000 0000', autoComplete: 'tel' })}
        {field('password', 'Password', { type: 'password', placeholder: 'Min. 8 characters', autoComplete: 'new-password' })}
        {field('confirm', 'Confirm password', { type: 'password', placeholder: 'Repeat password', autoComplete: 'new-password' })}
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading && <LoadingSpinner size="sm" />}
          Create account
        </button>
      </form>
    </AuthShell>
  )
}
