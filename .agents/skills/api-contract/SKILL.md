---
name: api-contract
description: FixFlow backend API contract — response envelopes, list shapes, status transitions, payload field names. Use when adding or changing any frontend API call or backend endpoint.
---

# FixFlow API contract

Base URL: `VITE_API_URL` (default `http://localhost:5001/api`). All responses use `{ success, message, data }`.

## Envelope shapes (already normalised by `frontend/src/utils.js` → `normalizeList`)

- Lists: `data = { items: [...], pagination: { page, limit, total, totalPages } }`
- Single complaint: `data = { complaint }`
- Activity: `data = { activity: [...] }` (entries have `action`, `note`, `previousValue`, `newValue`, populated `performedBy{name,role}`)
- Notifications: `data = { items, unreadCount, pagination }`
- Auth (`login`/`register`/`me`): `data = { user }` — no token in body; session is the cookie
- Admin dashboard: `data = { stats: { total, byStatus: {Pending: n, ...}, overdue }, recent: [...], workload: [{...user, openTasks, resolvedTasks}] }`
- Admin analytics: `data = { byStatus/byCategory/byPriority: [{label,count}], monthly: [{month,count}], resolution: {resolved, averageResolutionHours, averageRating}, workload: [{name, openTasks, resolvedTasks}] }`
- Admin technicians: `data = { technicians: [...] }` — NOT paginated (workload array)
- Technician dashboard: `data = { stats: {assigned, pending, active, completed, overdue}, openTasks: [...] }`

## Field names that commonly trip people up

- Status changes take `{ status, note }` — the key is `note`, NOT `notes`/`notes`. `note` is required for `Rejected` (reason) and `Resolved` (resolution notes).
- Work-note-only update: `PATCH /api/complaints/:id/status` with body `{ note }` (no status).
- List filters: `status, category, priority, search, sort` (`newest|oldest|priority|due`), `from`/`to` (YYYY-MM-DD), `page`, `limit` (max 50), `overdue=true`, `assignedTo` (admin only).
- Complaint create is `multipart/form-data`: fields `title, description, category, priority, building, floor, room` + optional file field `image` (JPEG/PNG/WebP ≤5MB).
- `PUT /complaints/:id` takes JSON (no file upload) and only works while status is `Pending`.

## Enforced status transitions (`server/services/complaintService.js` → TRANSITIONS)

| Target | Who | From |
|---|---|---|
| Accepted | technician | Assigned |
| Rejected | technician | Assigned (reason required) |
| In Progress | technician | Accepted |
| Resolved | technician | In Progress (notes required) |
| Pending | admin | Rejected (review) |

Other rules: assign allowed from Pending/Reopened/Assigned/Accepted/In Progress; reopen only Resolved, within 7 days, max 3 reopens; feedback only on Resolved, once; priority change blocked on Resolved; residents/technicians see 404 (not 403) for invisible complaints.
