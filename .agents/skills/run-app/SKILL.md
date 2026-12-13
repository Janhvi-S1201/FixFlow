---
name: run-app
description: How to run the FixFlow frontend and backend locally, including MongoDB replica-set requirement, ports, env vars and demo accounts. Use when starting, debugging or demonstrating the app.
---

# Running FixFlow locally

## Services and ports

| Service | Command | URL |
|---|---|---|
| Backend API | `cd server && npm run dev` | http://localhost:5001 (`/api/health`) |
| Frontend SPA | `cd frontend && npm run dev` | http://localhost:5173 |
| MongoDB | `mongod --config /opt/homebrew/etc/mongod.conf` | mongodb://localhost:27017 |

## Critical: MongoDB must be a replica set

`services/complaintService.js` wraps every write in `mongoose.connection.transaction()`.
A standalone `mongod` fails with "Transaction numbers are only allowed on a replica set member or mongos".

Local setup (already done on this machine):
- `/opt/homebrew/etc/mongod.conf` contains `replication: { replSetName: rs0 }`
- Replica set initiated once via `replSetInitiate`
- `server/.env` uses `MONGODB_URI=mongodb://localhost:27017/fixflow?replicaSet=rs0`

MongoDB Atlas needs nothing — it is always a replica set.

## Environment files

- `server/.env` — `MONGODB_URI`, `JWT_SECRET` (≥32 chars), `PORT=5001`, `CLIENT_ORIGINS=http://localhost:5173`
- `frontend/.env` — `VITE_API_URL=http://localhost:5001/api`

## Auth model (important)

- HttpOnly cookie `fixflow_token` — **no Bearer tokens, no localStorage token**
- Frontend axios uses `withCredentials: true` and sends `x-requested-with: FixFlow` on every request (CSRF middleware rejects mutations without it)
- Session bootstrap: `GET /api/auth/me`

## Demo accounts (password `FixFlow@Demo1`)

- admin@fixflow.demo — administrator
- resident@fixflow.demo — resident
- technician@fixflow.demo — technician

Seed with `cd server && npm run seed` (idempotent).
