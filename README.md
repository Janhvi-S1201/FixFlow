# FixFlow — Smart Maintenance Request & Resolution Management System

FixFlow is a full-stack MERN maintenance management platform for hostels, PGs, apartments and residential facilities. It replaces WhatsApp messages and paper registers with a structured complaint lifecycle: residents report issues, administrators triage and assign them to technicians, and technicians resolve them — with full status tracking, activity history, notifications and analytics.

## Features and functionality

### Three role-based experiences
- **Resident** — register/login, submit complaints with category, priority, location and optional photo evidence, track status, search and filter complaints, view activity history, reopen resolved complaints (within 7 days / 3 reopens), rate resolutions, delete pending complaints.
- **Administrator** — centralised dashboard with live stats, overdue alerts, Recharts analytics (status/category/priority distribution, monthly trends, resolution stats, technician workload), assign/reassign technicians, change priority, return rejected tasks to pending, manage technician and resident directories.
- **Technician** — personal dashboard with open tasks and overdue warnings, accept/reject assigned tasks (rejection requires a reason), add work notes, start work, and resolve tasks with mandatory resolution notes.

### Complaint lifecycle
`Pending → Assigned → Accepted → In Progress → Resolved`, plus `Resolved → Reopened`, `Assigned → Rejected`, `Rejected → Pending`, and reassignment at any active stage. Every transition is validated server-side and recorded in an append-only activity log.

### Platform capabilities
- JWT session auth via HttpOnly cookies with CSRF protection, Helmet headers, CORS allow-listing and login/register rate limiting.
- bcryptjs password hashing; public registration can only create resident accounts (no privilege escalation).
- Role-based access control enforced on every API route; technicians can only touch their own assigned tasks; residents only their own complaints (404 rather than 403 to avoid ID enumeration).
- Image uploads (JPEG/PNG/WebP, max 5 MB) via Multer with MIME + extension validation; Cloudinary support in production.
- In-app notifications for assignment, acceptance, rejection, status changes, resolution and reopening, with unread counts and mark-all-read.
- MongoDB aggregation-powered analytics; SLA-based due dates and overdue detection per priority.
- Responsive UI built with Tailwind CSS: landing page, split-screen auth with demo accounts, dashboards, filterable/paginated complaint tables, detail pages with activity timelines, notification centre and profile.

## Technologies used

| Layer | Stack |
|---|---|
| Frontend | React 19, Vite, JavaScript (ES6+), Tailwind CSS v4, React Router v7, Axios, React Context API, Recharts, Lucide React, React Hot Toast |
| Backend | Node.js, Express 5, JavaScript, REST APIs, JWT (jsonwebtoken), bcryptjs, express-validator, Multer, Mongoose 9 |
| Database | MongoDB Atlas (MongoDB), Mongoose ODM, transactions on replica sets |
| Security | Helmet, CORS credentials, HttpOnly cookies, CSRF custom-header check, express-rate-limit |
| Testing | Jest + Supertest + mongodb-memory-server |

## Application architecture

```
FixFlow/
├── frontend/                  # React + Vite SPA
│   └── src/
│       ├── services/          # Axios API modules (auth, complaints, admin, technician, notifications)
│       ├── context/           # AuthContext (cookie-session auth state)
│       ├── components/        # Layout, badges, tables, forms, timeline, dialogs (reusable UI)
│       ├── pages/             # Landing, auth, 3 dashboards, complaint pages, notifications, profile
│       └── constants.js       # Categories, priorities, statuses, demo accounts
└── server/                    # Express API
    ├── config/                # env.js, db.js (Mongoose connection)
    ├── controllers/           # auth, complaint, admin, technician, notification
    ├── middleware/            # auth, role, CSRF, error, upload, rate limit, validate
    ├── models/                # User, Complaint, ActivityLog, Notification
    ├── routes/                # REST route modules
    ├── services/              # complaintService (lifecycle/business rules), statsService, notificationService
    ├── validators/            # express-validator rule sets
    ├── utils/                 # generateToken, asyncHandler, query helpers, constants
    └── scripts/               # seed.js, checkDb.js, verifyAuth.js, verifyWorkflow.js
```

### Data model
- **User** — name, email (unique), hashed password, role (`resident`/`admin`/`technician`), phone, isActive.
- **Complaint** — title, description, category, priority, status, reportedBy → User, assignedTo → User, location {building, floor, room}, imageUrl, resolutionNotes, rejectionReason, resolvedAt, dueAt, reopenCount, feedback {rating, comment}, soft-delete `deletedAt`. Indexed on status, priority, reportedBy, assignedTo, createdAt.
- **ActivityLog** — complaintId, performedBy, action, previousValue, newValue, note (append-only).
- **Notification** — userId, complaintId, message, type, isRead.

### API surface (all under `/api`)
- Auth: `POST /auth/register|login|logout`, `GET /auth/me`
- Complaints: `GET|POST /complaints`, `GET|PUT|DELETE /complaints/:id`, `PATCH /:id/assign|status|reopen`, `GET /:id/activity`, `POST /:id/feedback`
- Admin: `GET /admin/dashboard|analytics|technicians|residents`, `POST|PATCH /admin/technicians[/:id]`, `PATCH /admin/complaints/:id/priority`
- Technician: `GET /technician/dashboard|tasks`, `PATCH /tasks/:id/accept|reject|status`
- Notifications: `GET /notifications`, `PATCH /:id/read`, `PATCH /read-all`
- Health: `GET /health`

Consistent envelope: `{ success, message, data }` / `{ success: false, message }`.

## Setup and installation

### Prerequisites
- Node.js ≥ 20.19
- MongoDB Atlas cluster (or local MongoDB for development)

### 1. Backend
```bash
cd server
npm install
cp .env.example .env   # then fill in the values
```

Required `.env` values:
```
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/fixflow?retryWrites=true&w=majority
JWT_SECRET=<at least 32 random characters>
JWT_EXPIRES_HOURS=24
CLIENT_ORIGINS=http://localhost:5173
COOKIE_SAMESITE=lax
TRUST_PROXY=0
# CLOUDINARY_URL=cloudinary://<key>:<secret>@<cloud>   # optional, for production image storage
```

Generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:5000/api
```

### 3. Seed demo data
```bash
cd server
npm run seed
```
Creates demo accounts (idempotent — safe to re-run) and sample complaints across all statuses.

## Running the application

```bash
# Terminal 1 — API
cd server && npm run dev        # http://localhost:5000  (health: /api/health)

# Terminal 2 — Frontend
cd frontend && npm run dev      # http://localhost:5173
```

### Demo accounts (password: `FixFlow@Demo1`)
| Role | Email |
|---|---|
| Administrator | admin@fixflow.demo |
| Resident | resident@fixflow.demo |
| Technician | technician@fixflow.demo |

The login page has one-click demo account buttons.

### Useful scripts
```bash
cd server
npm test               # Jest + Supertest API tests (mongodb-memory-server)
npm run seed           # seed demo accounts/complaints
npm run verify:auth    # auth smoke checks
npm run verify:workflow# end-to-end complaint workflow checks
npm run db:check       # verify DB connectivity
```

## Screenshots / demonstration

Captured against the live local stack (React frontend on :5173, Express API on :5001, MongoDB replica set `rs0` on :27017) with real seeded data:

| Page | Screenshot |
|---|---|
| Landing page | ![Landing](docs/screenshots/01-landing.png) |
| Login (with demo accounts) | ![Login](docs/screenshots/02-login.png) |
| Registration | ![Register](docs/screenshots/03-register.png) |
| Admin dashboard + analytics | ![Admin dashboard](docs/screenshots/10-admin-dashboard.png) |
| Admin complaint list | ![Admin complaints](docs/screenshots/11-admin-complaints.png) |
| Resident dashboard | ![Resident dashboard](docs/screenshots/20-resident-dashboard.png) |
| New complaint form | ![New complaint](docs/screenshots/21-new-complaint.png) |
| Notifications | ![Notifications](docs/screenshots/22-notifications.png) |
| Technician dashboard | ![Technician dashboard](docs/screenshots/30-tech-dashboard.png) |
| Technician task list | ![Technician tasks](docs/screenshots/31-tech-tasks.png) |

## Testing approach

- Backend: Jest + Supertest suites (`auth`, `authorization`, `complaints`, `models`) run against an in-memory MongoDB replica set — covering registration, duplicate email, login, session handling, role enforcement, complaint CRUD, assignment, status transitions, reopen rules and activity logging.
- Manual verification: `scripts/verifyAuth.js` and `scripts/verifyWorkflow.js` exercise the live API; login → `/auth/me` → `/admin/dashboard` was verified end-to-end with cookie auth via curl.
- Frontend: production build (`npm run build`) passes; every visible action is wired to a real endpoint with loading, error and empty states; all three role dashboards were rendered and verified with real API data via headless Chrome.

## Limitations found while testing and debugging

Issues encountered and resolved during local bring-up:

1. **MongoDB transactions require a replica set.** The complaint service wraps every write in `mongoose.connection.transaction()`, which fails on a standalone `mongod` with "Transaction numbers are only allowed on a replica set member or mongos". Fixed by converting the local Homebrew MongoDB into a single-node replica set (`rs0`) — added `replication.replSetName` to `/opt/homebrew/etc/mongod.conf`, restarted `mongod`, ran `replSetInitiate`, and updated `MONGODB_URI` to include `?replicaSet=rs0`. **MongoDB Atlas works out of the box** (always a replica set); only standalone local installs need this step.
2. **Cookie auth + CSRF, not Bearer tokens.** The backend sets an HttpOnly `fixflow_token` cookie and its CSRF middleware rejects mutations lacking the `x-requested-with: FixFlow` header. The frontend was adapted accordingly (`withCredentials`, custom header on every request, session bootstrap via `GET /auth/me`).
3. **Strict status-transition table.** The backend rejects transitions outside `TRANSITIONS` (e.g. technicians can only accept from `Assigned`, resolve only from `In Progress` with notes; admins can only return `Rejected → Pending`). The UI only renders actions the current status/role permits.
4. **Backend test suite could not complete locally** — `mongodb-memory-server` timed out downloading the `mongod` binary (network). Tests are written and should run in CI or on a faster connection; not a code failure.
5. **CodeZero VS Code extension requires VS Code ≥ 1.90** — the installed VS Code (1.85.1) is too old. The extension was installed into Devin Desktop (VS Code ^1.90-compatible) and manually registered under `~/.vscode/extensions` for when VS Code is updated.

Remaining known limitations:

- Resident complaint editing (while Pending) is supported by the API but not yet exposed in the UI.
- CSV export and technician account creation UI are not implemented (APIs exist).
- Image storage uses local disk in development; set `CLOUDINARY_URL` for persistent production storage.
- Pagination/sorting use the backend's `newest|oldest|priority|due` sort keys and `from`/`to` date filters.

## AI development experience — Code0

Development was AI-assisted using **Code0 (CodeZero AI IDE, `frigga.code0`)** — an AI engineering workspace for VS Code by Frigga Labs that indexes repositories into a code graph, provides a visual Git client, and drives local coding agents through plan-approval chat sessions. Built-in specialists cover PR review, security review, bug hunting, test writing and Git operations, and agents load reusable `SKILL.md` skills from `.agents/skills/`.

### How Code0 was used on this project

- **Repository indexing & feature tracing** — the backend and frontend were delivered/built as separate trees; Code0's repo graph traced complaint flows end-to-end (page → service → route → controller → Mongoose service), surfacing every API contract mismatch.
- **Bug hunting** — Code0's Bug Hunter root-caused the MongoDB transaction failure to the standalone `mongod` (replica-set requirement) in one pass.
- **Security review** — its Security Reviewer flagged the cookie-session + CSRF-header requirements before the frontend auth layer was wired.
- **Plan-driven development** — the build ran in approved phases (foundation → auth → complaints → frontend → verification), each gated by a verification checklist.
- **Repo skills** — three skills were authored under `.agents/skills/` (`run-app`, `api-contract`, `verify-workflows`) so every agent session loads the project's non-obvious rules automatically.

See **[PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md)** for the full development narrative, the five documented Code0 tasks with what was independently verified, errors encountered and fixes, and known limitations.

### Specific tasks where AI assistance was used

1. **Frontend architecture & scaffolding** — Vite + React + Tailwind structure, role-protected routing, reusable components, Axios service layer. Verified by production build and live rendering of all three dashboards.
2. **Backend/frontend contract alignment** — response envelopes (`{items, pagination}`, `{complaint}`, `{activity}`) and payload fields (`note`, `from`/`to`, `sort`) mapped against `server/routes` and `server/services`.
3. **Authentication adaptation** — HttpOnly cookie sessions + `x-requested-with` CSRF header via `withCredentials` and a request interceptor; verified with curl cookie flow.
4. **Business-rule-driven UI** — details page only offers transitions the backend's `TRANSITIONS` table permits, per role and status.
5. **Environment debugging** — MongoDB converted to single-node replica set `rs0` for transactions; demo data seeded; screenshots verified per role.
