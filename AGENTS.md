# DELTA HMS — Cursor Agent Playbook

This file guides Cursor Agent when building the Hospital Management System.
**Source of truth:** `Delta-ERP-PRD.md` (v3.1)

## Project overview

- **Stack:** Next.js (App Router) + Express + PostgreSQL + Prisma + Zod + ShadCN/UI
- **No Redis** — use `node-cron` + PostgreSQL `BackgroundJob` table
- **Max file upload:** 4 MB (`MAX_UPLOAD_SIZE=4194304`)
- **Monorepo:** `apps/web`, `apps/api`, `packages/database`, `packages/shared`

## Build order (mandatory)

Follow PRD **Appendix C** — one phase at a time:

| Phase | Modules | Stop when |
|-------|---------|-----------|
| **1** | Auth, Staff, Roles, Settings, Departments | Login + RBAC works |
| **2** | Patients, Doctors, Encounters, Categories | Patient registration works |
| **3** | Invoices, Payments, Expenses, Income, Accounting, Profit | Billing end-to-end |
| **4–8** | See PRD Appendix C | Per milestone |

**Never skip Phase 1.** Do not start Patients or Invoices until Auth/RBAC is done.

## Per-module workflow

For each PRD module (e.g. M01 Auth):

1. Read module spec in PRD §18 (entities, endpoints, validation, permissions)
2. Add Prisma models in `packages/database/prisma/schema.prisma`
3. Run `pnpm db:migrate`
4. Add Zod schemas in `packages/shared/src/schemas/{module}.ts`
5. Implement API: `apps/api/src/modules/{module}/` (routes → controller → service)
6. Add `authorize('module.action')` on every protected route
7. Add UI pages per PRD Appendix B
8. Verify manually; add tests for critical paths

## Architecture rules

```
apps/api/src/modules/{name}/
  {name}.routes.ts      # Express router
  {name}.controller.ts  # HTTP layer only
  {name}.service.ts     # Business logic
  {name}.schema.ts      # Re-export or extend shared Zod schemas
```

- **Thin controllers, fat services**
- **Shared Zod** in `packages/shared` — used by API and web forms
- **API prefix:** `/api/v1`
- **Permissions:** `{module}.{action}` (view, create, update, delete, print, approve)
- **Financial ops:** DB transactions; never partial writes
- **Soft delete:** `deletedAt` where PRD specifies

## Agent session prompts (copy-paste)

### Start a new module
```
Implement PRD module M0X — {Module Name}.
Read Delta-ERP-PRD.md §18 for that module.
Add Prisma models, shared Zod schemas, API routes with RBAC, and Next.js pages.
Follow AGENTS.md and existing code conventions. Do not skip validation or permissions.
```

### Continue current phase
```
Continue Phase 1 (Foundation). Check what's done in apps/api and apps/web.
Implement the next incomplete module from the PRD. Run migrations and verify the API starts.
```

### Fix / extend
```
Fix {issue} in {module}. Match PRD spec. Minimal diff only.
```

## Local dev commands

```bash
# Database: Neon (see packages/database/.env). No Docker DB required.
# Optional local Postgres: docker compose -f docker/docker-compose.yml --profile local-db up -d

pnpm install
pnpm db:migrate
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:4000/api/v1/health

## What NOT to do

- Do not add Redis, BullMQ, or MongoDB
- Do not implement Appointment Booking or Queue Management (out of scope)
- Do not exceed 4 MB file uploads
- Do not commit `.env` files
- Do not skip RBAC on backend (frontend hide alone is not enough)
- Do not build modules out of phase order without user approval

## Key PRD sections

| Topic | Section |
|-------|---------|
| Module specs | §18 |
| Database models | §19 |
| API list | §20 |
| RBAC matrix | §12.4 |
| UI routes | Appendix B |
| Env vars | §28 |
| Build phases | Appendix C |
