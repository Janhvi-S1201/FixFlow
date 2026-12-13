import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  BarChart3,
  ClipboardList,
  Search,
  ShieldCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react'

const FEATURES = [
  { icon: ClipboardList, title: 'Smart complaint tracking', text: 'Residents report issues with photos, category and priority — no more lost WhatsApp messages.' },
  { icon: Users, title: 'Role-based workflows', text: 'Dedicated dashboards for residents, admins and technicians with the right permissions.' },
  { icon: Wrench, title: 'Technician assignment', text: 'Admins assign and reassign tasks; technicians accept, update and resolve them.' },
  { icon: BarChart3, title: 'Live analytics', text: 'Status trends, category distribution and technician workload at a glance.' },
  { icon: Bell, title: 'Real-time notifications', text: 'Everyone stays informed when statuses change, tasks are assigned or resolved.' },
  { icon: ShieldCheck, title: 'Secure by design', text: 'JWT authentication, hashed passwords and strict role-based access control.' },
]

const STEPS = [
  { n: '1', title: 'Report', text: 'Resident submits a complaint with location, category, priority and photo evidence.' },
  { n: '2', title: 'Assign', text: 'Admin reviews the queue and assigns the task to the right technician.' },
  { n: '3', title: 'Resolve', text: 'Technician accepts, updates progress and marks the issue resolved.' },
  { n: '4', title: 'Confirm', text: 'Resident tracks every step, reopens if needed and rates the resolution.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Zap className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-bold text-slate-900">FixFlow</span>
          </div>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-indigo-600">Features</a>
            <a href="#how" className="hover:text-indigo-600">How it works</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Zap className="h-3.5 w-3.5" /> Maintenance, finally organised
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            One platform for every maintenance request
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            FixFlow connects residents, administrators and technicians in a single
            workflow — from complaint to resolution, with full visibility at every step.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
            >
              Try a demo account
            </Link>
          </div>
        </div>

        {/* Mock dashboard preview */}
        <div className="mx-auto mt-14 max-w-4xl">
          <div className="rounded-2xl bg-slate-900 p-2 shadow-2xl">
            <div className="rounded-xl bg-slate-100 p-6">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-red-400" />
                <span className="h-3 w-3 rounded-full bg-amber-400" />
                <span className="h-3 w-3 rounded-full bg-emerald-400" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Total', '128'],
                  ['Pending', '23'],
                  ['In Progress', '14'],
                  ['Resolved', '91'],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-lg bg-white p-3 text-center shadow-sm">
                    <p className="text-xs text-slate-500">{l}</p>
                    <p className="text-xl font-bold text-slate-900">{v}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-2">
                {[
                  ['Plumbing', 'In Progress', 'bg-cyan-100 text-cyan-800'],
                  ['Electrical', 'Assigned', 'bg-blue-100 text-blue-800'],
                  ['AC Repair', 'Resolved', 'bg-emerald-100 text-emerald-800'],
                ].map(([t, s, cls]) => (
                  <div key={t} className="flex items-center justify-between rounded-lg bg-white px-4 py-3 shadow-sm">
                    <span className="text-sm font-medium text-slate-800">{t}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-slate-900">Everything maintenance needs</h2>
            <p className="mt-3 text-slate-600">
              Built for hostels, PGs, apartments and facilities teams.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50">
                  <Icon className="h-5 w-5 text-indigo-600" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold text-slate-900">How it works</h2>
            <p className="mt-3 text-slate-600">From broken tap to confirmed fix in four steps.</p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ n, title, text }) => (
              <div key={n} className="relative rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200/60">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
                  {n}
                </span>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-indigo-600 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-white">Ready to streamline maintenance?</h2>
          <p className="mt-3 text-indigo-100">
            Sign up as a resident or explore the demo accounts to see all three roles.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              Register now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="rounded-lg px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-indigo-500"
            >
              View demo accounts
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600">
              <Zap className="h-3 w-3 text-white" />
            </div>
            <span className="font-semibold text-slate-700">FixFlow</span>
          </div>
          <p>Smart Maintenance Request & Resolution Management System</p>
          <div className="flex items-center gap-1 text-slate-400">
            <Search className="h-3.5 w-3.5" /> Built with React, Vite & Tailwind
          </div>
        </div>
      </footer>
    </div>
  )
}
