---
name: verify-workflows
description: Checklist for verifying FixFlow changes — build, lint, backend health, seeded-data smoke tests and role workflow checks. Use before marking any feature complete.
---

# Verifying FixFlow changes

## Fast checks

```bash
cd frontend && npm run build        # must pass
cd frontend && npx oxlint src       # warnings ok, errors not
cd server && node -e "require('./app')"  # syntax check
curl -s http://localhost:5001/api/health   # database: connected
```

## Seeded smoke test (curl, cookie auth)

```bash
# login (note the x-requested-with header — CSRF)
curl -c /tmp/ff.txt -X POST http://localhost:5001/api/auth/login \
  -H 'Content-Type: application/json' -H 'x-requested-with: FixFlow' \
  -d '{"email":"admin@fixflow.demo","password":"FixFlow@Demo1"}'

curl -b /tmp/ff.txt http://localhost:5001/api/auth/me
curl -b /tmp/ff.txt "http://localhost:5001/api/complaints?limit=5"
curl -b /tmp/ff.txt http://localhost:5001/api/admin/dashboard
curl -b /tmp/ff.txt http://localhost:5001/api/admin/analytics
```

Repeat with `resident@fixflow.demo` and `technician@fixflow.demo`.

## Workflow spot-checks

1. Resident creates complaint (multipart POST `/api/complaints`) → appears in resident list.
2. Admin assigns technician (`PATCH /:id/assign {technicianId}`) → status `Assigned`, notification created.
3. Technician accepts (`PATCH /technician/tasks/:id/accept`) → `Accepted`.
4. Technician status → `In Progress`, then `Resolved` with `{status, note}` — note is required.
5. Resident reopens within 7 days (`PATCH /:id/reopen {reason}`) → `Reopened`.
6. Invalid transitions must return 4xx with a clear `message`, never 500.

## UI verification

Headless Chrome screenshots live in `docs/screenshots/` — regenerate with the playwright-core script pattern used previously (set `fixflow_token` cookie on `localhost`, visit each role's routes). Confirm dashboards show real counts, not zeros or error toasts.
