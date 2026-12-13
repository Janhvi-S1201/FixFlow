# FixFlow — agent notes

MERN app: `frontend/` (React+Vite+Tailwind) + `server/` (Express+Mongoose). See README.md for full docs.

## Commands

- Frontend dev: `cd frontend && npm run dev` → http://localhost:5173
- Backend dev: `cd server && npm run dev` → http://localhost:5001 (`/api/health`)
- Frontend build: `cd frontend && npm run build`
- Lint: `cd frontend && npx oxlint src`
- Seed demo data: `cd server && npm run seed` (idempotent)
- Backend tests: `cd server && npm test` (needs mongod binary download; may be slow)

## Non-obvious rules

- Auth is an HttpOnly cookie (`fixflow_token`) + CSRF header `x-requested-with: FixFlow` on mutations. No Bearer tokens.
- MongoDB must be a replica set for transactions — local uses `rs0`, URI has `?replicaSet=rs0`.
- API envelopes: lists `{items, pagination}`, singles `{complaint}`/`{user}`/`{activity}` — see `.agents/skills/api-contract`.
- Status transitions are enforced server-side; UI must not offer invalid ones — see `server/services/complaintService.js` TRANSITIONS.
- Demo accounts: `*@fixflow.demo` / `FixFlow@Demo1`.
