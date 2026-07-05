# DELTA Hospital Management System

Production-grade hospital management web app. **PRD:** `Delta-ERP-PRD.md` | **Agent guide:** `AGENTS.md`

## Stack

- **Frontend:** Next.js 15 (App Router) + Tailwind v4
- **Backend:** Express + TypeScript
- **Database:** PostgreSQL 16 + Prisma
- **Jobs:** node-cron (no Redis)

## Prerequisites

- Node.js 22+
- pnpm (`npm i -g pnpm` or `npx pnpm`)
- Neon PostgreSQL project (or optional local Postgres via Docker — see `docker/docker-compose.yml`)

## Quick start

```bash
# 1. Configure database (Neon)
#    packages/database/.env  → DATABASE_URL=postgresql://...@...neon.tech/neondb?sslmode=require
#    apps/api/.env           → same DATABASE_URL + JWT secrets

# 2. Install dependencies
pnpm install
npx pnpm approve-builds --all   # first time only (Prisma, bcrypt, etc.)

# 3. Configure API env (if not done)
cp apps/api/.env.example apps/api/.env

# 4. Configure web env
cp apps/web/.env.example apps/web/.env.local

# 5. Database setup
pnpm db:generate
pnpm db:migrate
pnpm db:seed

# 6. Run dev servers
pnpm dev
```

- Web: http://localhost:3000
- API health: http://localhost:4000/api/v1/health

## Build with Cursor Agent

1. Open this repo in **Cursor**
2. Read `AGENTS.md` — build order and module workflow
3. `.cursor/rules/` gives the agent persistent PRD context
4. Start Phase 1 with this prompt:

```
Implement PRD module M01 — Authentication & Access.
Read Delta-ERP-PRD.md §18 M01 and AGENTS.md.
Add login, JWT refresh rotation, logout, and wire the /login page.
```

5. Continue module-by-module per Appendix C in the PRD

## Project structure

```
apps/
  api/          Express API
  web/          Next.js frontend
packages/
  database/     Prisma schema + client
  shared/       Zod schemas + constants
  tsconfig/     Shared TS configs
docker/         docker-compose.yml (optional local Postgres; default DB is Neon)
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start API + web |
| `pnpm build` | Build all packages |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:studio` | Open Prisma Studio |

## Phases (PRD Appendix C)

1. **Foundation** — Auth, Staff, Roles, Settings, Departments ← **you are here**
2. Core Clinical — Patients, Doctors, Encounters
3. Financial — Invoices, Payments, Profit Management
4–8. See `Delta-ERP-PRD.md`
