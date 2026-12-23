# ABYSS Command — Real-Time Equipment Readiness & Operational Intelligence

[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](LICENSE)

## Live Production Demo
- **Frontend (Vercel):** https://abyss-command-henna.vercel.app
- **Backend API (Render):** https://abyss-command-api.onrender.com/api
- **Swagger / OpenAPI Docs:** https://abyss-command-api.onrender.com/api/docs
- **Health Check:** https://abyss-command-api.onrender.com/api/health
- **Database:** Neon PostgreSQL (`production` branch)

> **Demo Login:** `admin@eyerov.io` / `AbyssPassword!2026` *(also `operator@eyerov.io` and `engineer@eyerov.io`)*
> *(Note: The free Render backend may take ~30s to wake up on the first request after inactivity.)*

**ABYSS Command** is a full-stack underwater robotics equipment tracking, readiness monitoring, and operational intelligence platform built for **EyeROV** R&D operations. It provides transactional PostgreSQL persistence, authenticated REST APIs, real-time Socket.IO synchronization across every connected operator tab, and a deep-ocean navy control-room UI.

---

## Features

- **Full Equipment CRUD** — Create, inspect, edit, update status, and delete underwater robotics assets (`Underwater ROV`, `Thruster System`, `Sonar System`, `Camera System`, `Tether Management System`, `Navigation Sensor`, `Communication Module`).
- **Real-Time Multi-Tab Sync** — Authenticated Socket.IO broadcasts (`equipment:created`, `equipment:updated`, `equipment:status-changed`, `equipment:deleted`, `activity:created`) emitted strictly **after** database transactions commit.
- **Fleet Readiness Index** — Transparent readiness percentage displaying the formula `((Operational + Standby) / Total Equipment) × 100` with an explanatory tooltip.
- **Mission Readiness Check** — Pre-dive checklist allowing operators to select assets required for an upcoming operation while automatically highlighting `Offline` or `Under Maintenance` blockers.
- **Live Connection Monitor** — Real-time WebSocket status badge (`Live` / `Reconnecting` / `Disconnected`), timestamp of the latest synchronized event, and automatic REST resynchronization upon reconnect.
- **Equipment Inspector Drawer** — Slide-over drawer with asset specifications, quick status switcher, optional change note, status history timeline, and contextual actions.
- **Advanced Search, Filtering & Sorting** — Instant filtering by name, code, type, location, and status with column sorting and clear-filter controls.
- **CSV Export** — Export the currently filtered equipment inventory as an RFC-4180 compliant `.csv` file.
- **Security** — bcrypt password hashing, JWT verification on REST and WebSocket handshakes, Zod input validation, Helmet security headers, CORS allowlist, auth rate limiting, and centralized error handling.
- **Interactive API Docs** — Swagger/OpenAPI UI served at `/api/docs`.
- **ABYSS Navigator AI Copilot** — Context-aware underwater robotics copilot with 12 Zod-validated server-side tools (`listEquipment`, `getEquipmentDetails`, `searchEquipment`, `getEquipmentStatus`, `getFleetReadiness`, `getMaintenanceRecords`, `getActivityHistory`, `evaluateMissionReadiness`, `generateEquipmentReport`, `proposeCreateEquipment`, `proposeUpdateEquipment`, `proposeDeleteEquipment`), streaming SSE responses, human-in-the-loop confirmation cards, and safe grounded local fallback when no external LLM key is configured.
- **Light / Dark / System Themes** — Reusable CSS design tokens matching the dark ocean (`#08121D` / `#142333` / `#18C9D5` / `#F1F5F9`) and crisp light (`#F3F7FA` / `#FFFFFF` / `#089CA8` / `#0F172A`) palettes, persisted across sessions.
- **Product Landing Page** — Dedicated underwater robotics command-center landing page before authentication.

---

## Architecture

```mermaid
flowchart LR
    subgraph Clients["Operator Browser Tabs"]
        UI["React 19 + TypeScript + Vite\nTailwind CSS v4 + Lucide"]
    end

    subgraph Server["Node.js + Express + TypeScript"]
        API["REST API\n(Helmet, CORS, Rate Limit, Zod, JWT)"]
        WS["Socket.IO Server\n(JWT Handshake Auth)"]
        SVC["Services Layer\n(Prisma Transactions)"]
    end

    DB[("PostgreSQL 16\nPrisma ORM")]

    UI -->|HTTPS / REST + Bearer JWT| API
    UI <-->|WebSocket + Auth Token| WS
    API --> SVC
    SVC --> DB
    SVC -->|Post-Commit Broadcast| WS
```

---

## Repository Structure

```text
abyss-command/
├── client/
│   ├── src/
│   │   ├── components/     # Layout, dashboard widgets, equipment drawer/modals, UI primitives
│   │   ├── pages/          # Login, Overview, Equipment Inventory, Mission Readiness, Activity, Settings
│   │   ├── context/        # AuthContext, FleetContext (Socket.IO sync), ToastContext
│   │   ├── services/       # Typed REST API client & singleton Socket.IO lifecycle
│   │   ├── types/          # Shared TypeScript interfaces
│   │   └── utils/          # Readiness calc, formatting, CSV exporter
│   ├── nginx.conf
│   └── Dockerfile
├── server/
│   ├── src/
│   │   ├── config/         # Env validation (Zod), Prisma singleton, OpenAPI spec
│   │   ├── controllers/    # HTTP request/response handlers
│   │   ├── routes/         # Express route modules
│   │   ├── services/       # Transactional business logic & post-commit emitters
│   │   ├── middleware/     # JWT auth, Zod validator, rate limit, centralized error handler
│   │   ├── sockets/        # Authenticated Socket.IO server
│   │   ├── validators/     # Zod schemas
│   │   └── tests/          # Vitest + Supertest + multi-client Socket.IO integration tests
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── Dockerfile
├── docs/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons, Socket.IO Client |
| Backend | Node.js 22, Express 4, TypeScript, Socket.IO 4, Zod, JWT, bcryptjs, Helmet, express-rate-limit |
| Database | PostgreSQL 16, Prisma ORM 6 |
| API Docs | Swagger UI / OpenAPI 3.0 (`/api/docs`) |
| Testing | Vitest, Supertest, Socket.IO Client |
| DevOps | Docker multi-stage builds, Nginx reverse proxy, Docker Compose with health checks |

---

## Database Schema

- **`User`**: `id`, `email` (unique), `name`, `passwordHash`, `role` (`ADMIN` | `OPERATOR` | `ENGINEER`), `createdAt`, `updatedAt`
- **`Equipment`**: `id`, `name`, `code` (unique), `type`, `status` (`OPERATIONAL` | `STANDBY` | `UNDER_MAINTENANCE` | `OFFLINE`), `location`, `description`, `lastMaintenanceDate`, `createdAt`, `updatedAt`, `createdById`, `updatedById`
- **`EquipmentStatusHistory`**: `id`, `equipmentId` (FK cascade), `previousStatus`, `newStatus`, `note`, `changedByName`, `changedById`, `createdAt`
- **`ActivityLog`**: `id`, `action` (`CREATED` | `UPDATED` | `STATUS_CHANGED` | `DELETED`), `equipmentId` (FK set null), `equipmentCode`, `equipmentName`, `summary`, `details` (JSON), `userId`, `userName`, `createdAt`

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API & PostgreSQL connectivity check |
| `GET` | `/api/docs` | Public | Interactive Swagger/OpenAPI documentation |
| `POST` | `/api/auth/register` | Public | Register a new operator account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT token |
| `GET` | `/api/auth/me` | JWT | Retrieve authenticated user profile |
| `GET` | `/api/equipment` | JWT | List equipment (`search`, `status`, `type`, `sortBy`, `sortOrder`) |
| `POST` | `/api/equipment` | JWT | Create a new equipment record |
| `GET` | `/api/equipment/:id` | JWT | Get equipment details by ID |
| `PATCH` | `/api/equipment/:id` | JWT | Update equipment fields |
| `PATCH` | `/api/equipment/:id/status` | JWT | Change equipment status and record history |
| `DELETE` | `/api/equipment/:id` | JWT | Delete equipment record and log deletion |
| `GET` | `/api/equipment/:id/history` | JWT | Retrieve status history for an equipment record |
| `GET` | `/api/activity` | JWT | List paginated/filtered fleet activity timeline |
| `GET` | `/api/dashboard/summary` | JWT | Get Fleet Readiness Index, counts, distribution & attention items |

---

## WebSocket Events (Socket.IO)

Clients must pass a valid JWT via `auth: { token }` or `Authorization: Bearer <token>`.

| Event | Payload | Trigger |
|---|---|---|
| `equipment:created` | `Equipment` | After `POST /api/equipment` transaction commits |
| `equipment:updated` | `Equipment` | After `PATCH /api/equipment/:id` transaction commits |
| `equipment:status-changed` | `{ equipment, previousStatus, newStatus }` | After status change transaction commits |
| `equipment:deleted` | `{ id, code, name }` | After `DELETE /api/equipment/:id` transaction commits |
| `activity:created` | `ActivityLog` | Emitted alongside every equipment mutation |

---

## Running with Docker Compose

```bash
cp .env.example .env
docker compose up --build
```

Services:
- **Frontend UI**: http://localhost:5173
- **Backend API**: http://localhost:4000/api
- **Swagger Docs**: http://localhost:4000/api/docs
- **PostgreSQL**: `localhost:5432` (persisted via `abyss_pgdata` volume)

Automatic migrations (`prisma migrate deploy`) and development seeding (`ENABLE_SEED=true`) run automatically when the server container starts after PostgreSQL reports healthy.

---

## Local Development (Without Docker)

### Prerequisites
- Node.js 20+
- PostgreSQL 15+

### 1. Server Setup
```bash
cd server
npm install
cp ../.env.example .env
# Edit DATABASE_URL and JWT_SECRET in .env
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

### 2. Client Setup
```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173 in two browser tabs to verify live WebSocket synchronization.

---

## Demo Credentials (Development Seed)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eyerov.io` | `AbyssPassword!2026` |
| Operator | `operator@eyerov.io` | `AbyssPassword!2026` |
| Engineer | `engineer@eyerov.io` | `AbyssPassword!2026` |

---

## Testing

```bash
cd server
npm test
```

The Vitest + Supertest suite covers:
- User registration, login, `/api/auth/me`, duplicate email rejection, and unauthorized access
- Equipment CRUD lifecycle and PostgreSQL persistence
- Input validation errors, duplicate code conflict (`409`), and `404` handling
- Status transitions, history audit trails, and dashboard readiness calculations
- Real-time Socket.IO synchronization across two independent clients

---

## Environment Variables

See [`.env.example`](.env.example) for the complete list (`POSTGRES_*`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `AUTH_RATE_LIMIT_*`, `VITE_API_URL`, `VITE_SOCKET_URL`, `ENABLE_SEED`).

---

## Technical Trade-Offs

- **Single-Node Socket.IO Room (`fleet`)**: Keeps deployment clean and dependency-free for single-instance operation; scaling horizontally across multiple API replicas would use a Redis adapter (`@socket.io/redis-adapter`).
- **Pure-JS `bcryptjs`**: Avoids native compilation friction across Windows dev machines and Alpine Linux Docker containers with negligible overhead for auth traffic.
- **Client-side filtering on the synced collection**: Since the server broadcasts every mutation in real time, filtering/sorting in memory gives instant UX while REST query parameters remain fully supported for API consumers.

## Future Improvements

- Role-Based Access Control (RBAC) restricting destructive deletes to `ADMIN` users
- Live telemetry ingestion (depth, battery voltage, heading) via MQTT/WebSocket bridge
- Scheduled maintenance reminders and downloadable PDF mission readiness sign-off sheets
- Redis adapter for multi-replica Socket.IO scaling and Playwright end-to-end browser tests

---

## Production Deployment (Vercel + Render + Neon/Render PostgreSQL)

### 1. Backend on Render (Express + Socket.IO + PostgreSQL)
This repository includes a [`render.yaml`](render.yaml) Blueprint.

1. Push this repository to GitHub.
2. In **Render**, click **New → Blueprint** and select the repository (or create a **Web Service** with **Root Directory**: `server`).
3. Build settings:
   - **Build Command**: `npm ci && npx prisma generate && npx tsc -p tsconfig.json`
   - **Start Command**: `npx prisma migrate deploy && node dist/index.js`
   - **Health Check Path**: `/api/health`
4. Set environment variables (see [`server/.env.example`](server/.env.example)):
   - `NODE_ENV=production`
   - `DATABASE_URL` (auto-linked from Render Postgres or paste your Neon connection string with `?sslmode=require`)
   - `JWT_SECRET` (strong 32+ character random value)
   - `CORS_ORIGIN` (your Vercel URL, e.g. `https://your-app.vercel.app`, no trailing slash)
   - Optional AI keys (server-side only): `AI_PROVIDER=gemini`, `GEMINI_API_KEY=...`, `GEMINI_MODEL=gemini-2.0-flash`
5. Run the idempotent seed script once via the Render Shell (optional, for demo accounts & 15 assets):
   ```bash
   npm run prisma:seed
   ```

### 2. Frontend on Vercel (React + Vite SPA)
1. In **Vercel**, click **Add New → Project** and import the repository.
2. Configure:
   - **Root Directory**: `client`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set environment variables (see [`client/.env.example`](client/.env.example)):
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL=https://<your-render-service>.onrender.com`
4. SPA routing is configured automatically via [`client/vercel.json`](client/vercel.json).
5. After deploying, add the final Vercel domain to `CORS_ORIGIN` on Render and redeploy the backend.

---

## License

MIT License — see [LICENSE](LICENSE).
