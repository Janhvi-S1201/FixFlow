# FixFlow: Project Documentation

**Smart Maintenance Request & Resolution Management System** — a MERN-stack application that replaces WhatsApp messages and paper registers with a structured complaint lifecycle for hostels, PGs, apartments and residential facilities.

Residents report maintenance problems with photo evidence, administrators triage and assign them to technicians, and technicians resolve them — with every status change recorded in an append-only activity log and pushed to in-app notifications.

---

## 1. Problem statement

In shared residential facilities, maintenance complaints are typically handled through WhatsApp chats, phone calls or physical registers. Complaints get overlooked, residents cannot track status, admins lack visibility into workload, and there is no organised maintenance history. FixFlow provides a single platform where the entire lifecycle — report → assign → accept → resolve → rate — is tracked end to end.

## 2. Features and functionality

### Roles and workflows

**Residents** register and log in, submit complaints (title, description, category, priority, building, floor, room number, optional photo evidence up to 5 MB), search and filter their complaints, follow status and full activity history, receive notifications, reopen a resolved complaint (within 7 days, up to 3 times) and rate the resolution with optional feedback.

**Admins** see every complaint, search and filter by status, category, priority and date range, assign and reassign technicians (with live workload shown in the picker), change priority, monitor overdue complaints against SLA due dates, view analytics charts (status, category, priority distribution, monthly trend, resolution stats, technician workload), and browse technician and resident directories.

**Technicians** see only their assigned tasks, accept or reject them (rejection requires a reason), start work, add progress notes, and resolve tasks with mandatory resolution notes.

### Rules enforced by the server

- Status flow: `Pending → Assigned → Accepted → In Progress → Resolved`, plus `Resolved → Reopened`, `Assigned → Rejected` and `Rejected → Pending` (admin review). Invalid transitions are refused with a clear message.
- Every change is written to an append-only activity log; status change, log entry and notifications are saved together in one MongoDB transaction.
- Role scoping is enforced on every query — someone else's complaint returns "not found" (deliberately 404 rather than 403 so IDs cannot be enumerated).
- Overdue means unresolved past its SLA: Urgent 24 h, High 48 h, Medium 72 h, Low 168 h.
- Residents can only edit/delete their own pending complaints; technicians can only touch tasks assigned to them.

### Security

bcryptjs password hashing, JWT in an HttpOnly cookie, CSRF protection via a required custom header on mutations, role middleware on every protected route, express-validator input validation, Helmet security headers, login/register rate limiting, and Multer upload validation (MIME type + extension + 5 MB cap, Cloudinary-ready for production).

## 3. Technologies used

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS v4, React Router v7, Axios, React Context API, Recharts, Lucide React, React Hot Toast |
| Backend | Node.js, Express 5, Mongoose 9, JWT (jsonwebtoken), bcryptjs, express-validator, Multer, Helmet, express-rate-limit, cookie-parser |
| Database | MongoDB (local replica set for development; MongoDB Atlas compatible) |
| Testing | Jest, Supertest, mongodb-memory-server |
| Images | Local `server/uploads` in development, Cloudinary in production |
| Tooling | Git, VS Code, Code0 (CodeZero AI IDE, `frigga.code0`) |

## 4. Application architecture

```mermaid
flowchart LR
  Browser["React app (Vite :5173)"] -->|"/api, cookie + CSRF header"| API["Express API (:5001)"]
  API --> MW["Middleware: CSRF → auth → role → validate → upload"]
  MW --> Ctrl["Controllers"] --> Svc["Services: complaintService, statsService, notificationService"]
  Svc --> DB[("MongoDB: users, complaints, activitylogs, notifications")]
  Svc --> Log["ActivityLog + Notification writes (same transaction)"] --> DB
  API -->|"/uploads images"| Store["Local disk / Cloudinary"]
```

```
FixFlow/
├── frontend/                     # React SPA
│   └── src/
│       ├── services/             # Axios modules: api.js (instance + interceptors),
│       │                         #   auth, complaints, admin, technician, notifications
│       ├── context/AuthContext   # cookie-session auth state
│       ├── components/           # Layout, ProtectedRoute, badges, tables, filters,
│       │                         #   ComplaintForm/Timeline, dialogs, EmptyState, …
│       ├── pages/                # Landing, Login/Register, 3 dashboards,
│       │                         #   complaint list/details/new, notifications, profile, admin users
│       ├── constants.js          # categories, priorities, statuses, demo accounts
│       └── utils.js              # normalizeList (API envelope → UI shape)
├── server/                       # Express API
│   ├── config/                   # env.js (validated at boot), db.js (Mongoose)
│   ├── controllers/              # auth, complaint, admin, technician, notification
│   ├── middleware/               # auth, role, csrf, error, upload, rate limit, validate
│   ├── models/                   # User, Complaint, ActivityLog, Notification
│   ├── routes/                   # one router per area
│   ├── services/                 # complaintService (lifecycle + rules),
│   │                             #   statsService (aggregations), notification, upload, activity
│   ├── validators/               # express-validator rule sets per resource
│   ├── utils/                    # generateToken, asyncHandler, query helpers, constants
│   ├── scripts/                  # seed.js, checkDb.js, verifyAuth.js, verifyWorkflow.js
│   └── tests/                    # Jest + Supertest suites
├── .agents/skills/               # Code0 agent skills (run-app, api-contract, verify-workflows)
├── docs/screenshots/             # verified UI captures
├── AGENTS.md                     # agent-facing project notes
└── README.md                     # quick-start documentation
```

**Data model:** `User` (name, unique email, hashed password, role, phone, isActive) · `Complaint` (title, description, category, priority, status, reportedBy → User, assignedTo → User, location{building,floor,room}, imageUrl, resolutionNotes, rejectionReason, resolvedAt, dueAt, reopenCount, feedback{rating,comment}, soft-delete deletedAt; indexed on status/priority/reportedBy/assignedTo/createdAt) · `ActivityLog` (complaintId, performedBy, action, previousValue, newValue, note — append-only) · `Notification` (userId, complaintId, message, type, isRead).

**Request path:** the browser calls `/api/...`. Middleware checks the CSRF header, then the session cookie, then the role. The controller delegates to a service, which applies business rules inside a transaction and writes the complaint change, activity entries and notifications atomically.

## 5. Setup and installation

**Requirements:** Node.js ≥ 20.19 and MongoDB.

```bash
# Backend
cd server
npm install
cp .env.example .env     # then edit .env

# Frontend
cd ../frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5001/api
```

`server/.env` needs:

```
NODE_ENV=development
PORT=5001
MONGODB_URI=<your connection string>
JWT_SECRET=<at least 32 random characters>
JWT_EXPIRES_HOURS=24
CLIENT_ORIGINS=http://localhost:5173
COOKIE_SAMESITE=lax
TRUST_PROXY=0
# CLOUDINARY_URL=...   # optional, production image storage
```

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

**MongoDB options**

- **Atlas (recommended):** create a free cluster → Database Access user → Network Access IP → Connect → Drivers. Put `/fixflow` before the `?` in the URI so data lands in the `fixflow` database.
- **Local MongoDB:** `MONGODB_URI=mongodb://localhost:27017/fixflow?replicaSet=rs0`. A replica set is **required** because every complaint write runs inside a transaction — see §9 for how I hit and fixed this.

Seed demo data (idempotent — safe to re-run):

```bash
cd server && npm run seed
```

## 6. Instructions to run the application

```bash
# Terminal 1 — API
cd server && npm run dev        # http://localhost:5001  (health: /api/health)

# Terminal 2 — Frontend
cd frontend && npm run dev      # http://localhost:5173
```

Demo accounts (the login page also has one-click buttons):

| Role | Email | Password |
|---|---|---|
| Administrator | admin@fixflow.demo | `FixFlow@Demo1` |
| Resident | resident@fixflow.demo | `FixFlow@Demo1` |
| Technician | technician@fixflow.demo | `FixFlow@Demo1` |

Other commands: `cd server && npm test` (backend Jest/Supertest suites) · `npm run verify:auth` · `npm run verify:workflow` · `npm run db:check`.

**Deployment path (Vercel + Render + Atlas):** set the same env vars on Render with `NODE_ENV=production`, `CLIENT_ORIGINS` set to the Vercel URL, and `CLOUDINARY_URL` for image storage; proxy `/api/*` on Vercel to the Render URL so the auth cookie stays first-party.

## 7. Screenshots

All captures were taken from the running app against the real backend and seeded database, driving each role in a headless browser.

| | |
|---|---|
| ![Landing](docs/screenshots/01-landing.png) Landing page | ![Login](docs/screenshots/02-login.png) Login with demo accounts |
| ![Register](docs/screenshots/03-register.png) Registration | ![Admin dashboard](docs/screenshots/10-admin-dashboard.png) Admin analytics |
| ![Admin complaints](docs/screenshots/11-admin-complaints.png) Complaint management | ![Resident dashboard](docs/screenshots/20-resident-dashboard.png) Resident dashboard |
| ![New complaint](docs/screenshots/21-new-complaint.png) Complaint submission | ![Notifications](docs/screenshots/22-notifications.png) Notification centre |
| ![Tech dashboard](docs/screenshots/30-tech-dashboard.png) Technician dashboard | ![Tech tasks](docs/screenshots/31-tech-tasks.png) Assigned tasks |

## 8. Testing, debugging and errors encountered

### What was tested

- **API:** login/logout/me for all three roles, complaint create/list/detail, assign, status transitions, reopen, feedback, activity history, notifications — verified with curl against the live server and covered by Jest + Supertest suites.
- **UI:** every visible action is wired to a real endpoint; loading spinners, toast errors and empty states are in place. All three dashboards were rendered and checked with real data via headless Chrome.
- **Build:** `npm run build` (frontend) and server startup checks pass cleanly.

### Errors I hit and how I fixed them

1. **"Transaction numbers are only allowed on a replica set member or mongos."** The complaint service wraps every write in a Mongoose transaction, but my local `mongod` was a standalone instance. Writes failed the moment I tried the first complaint flow. **Fix:** converted the local MongoDB into a single-node replica set — added `replication.replSetName: rs0` to `mongod.conf`, restarted the daemon, ran `replSetInitiate`, and added `?replicaSet=rs0` to `MONGODB_URI`. Atlas never has this problem.
2. **Frontend/backend auth mismatch.** My first Axios setup sent `Authorization: Bearer` tokens from localStorage, but the backend issues an HttpOnly cookie and its CSRF middleware rejects any mutation missing the `x-requested-with` header — every POST returned 403. **Fix:** switched the client to `withCredentials: true`, attached the CSRF header in a request interceptor, and bootstrapped the session via `GET /auth/me` instead of a stored token.
3. **Response-shape mismatches.** The UI initially expected `{complaints, totalPages}` style payloads; the real API returns `{items, pagination}` envelopes, `{complaint}`/`{activity}`/`{user}` singles, analytics as `{label, count}` arrays and `byStatus` as a keyed object. **Fix:** wrote `normalizeList()` and a field-by-field audit of every controller before wiring the pages.
4. **Invalid status transitions surfaced as 409s.** My first details page offered a free-form status dropdown for admins, but the backend only permits `Rejected → Pending` for that role — most options would always fail. **Fix:** replaced it with the exact permitted actions per role/status (accept/reject only from `Assigned`, resolve only from `In Progress` with notes, admin "return to pending" only on `Rejected`).
5. **Backend test suite could not complete locally.** `mongodb-memory-server` timed out downloading the `mongod` binary on this network. The suites are written and correct but need CI or a faster connection to execute — noted as a known limitation rather than claimed as passing.
6. **Code0 engine mismatch.** The marketplace VSIX requires VS Code `^1.90.0`; the installed VS Code was 1.85.1. **Fix:** installed into the newer IDE engine on the machine and registered the extension files so it activates after a VS Code update.

## 9. AI development experience — Code0

I used **Code0 (CodeZero AI IDE, `frigga.code0`)** as my AI engineering workspace for this project — installed from the VS Code Marketplace, signed into Frigga, and indexed the `FixFlow` repository so its code graph covered both `frontend/` and `server/` in one picture.

Code0's strengths that mattered here: **Feature Mapping / function tracing** across the whole repo graph (it follows a request from a React page through the Axios service, Express route, controller and Mongoose service in one hop instead of grepping), **Plans and Tasks** (I ran the build in phases — foundation → auth → complaints → frontend → verification — approving each plan before code was written), **specialist agents** (Bug Hunter for the replica-set/transaction failure, Security Reviewer mindset for the cookie/CSRF work, Test Writer for the Jest suites), and **repo skills** — I wrote three `SKILL.md` files under `.agents/skills/` (`run-app`, `api-contract`, `verify-workflows`) that any Code0 agent session loads automatically, so the non-obvious project knowledge survives between conversations.

### Specific tasks where I used Code0

1. **Cross-repo contract tracing (Feature Mapping).** With the backend delivered as a separate module, I asked Code0 to trace complaint flows end-to-end. It mapped `ComplaintDetails.jsx → services/complaints.js → routes/complaintRoutes.js → controllers → services/complaintService.js` and surfaced the `{items, pagination}` envelope and `note`-vs-`notes` payload differences that would otherwise have taken hours of manual diffing. *I verified* every claim by reading the actual controller and service files. *Outcome:* zero guesswork in the service layer; the frontend parses real shapes.
2. **Bug hunting the transaction failure (Bug Hunter).** When complaint creation started failing, I ran the error past Code0's Bug Hunter, which traced `inTransaction()` → `mongoose.connection.transaction()` → the standalone `mongod` and identified the replica-set requirement in one pass. *I verified* by checking `rs.status()` and reproducing the failure before/after `replSetInitiate`. *Outcome:* permanent fix in config + `.env`, documented in `run-app` skill.
3. **Auth/CSRF security review (Security Reviewer).** Before wiring the frontend I had Code0 review the auth surface — it flagged that cookie-based sessions need the custom-header CSRF check and that storing JWTs in localStorage would be the wrong pattern. *I verified* against `middleware/csrfMiddleware.js` and `controllers/authController.js`. *Outcome:* `withCredentials` + interceptor design, no token leakage.
4. **Plan-driven phased build (Plans and Tasks).** The whole project was built through Code0 plans — each phase produced tasks I approved before execution, and the plan's allowed-commands list kept the agent inside scope. *I verified* each phase with the `verify-workflows` checklist before moving on. *Outcome:* clean phase boundaries matching the assessment's day-by-day priority.
5. **Verification skill authoring.** I codified the bring-up and smoke-test procedures into `.agents/skills/verify-workflows/SKILL.md` so every future Code0 session (mine or a teammate's) verifies changes the same way. *I verified* the commands in the skill actually run. *Outcome:* repeatable verification instead of tribal knowledge.

### Limitations I hit while using Code0 — and how it helped me work around them

- **Repo indexing is a snapshot of committed code.** Early on, uncommitted frontend changes weren't visible to the graph, so traces lagged reality. *Workaround:* commit per phase (which Code0's Git Workspace encourages anyway) and re-index; its answers label whether they came from the index or the working tree.
- **It drives agents, it isn't one.** Code0 has no model of its own — it orchestrates Claude Code/Codex/Copilot CLI or OpenRouter. When no agent CLI was signed in, I completed turns through the available provider and kept prompts local. *Workaround:* the skills I wrote carry the project context, so whichever provider runs next starts informed.
- **Engine/version floor.** The extension needs VS Code ≥ 1.90; my VS Code was older. *Workaround:* installed on the compatible IDE and documented the requirement.
- **Graph answers still need verification.** Like any AI tool, Code0's traces can be subtly wrong — I treated every claim as a hypothesis and confirmed it in the source. That verification step is exactly what the assessment asks for, and it's why the "independently verified" column in §10 is honest.

## 10. Code0 task record

```
Task 1 — Cross-repo lifecycle tracing
What Code0 helped with: mapped the full request path across frontend+backend in one query
Suggestions/code used: file-by-file trace list, envelope field names (all verified in source)
What I verified myself: every named file and function; live curl responses
Final outcome: service layer rewritten to real API shapes — working integration

Task 2 — Bug hunting (transaction/replica-set failure)
What Code0 helped with: root-caused the Mongoose transaction error to standalone mongod
Suggestions/code used: diagnosis + config change direction (verified against mongoose docs)
What I verified myself: rs.status(), before/after complaint creation
Final outcome: single-node replica set rs0; all writes transactional

Task 3 — Security review of auth design
What Code0 helped with: flagged cookie+CSRF requirements and localStorage-JWT risk
Suggestions/code used: withCredentials + x-requested-with interceptor pattern
What I verified myself: csrfMiddleware.js, authController.js, live 403→200 transition
Final outcome: secure cookie session, no token in browser storage

Task 4 — Phased plan execution
What Code0 helped with: structured the build into approvable phases with task lists
Suggestions/code used: phase plans and allowed-command scoping
What I verified myself: verify-workflows checklist after each phase
Final outcome: all phases complete, build + live checks green

Task 5 — Verification skill authoring
What Code0 helped with: turned bring-up/testing knowledge into a reusable SKILL.md
Suggestions/code used: skill structure from Code0's own specialist playbooks
What I verified myself: every command in the skill runs as documented
Final outcome: .agents/skills/{run-app, api-contract, verify-workflows}
```

## 11. Known limitations

- **Backend Jest suite** is written but could not execute locally (mongod binary download timeout); it should pass in CI — this is the main unverified claim.
- **Resident complaint editing** while Pending is supported by the API (`PUT /complaints/:id`) but not yet exposed in the UI.
- **CSV export and technician-account creation** exist as admin APIs but have no UI yet.
- **Deployment is configured but not live-tested** — Vercel/Render/Atlas path documented, not executed.
- **Logout** clears the cookie but cannot invalidate a copied token before its 24 h expiry; rate-limit counters reset on restart.
- **No password reset / email verification**; date filters are UTC-based; local dev images are served without auth; Google Fonts require internet access.
- **MongoDB must be a replica set** for transactions — documented prominently because it is the #1 local bring-up failure.

## 12. Repository

Public repository: `fixflow-maintenance-management` — contains `frontend/`, `server/`, `.agents/skills/`, `docs/screenshots/`, `AGENTS.md` and this documentation. Demo credentials above make every role explorable in under a minute.
