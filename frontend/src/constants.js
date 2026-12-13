export const CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Cleaning',
  'Furniture',
  'Internet',
  'Water Supply',
  'Air Conditioning',
  'Other',
]

export const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

export const STATUSES = [
  'Pending',
  'Assigned',
  'Accepted',
  'In Progress',
  'Resolved',
  'Reopened',
  'Rejected',
]

export const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-800',
  Assigned: 'bg-blue-100 text-blue-800',
  Accepted: 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-cyan-100 text-cyan-800',
  Resolved: 'bg-emerald-100 text-emerald-800',
  Reopened: 'bg-orange-100 text-orange-800',
  Rejected: 'bg-red-100 text-red-800',
}

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700',
  Medium: 'bg-sky-100 text-sky-800',
  High: 'bg-orange-100 text-orange-800',
  Urgent: 'bg-red-100 text-red-800',
}

export const DEMO_ACCOUNTS = [
  { role: 'Administrator', email: 'admin@fixflow.demo', password: 'FixFlow@Demo1', hint: 'Full management access' },
  { role: 'Resident', email: 'resident@fixflow.demo', password: 'FixFlow@Demo1', hint: 'Submit & track complaints' },
  { role: 'Technician', email: 'technician@fixflow.demo', password: 'FixFlow@Demo1', hint: 'Manage assigned tasks' },
]
