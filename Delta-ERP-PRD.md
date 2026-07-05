# Product Requirements Document (PRD)
## DELTA Hospital Management System (HMS) — Web Application Edition

**Document Version:** 3.1  
**Document Date:** 5 July 2026  
**Document Owner:** Afif Ahmed  
**Status:** Approved for Build — Single Source of Truth  
**Audience:** Developers, AI Agents, Technical Leads, QA Engineers, DevOps Engineers  

---

> **How to use this document**  
> This PRD is the complete blueprint for building a production-grade Hospital Management System as a modern web application. Every architectural decision, module specification, database entity, API contract, UI pattern, and deployment requirement is documented here. A developer or AI agent should be able to implement the entire system from this document without additional clarification.

---

## Table of Contents

1. [Document Control & Revision History](#1-document-control--revision-history)
2. [Executive Summary](#2-executive-summary)
3. [Glossary](#3-glossary)
4. [Product Vision, Goals & Success Metrics](#4-product-vision-goals--success-metrics)
5. [Target Users & Personas](#5-target-users--personas)
6. [Scope Definition](#6-scope-definition)
7. [Technology Stack](#7-technology-stack)
8. [System Architecture](#8-system-architecture)
9. [Project Structure & Development Standards](#9-project-structure--development-standards)
10. [UI/UX Design System](#10-uiux-design-system)
11. [Authentication & Session Management](#11-authentication--session-management)
12. [Authorization & RBAC](#12-authorization--rbac)
13. [Security Requirements](#13-security-requirements)
14. [Non-Functional Requirements](#14-non-functional-requirements)
15. [Database Design Standards](#15-database-design-standards)
16. [API Design Standards](#16-api-design-standards)
17. [Module Index](#17-module-index)
18. [Detailed Module Specifications](#18-detailed-module-specifications)
19. [Master Database Schema Reference](#19-master-database-schema-reference)
20. [Master API Reference](#20-master-api-reference)
21. [Cross-Cutting Requirements](#21-cross-cutting-requirements)
22. [Background Jobs & Scheduled Tasks](#22-background-jobs--scheduled-tasks)
23. [File Storage & Document Generation](#23-file-storage--document-generation)
24. [Testing Strategy](#24-testing-strategy)
25. [CI/CD Pipeline](#25-cicd-pipeline)
26. [Git Workflow & Documentation Standards](#26-git-workflow--documentation-standards)
27. [Deployment & Infrastructure](#27-deployment--infrastructure)
28. [Environment Variables Reference](#28-environment-variables-reference)
29. [First-Time Setup & Onboarding Wizard](#29-first-time-setup--onboarding-wizard)
30. [Future Enhancements (Out of Scope)](#30-future-enhancements-out-of-scope)
31. [Appendices](#31-appendices)

---

## 1. Document Control & Revision History

| Version | Date | Author | Summary |
|---------|------|--------|---------|
| 1.x | 2025 | Afif Ahmed | Experimental Electron desktop build |
| 2.x | Apr 2026 | Afif Ahmed | Production desktop PRD (MongoDB, LAN deployment) |
| **3.0** | **Jun 2026** | **Afif Ahmed** | **Complete rewrite: web-first architecture, PostgreSQL, Prisma, Next.js, Express, enterprise modules** |
| **3.1** | **Jul 2026** | **Afif Ahmed** | **Added M32 Profit Management; max file upload 4 MB; removed Redis — jobs via node-cron + PostgreSQL** |

### 1.1 What Changed in v3.0

| Area | v2.x (Desktop) | v3.0 (Web) |
|------|----------------|------------|
| Platform | Electron desktop + LAN server | Modern responsive web application |
| Frontend | React (embedded) | Next.js 16.2.9 App Router, TypeScript, Tailwind v4, ShadCN/UI |
| Backend | Express (embedded) | Express.js standalone API service, TypeScript |
| Database | MongoDB | PostgreSQL with Prisma ORM |
| Auth | JWT (basic) | JWT access + refresh token rotation, RBAC |
| Deployment | Admin PC + LAN clients | Docker, Vercel (frontend), Railway/Render/VPS (backend) |
| Removed modules | — | **Appointment Booking**, **Queue Management** |
| Added modules | — | Medical Records, Prescriptions, Radiology, Insurance, Bed Management, Departments, Staff Scheduling, Leave Management, Global Search, Command Palette, File Management, Profit Management |

### 1.2 What Changed in v3.1

| Area | Change |
|------|--------|
| New module | **M32 Profit Management** — current profit balance, owner withdrawals, staff salary disbursement |
| File uploads | Max upload size reduced from 10 MB to **4 MB** (fixed, client + server enforced) |
| API | 7 new `/profit/*` endpoints; total ~147 endpoints |
| Reports | Added Profit Ledger report (withdrawals + salaries) |
| RBAC | New permissions: `profit.view`, `profit.withdraw`, `profit.disburse` |
| Infrastructure | **Redis removed** — background jobs use `node-cron` + PostgreSQL `BackgroundJob` table; rate limits and permission cache use in-memory TTL |

---

## 2. Executive Summary

The **DELTA Hospital Management System (HMS)** is a **production-grade, single-hospital web application** designed for small-to-medium community hospitals and clinics. It unifies clinical, administrative, inventory, and financial operations in one secure, role-aware platform accessible from any modern browser.

**What is a Hospital Management System?**  
In simple terms, it is software that helps a hospital keep track of patients, doctors, medicines, lab tests, bills, and finances — all in one place instead of paper files and spreadsheets.

This edition is architected as a **flagship portfolio project** demonstrating enterprise-level full-stack engineering: clean architecture, scalable folder structure, security best practices, professional UI/UX comparable to premium SaaS products, and deployment-ready infrastructure.

### 2.1 Core Value Proposition

| Pillar | What the hospital gets |
|--------|------------------------|
| **People** | Unified patient, doctor, employee, and department records |
| **Care** | Medical records, prescriptions, lab orders, radiology, admissions |
| **Operations** | Pharmacy inventory (FEFO batches), bed management, staff scheduling |
| **Money** | Invoices, payments, expenses, insurance claims tracking, P&L reports, profit management (withdrawals, balance, salary disbursement) |
| **Insight** | Role-aware dashboards, analytics, audit trail, exportable reports |
| **Trust** | RBAC, audit logs, encrypted credentials, automated backups |

### 2.2 Deployment Model

- **Single hospital, single tenant** — one PostgreSQL database per deployment
- **Multi-user concurrent access** — all staff connect to the same cloud-hosted API and database
- **No desktop installer** — browser-based access with optional PWA install
- **Reusable product** — same codebase deployed for different hospitals; only configuration data differs

---

## 3. Glossary

| Term | Simple Explanation | Technical Meaning |
|------|-------------------|-------------------|
| **RBAC** | Different staff see different menus based on their job | Role-Based Access Control — permissions tied to roles |
| **JWT** | A secure digital pass that proves you are logged in | JSON Web Token — signed token containing user identity claims |
| **ORM** | A tool that lets code talk to the database using objects instead of raw SQL | Object-Relational Mapping — Prisma in this project |
| **FEFO** | Sell medicines that expire soonest first | First Expiry, First Out — batch dispensing rule |
| **Soft Delete** | Hide a record without destroying history | Set `deletedAt` timestamp instead of physical deletion |
| **Server Component** | Page parts rendered on the server for speed | Next.js RSC — no JavaScript sent to browser for static UI |
| **Refresh Token Rotation** | Old login refresh codes become invalid after use | Security pattern preventing stolen refresh token reuse |
| **Audit Trail** | Log of who changed what and when | Immutable activity log for compliance |
| **Encounter** | One patient visit or admission episode | Clinical container linking vitals, notes, prescriptions, orders |
| **Profit Balance** | Money available for owners to withdraw or pay salaries from | Accrued net profit minus withdrawals and salary disbursements |

---

## 4. Product Vision, Goals & Success Metrics

### 4.1 Vision Statement

> *"A reliable, polished, enterprise-grade hospital management platform — strong enough to run a real healthcare practice, elegant enough to feel like premium SaaS, and architected cleanly enough to showcase professional full-stack engineering."*

### 4.2 Primary Goals

| ID | Goal | Description |
|----|------|-------------|
| G1 | Operational Efficiency | Reduce patient registration, billing, and record-keeping time by ≥50% vs manual processes |
| G2 | Financial Transparency | Real-time income, expense, receivables, and profitability views |
| G3 | Data Safety | Zero unrecoverable data loss via automated PostgreSQL backups |
| G4 | Clinical Continuity | Complete searchable history per patient: encounters, labs, prescriptions, imaging, bills |
| G5 | Professional UX | Interface quality comparable to Linear, Vercel Dashboard, or Stripe Dashboard |
| G6 | Engineering Excellence | Clean architecture demonstrable in code review and portfolio presentation |

### 4.3 Success Metrics

| Metric | Target |
|--------|--------|
| Patient registration time | < 60 seconds |
| Invoice creation time | < 90 seconds |
| Dashboard load (authenticated) | < 2 seconds (P95) |
| API search response | < 500 ms (P95) |
| Daily backup success rate | ≥ 99% |
| WCAG compliance | Level AA |
| Lighthouse Performance (dashboard) | ≥ 85 |

---

## 5. Target Users & Personas

| Persona | Role | Primary Activities |
|---------|------|-------------------|
| **Dr. Irshad** | Administrator / Chief Doctor | Finances, staff approval, hospital health monitoring |
| **Sadia** | Receptionist / Cashier | Patient registration, billing, payments, receipts |
| **Karim** | Pharmacist | Stock management, dispensing, expiry monitoring |
| **Nusrat** | Lab Technician | Lab orders, result entry, report printing |
| **Rahim** | Radiologist / Imaging Tech | Imaging orders, report upload |
| **Farida** | Accountant | Expenses, reconciliation, financial reports, profit withdrawals, salary disbursement |
| **Mina** | Nurse / Ward Staff | Admissions, vitals, bed status, discharge prep |
| **HR Manager** | HR / Admin Support | Staff scheduling, leave approval |

---

## 6. Scope Definition

### 6.1 In Scope

- Multi-user web authentication with JWT and RBAC
- Patient registration, 360° profile, admission/discharge
- Medical records (encounters, vitals, clinical notes, diagnoses)
- Doctor directory, fee structures, revisit policies
- Prescription management and pharmacy dispensing linkage
- Laboratory catalog, orders, results, printable reports
- Radiology/imaging orders and report management
- Pharmacy inventory with batch-level FEFO tracking
- Billing with flexible discount engine, tax, QR codes
- Payment collection, partial payments, refunds (no online payment gateway)
- Insurance claim tracking (manual, no TPA API integration)
- Expense/debit vouchers, income tracking, accounting summaries
- Profit management: current profit balance, owner profit withdrawals, staff salary disbursement
- Department and bed management
- Staff scheduling and leave management
- User-defined categories and billable items
- Reports, analytics dashboard, export (PDF/Excel/CSV)
- Notifications, audit logs, file attachments
- Global search and command palette
- System settings, backup strategy, document printing
- Dark/light mode, responsive design, accessibility

### 6.2 Explicitly Out of Scope

| Feature | Reason |
|---------|--------|
| **Appointment booking** | Removed per product direction |
| **Queue management** | Removed per product direction |
| Online payment gateway integration | Portfolio scope — manual payment methods only |
| Telemedicine / video consultations | Future enhancement |
| Patient-facing mobile app / portal | Future enhancement |
| Multi-branch / chain hospital | Single-hospital deployment |
| External TPA/insurance API integration | Manual claim tracking only |
| E-prescription drug interaction API | Future enhancement |
| SMS OTP | Email-only verification |

---

## 7. Technology Stack

### 7.1 Mandatory Stack

| Layer | Technology | Version / Notes |
|-------|------------|-----------------|
| **Frontend Framework** | Next.js | 16.2.9 — App Router |
| **Frontend Language** | TypeScript | Latest stable |
| **UI Framework** | Tailwind CSS | v4 |
| **Component Library** | ShadCN/UI | Radix UI primitives |
| **Forms** | React Hook Form | With Zod resolver |
| **Validation (shared)** | Zod | Shared schemas between frontend and backend |
| **Data Fetching** | TanStack Query | Server state, caching, mutations |
| **Backend Framework** | Express.js | TypeScript |
| **Runtime** | Node.js | LTS (22.x recommended) |
| **Database** | PostgreSQL | 16+ |
| **ORM** | Prisma | Latest stable |
| **Authentication** | JWT | Access + refresh token rotation |
| **Password Hashing** | bcrypt | Cost factor 12 |
| **Email** | Nodemailer or Resend | OTP, notifications |
| **File Storage** | S3-compatible or local volume | Configurable |
| **PDF Generation** | Puppeteer or @react-pdf/renderer | Server-side |
| **Job Scheduler** | node-cron + PostgreSQL | In-process cron for scheduled tasks; `BackgroundJob` table for on-demand async work |
| **Logging** | Pino | Structured JSON logs |
| **API Documentation** | OpenAPI 3.1 / Swagger | Auto-generated from Zod schemas |

### 7.2 Deployment Targets

| Component | Primary Target | Alternatives |
|-----------|---------------|--------------|
| Frontend | Vercel | Docker + Nginx |
| Backend API | Railway | Render, Fly.io, VPS |
| PostgreSQL | Railway PostgreSQL | Neon, Supabase, RDS, self-hosted |
| Object Storage | AWS S3 / Cloudflare R2 | Local volume (dev) |

### 7.3 Repository Structure (Monorepo Recommended)

```
delta-hms/
├── apps/
│   ├── web/                    # Next.js frontend
│   └── api/                    # Express backend
├── packages/
│   ├── database/               # Prisma schema, migrations, seed
│   ├── shared/                 # Shared Zod schemas, types, constants
│   ├── eslint-config/          # Shared ESLint config
│   └── tsconfig/               # Shared TypeScript configs
├── docker/
│   ├── Dockerfile.web
│   ├── Dockerfile.api
│   └── docker-compose.yml
├── .github/workflows/
├── docs/
└── README.md
```

**Why monorepo?** A monorepo keeps frontend, backend, and shared validation schemas in one place so types stay in sync — a common enterprise pattern.

---

## 8. System Architecture

### 8.1 High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Browser / PWA"]
        WEB["Next.js Web App<br/>(Vercel)"]
    end

    subgraph Backend["API Layer"]
        API["Express API<br/>(Railway/VPS)<br/>+ node-cron scheduler"]
    end

    subgraph Data["Data Layer"]
        PG[(PostgreSQL)]
        S3[(Object Storage)]
    end

    WEB -->|"HTTPS REST /api/v1"| API
    API --> PG
    API --> S3
```

### 8.2 Request Flow (Authenticated API Call)

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant A as Express API
    participant P as Prisma/PostgreSQL

    B->>N: Navigate to /patients
    N->>B: Render Server Component shell
    B->>A: GET /api/v1/patients (Bearer accessToken)
    A->>A: Verify JWT, check RBAC permission
    A->>P: Query patients (exclude soft-deleted)
    P-->>A: Rows
    A-->>B: JSON response
    B->>B: TanStack Query cache update
    B->>B: Render Client Component table
```

### 8.3 Architectural Principles

| Principle | Implementation |
|-----------|----------------|
| **Separation of concerns** | Next.js handles UI/routing; Express handles business logic and data access |
| **Shared validation** | Zod schemas in `packages/shared` used by both apps |
| **Thin controllers, fat services** | Express routes delegate to service layer |
| **Repository pattern (optional)** | Prisma queries encapsulated in repository modules for complex domains |
| **Server Components first** | Use RSC for layouts, static lists, metadata; Client Components for interactivity |
| **Optimistic UI sparingly** | Use for low-risk updates; always reconcile with server |
| **Idempotent mutations** | Critical financial operations use idempotency keys |

### 8.4 Frontend Architecture (Next.js App Router)

```
apps/web/src/
├── app/
│   ├── (auth)/                 # Route group: login, forgot-password
│   │   ├── login/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/            # Authenticated shell
│   │   ├── layout.tsx          # Sidebar + header (Server Component)
│   │   ├── dashboard/page.tsx
│   │   ├── patients/
│   │   │   ├── page.tsx
│   │   │   ├── [id]/page.tsx
│   │   │   └── new/page.tsx
│   │   └── ...modules/
│   ├── api/                    # Optional BFF routes (minimal — prefer direct API)
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/                     # ShadCN primitives
│   ├── layout/                 # Sidebar, Header, Breadcrumbs
│   ├── forms/                  # Reusable form fields
│   ├── tables/                 # DataTable wrapper
│   └── modules/                # Feature-specific components
├── hooks/
├── lib/
│   ├── api-client.ts           # Axios/fetch wrapper with token refresh
│   ├── query-client.ts
│   └── utils.ts
├── providers/
│   └── app-providers.tsx       # QueryClient, Theme, Toast
└── types/
```

### 8.5 Backend Architecture (Express)

```
apps/api/src/
├── config/                     # Environment, database
├── modules/                    # Feature modules (vertical slices)
│   ├── auth/
│   │   ├── auth.routes.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.repository.ts
│   │   └── auth.schema.ts
│   ├── patients/
│   └── ...
├── middleware/
│   ├── authenticate.ts
│   ├── authorize.ts
│   ├── validate.ts
│   ├── rateLimiter.ts
│   └── errorHandler.ts
├── jobs/                       # node-cron schedules + job handlers
├── utils/
├── types/
└── app.ts
```

**Module pattern:** Each feature is a self-contained vertical slice (routes → controller → service → repository) — easy to navigate and test.

---

## 9. Project Structure & Development Standards

### 9.1 Naming Conventions

| Artifact | Convention | Example |
|----------|------------|---------|
| Files (TS) | kebab-case | `patient.service.ts` |
| React Components | PascalCase | `PatientTable.tsx` |
| Functions / variables | camelCase | `createInvoice` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_UPLOAD_SIZE` |
| Database tables | snake_case (Prisma @@map) | `patient_encounters` |
| Prisma models | PascalCase singular | `PatientEncounter` |
| API routes | kebab-case plural nouns | `/api/v1/lab-orders` |
| Enums (Prisma) | PascalCase enum, SCREAMING values | `InvoiceStatus.PAID` |
| Environment variables | SCREAMING_SNAKE_CASE | `DATABASE_URL` |

### 9.2 Coding Standards

- **TypeScript strict mode** enabled (`strict: true`)
- **No `any`** — use `unknown` and narrow
- **ESLint + Prettier** enforced via pre-commit hook
- **Import order:** external → internal packages → relative
- **Max function length:** ~50 lines; extract helpers when exceeded
- **Error handling:** custom `AppError` class with HTTP status codes
- **Async/await** only — no raw `.then()` chains in application code
- **Comments:** explain *why*, not *what*; JSDoc on public service methods

### 9.3 API Versioning Strategy

- Base path: `/api/v1/`
- Breaking changes require `/api/v2/`
- Deprecation header: `Sunset: <date>` on v1 endpoints when v2 launches
- Non-breaking additions (new optional fields) allowed in v1

### 9.4 Error Handling Standard

**What is a consistent error format?** Every API error returns the same JSON shape so the frontend can display messages predictably.

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid",
    "details": [
      { "field": "email", "message": "Invalid email format" }
    ],
    "requestId": "req_abc123"
  }
}
```

| HTTP Status | Code | When |
|-------------|------|------|
| 400 | `VALIDATION_ERROR` | Zod validation failure |
| 401 | `UNAUTHORIZED` | Missing/invalid token |
| 403 | `FORBIDDEN` | Insufficient permissions |
| 404 | `NOT_FOUND` | Resource not found |
| 409 | `CONFLICT` | Duplicate, optimistic lock failure |
| 422 | `BUSINESS_RULE_VIOLATION` | Domain rule failed (e.g., dispense expired batch) |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

### 9.5 Logging Standard

- **Structured JSON** via Pino
- Every request gets `requestId` (UUID) propagated via `X-Request-Id` header
- Log levels: `fatal`, `error`, `warn`, `info`, `debug`
- **Never log:** passwords, tokens, full credit card numbers, PHI in production info logs
- Audit-worthy actions also written to `AuditLog` table

### 9.6 Validation Strategy

1. **Transport validation** — Zod schemas at API boundary
2. **Business validation** — service layer checks (e.g., bed availability)
3. **Database constraints** — unique indexes, foreign keys, check constraints
4. **Shared schemas** — `packages/shared/src/schemas/` exported for frontend forms

### 9.7 Prisma Conventions

- All models include audit fields (see Section 15)
- Soft-deletable models include `deletedAt DateTime?`
- Use `@db.VarChar(n)` for bounded strings
- Use `Decimal` for money (`@db.Decimal(12, 2)`)
- Enums for fixed status values
- `@@index` on all foreign keys and common filter columns
- Migrations named descriptively: `20260629_add_patient_encounters`

### 9.8 Migration Strategy

1. Develop migration locally: `prisma migrate dev`
2. Review generated SQL in PR
3. CI runs `prisma migrate deploy` against staging
4. Production deploy runs migrations before app restart
5. **Never** edit applied migrations — create new ones
6. Seed script for development data only

---

## 10. UI/UX Design System

This section defines the complete visual and interaction language. The goal is a **premium SaaS aesthetic** — clean, confident, information-dense without clutter, comparable to products like Linear, Vercel, or Stripe Dashboard.

### 10.1 Design Philosophy

| Principle | Description |
|-----------|-------------|
| **Clarity over cleverness** | Every label, button, and message uses plain language |
| **Progressive disclosure** | Show essentials first; advanced options behind expandable sections |
| **Consistency** | Same patterns for lists, forms, tables, and actions across all modules |
| **Forgiveness** | Destructive actions require confirmation; soft-delete preferred |
| **Speed** | Keyboard shortcuts, command palette, optimistic feedback where safe |
| **Trust** | Accurate numbers, visible audit info, clear payment/balance states |
| **Calm defaults** | Sensible pre-fills reduce cognitive load |

### 10.2 Visual Identity

**Brand name:** DELTA HMS  
**Tagline (configurable per hospital):** *"Care. Clarity. Confidence."*  
**Logo placement:** Top-left sidebar (expanded), icon-only (collapsed)  
**Personality:** Professional healthcare + modern tech — not playful, not sterile

### 10.3 Color Palette

Use **CSS custom properties** in `globals.css` for theme switching.

#### Light Mode

| Token | HSL | Usage |
|-------|-----|-------|
| `--background` | `0 0% 100%` | Page background |
| `--foreground` | `222 47% 11%` | Primary text |
| `--card` | `0 0% 100%` | Card surfaces |
| `--primary` | `221 83% 53%` | Primary actions, links (#2563EB family) |
| `--primary-foreground` | `210 40% 98%` | Text on primary buttons |
| `--secondary` | `210 40% 96%` | Secondary buttons, chips |
| `--muted` | `210 40% 96%` | Subtle backgrounds |
| `--muted-foreground` | `215 16% 47%` | Secondary text, placeholders |
| `--accent` | `210 40% 96%` | Hover states |
| `--destructive` | `0 84% 60%` | Delete, void, critical errors |
| `--success` | `142 76% 36%` | Paid, completed, approved |
| `--warning` | `38 92% 50%` | Partial, expiring, pending |
| `--border` | `214 32% 91%` | Dividers, input borders |
| `--ring` | `221 83% 53%` | Focus rings |
| `--sidebar` | `222 47% 11%` | Sidebar background (dark sidebar in light mode) |
| `--sidebar-foreground` | `210 40% 98%` | Sidebar text |

#### Dark Mode

| Token | HSL | Usage |
|-------|-----|-------|
| `--background` | `222 47% 6%` | Page background |
| `--foreground` | `210 40% 98%` | Primary text |
| `--card` | `222 47% 9%` | Card surfaces |
| `--primary` | `217 91% 60%` | Primary actions |
| `--muted` | `217 33% 17%` | Subtle backgrounds |
| `--border` | `217 33% 17%` | Borders |
| `--sidebar` | `222 47% 5%` | Sidebar |

#### Semantic Status Colors

| Status | Light BG | Text | Use Case |
|--------|----------|------|----------|
| Paid / Active | `hsl(142 76% 95%)` | `--success` | Invoice paid, active patient |
| Partial / Warning | `hsl(38 92% 95%)` | `--warning` | Partial payment, expiring stock |
| Unpaid / Critical | `hsl(0 84% 95%)` | `--destructive` | Overdue invoice, expired medicine |
| Draft / Neutral | `hsl(210 40% 96%)` | `--muted-foreground` | Draft records |

### 10.4 Typography

**Font stack:** `Inter` (Google Fonts) — primary; `JetBrains Mono` — monospace (IDs, codes)

| Token | Size | Weight | Line Height | Use |
|-------|------|--------|-------------|-----|
| `text-xs` | 12px | 400 | 16px | Captions, timestamps |
| `text-sm` | 14px | 400 | 20px | Body, table cells, form labels |
| `text-base` | 16px | 400 | 24px | Default body |
| `text-lg` | 18px | 600 | 28px | Section headings |
| `text-xl` | 20px | 600 | 28px | Page subtitles |
| `text-2xl` | 24px | 700 | 32px | Page titles |
| `text-3xl` | 30px | 700 | 36px | Dashboard KPI numbers |

**Rules:**
- Page title: `text-2xl font-bold tracking-tight`
- Table headers: `text-xs font-medium uppercase text-muted-foreground`
- Patient/clinical IDs: `font-mono text-sm`
- Minimum body size: 14px (accessibility)

### 10.5 Spacing System

Tailwind default scale (4px base). Standard page layout:

| Element | Spacing |
|---------|---------|
| Page padding | `p-6` (24px) desktop; `p-4` mobile |
| Card padding | `p-6` |
| Form field gap | `gap-4` (16px) |
| Section gap | `space-y-6` |
| Table cell padding | `px-4 py-3` |
| Sidebar width (expanded) | `256px` (`w-64`) |
| Sidebar width (collapsed) | `64px` (`w-16`) |
| Header height | `56px` (`h-14`) |

### 10.6 Icon System

**Library:** Lucide React (consistent with ShadCN/UI)

| Context | Icon | Size |
|---------|------|------|
| View | `Eye` | 16px in tables, 20px in buttons |
| Create | `Plus` | 20px |
| Update | `Pencil` | 16px |
| Delete | `Trash2` | 16px |
| Print/Export | `Printer` / `Download` | 16px |
| Approve | `CheckCircle` | 16px |
| Search | `Search` | 20px |
| Notifications | `Bell` | 20px |
| Command palette | `Command` | 16px |

**Rules:** Icons always paired with text on primary buttons; icon-only buttons require `aria-label`.

### 10.7 Responsive Breakpoints

| Breakpoint | Min Width | Layout Behavior |
|------------|-----------|-----------------|
| `sm` | 640px | Stack → 2-column forms |
| `md` | 768px | Sidebar collapsible; tables horizontal scroll |
| `lg` | 1024px | Full sidebar; multi-column dashboard |
| `xl` | 1280px | Wide data tables without scroll |
| `2xl` | 1536px | Max content width `1400px` centered |

**Mobile-first strategy:** Design core flows for 375px width first (patient search, quick invoice). Desktop adds density — more columns, split views, keyboard shortcuts.

### 10.8 Accessibility (WCAG 2.1 Level AA)

| Requirement | Implementation |
|-------------|----------------|
| Color contrast | ≥ 4.5:1 text; ≥ 3:1 large text and UI components |
| Keyboard navigation | All interactive elements focusable; visible focus ring (`ring-2 ring-ring`) |
| Skip link | "Skip to main content" on every page |
| ARIA labels | Icon buttons, live regions for toasts |
| Form labels | Every input has visible `<Label>` or `aria-label` |
| Error association | `aria-describedby` linking errors to fields |
| Motion | Respect `prefers-reduced-motion`; disable non-essential animations |
| Screen reader | Table captions, landmark regions (`nav`, `main`, `aside`) |
| Focus trap | Modals and dialogs trap focus; Escape closes |

### 10.9 Loading States

| Context | Pattern |
|---------|---------|
| Full page | Centered spinner + "Loading..." text |
| Dashboard cards | Skeleton cards matching final layout |
| Data tables | Skeleton rows (5 rows default) |
| Form submit | Button shows spinner + "Saving..."; fields disabled |
| Inline refresh | Subtle spinner in table header |
| Route transition | Next.js `loading.tsx` with skeleton per route |

### 10.10 Empty States

Every list view includes an empty state with:
1. Illustration or icon (muted)
2. Headline: "No [patients/invoices/...] yet"
3. Description: one sentence explaining how to get started
4. Primary CTA button: "Create [Resource]"

Example (Patients): *"Register your first patient to start building clinical records."* → **[+ New Patient]**

### 10.11 Error States

| Type | UI Pattern |
|------|------------|
| Form field error | Red border + message below field |
| API error (page) | Alert banner at top with retry button |
| API error (inline) | Toast notification (destructive variant) |
| 404 | Full-page "Not found" with link to dashboard |
| 403 | Full-page "Access denied" with explanation |
| Network offline | Persistent banner: "Connection lost. Retrying..." |
| Session expired | Redirect to login with message |

### 10.12 Skeleton Loaders

Use ShadCN `Skeleton` component. Match exact dimensions of loaded content:
- Table: header row + 5 body rows
- Profile: avatar circle + 3 text lines
- KPI cards: rectangle matching card height

### 10.13 Toast Notifications

**Library:** ShadCN Sonner

| Variant | Duration | Use |
|---------|----------|-----|
| Success | 4s | "Patient created successfully" |
| Error | 8s (dismissible) | API failures |
| Warning | 6s | Partial save, approaching limit |
| Info | 4s | Background job started |

Position: bottom-right desktop; top mobile. Max 3 visible.

### 10.14 Modal Guidelines

| Rule | Detail |
|------|--------|
| Size | `sm` (400px), `md` (560px), `lg` (720px), `xl` (900px) |
| Title | Action-oriented: "Record Payment", not "Payment Modal" |
| Footer | Cancel (secondary, left) + Primary action (right) |
| Destructive | Primary button uses destructive variant |
| Scroll | Body scrolls; header/footer fixed |
| Close | X button + Escape + click outside (non-destructive only) |
| Focus | Auto-focus first input; trap focus |

Use **Sheet** (slide-over) for secondary detail views on desktop; full modal on mobile.

### 10.15 Dashboard Layouts

**Owner/Admin Dashboard:**
```
┌─────────────────────────────────────────────────────────┐
│ Header: Search | Command ⌘K | Notifications | Profile   │
├──────────┬──────────────────────────────────────────────┤
│ Sidebar  │  KPI Row (4 cards): Revenue | Expenses |     │
│          │  Receivables | New Patients                  │
│          │  ┌─────────────────┬──────────────────────┐  │
│          │  │ Revenue Chart   │ Action Items List    │  │
│          │  └─────────────────┴──────────────────────┘  │
│          │  ┌─────────────────┬──────────────────────┐  │
│          │  │ Recent Invoices │ Low Stock / Expiry     │  │
│          │  └─────────────────┴──────────────────────┘  │
└──────────┴──────────────────────────────────────────────┘
```

**Role-aware:** Each role sees a different dashboard configuration (see Module 18.22).

### 10.16 Sidebar Behavior

| State | Behavior |
|-------|----------|
| Expanded (desktop) | Icons + labels; grouped by section |
| Collapsed | Icons only; tooltip on hover |
| Mobile | Hidden; hamburger opens Sheet overlay |
| Active item | `bg-sidebar-accent` + primary left border |
| Sections | Clinical, Operations, Finance, Administration |
| Persistence | Collapse state saved in `localStorage` |

### 10.17 Navigation Flow

1. **Primary nav:** Sidebar modules
2. **Secondary nav:** Tabs within module (e.g., Patients → All | Inpatients | Archived)
3. **Breadcrumbs:** Always visible below header on detail/edit pages
4. **Back navigation:** Browser back supported; breadcrumb links preferred

**Breadcrumb example:** `Dashboard > Patients > PAT-2026-0042 > Edit`

### 10.18 Search Experience

**Global search (header):**
- Trigger: click search bar or `Ctrl+K` / `⌘+K`
- Opens command palette overlay
- Searches: patients, invoices, doctors, medicines, lab orders (by ID, name, phone)
- Results grouped by type; arrow keys navigate; Enter opens result
- Recent searches stored locally (last 10)

**Module-level search:**
- Debounced 300ms
- Minimum 2 characters
- Clear button (X) when populated
- Search persists in URL query params: `?q=ahmed&page=1`

### 10.19 Filtering

- Filters displayed as horizontal chip row above tables
- "Filters" button opens popover with all filter fields
- Active filters shown as removable badges
- "Clear all" link when ≥1 filter active
- Filter state synced to URL: `?status=unpaid&from=2026-06-01`

### 10.20 Pagination

- Default page size: 20 (options: 10, 20, 50, 100)
- Show: "Showing 1–20 of 342 results"
- Controls: Previous | Page numbers (max 5 visible) | Next
- URL param: `?page=2&limit=20`
- Keyboard: not required but nice-to-have

### 10.21 Data Tables

**Standard table features (all list views):**
- Sortable columns (click header; arrow indicator)
- Row hover highlight
- Row click → detail page (except action column)
- Checkbox selection for bulk actions (where applicable)
- Sticky header on scroll
- Action column (right): icon buttons per standard verbs
- Responsive: horizontal scroll on mobile; priority columns first
- Empty, loading, error states per sections 10.9–10.11

**Component:** TanStack Table + ShadCN Table wrapper (`DataTable`)

### 10.22 Form UX

| Rule | Detail |
|------|--------|
| Layout | 1 column mobile; 2 column desktop for short fields |
| Required fields | Asterisk + `required` attribute |
| Labels | Above inputs (not placeholder-only) |
| Placeholders | Example values, not labels |
| Help text | Below field, `text-muted-foreground text-sm` |
| Sections | `<fieldset>` with legend for grouped fields |
| Save | Sticky footer on long forms: Cancel + Save |
| Dirty state | Warn on navigate away if unsaved changes |
| Auto-save | Not used (explicit save preferred for clinical/financial data) |

### 10.23 Validation UX

- Validate on blur for individual fields
- Validate all on submit
- Scroll to first error on submit failure
- Summary alert at top: "Please fix 3 errors below"
- Async validation (duplicate phone): show inline spinner then message
- Success checkmark on valid field (optional, subtle)

### 10.24 Confirmation Dialogs

| Action | Dialog Content |
|--------|----------------|
| Delete (soft) | "Are you sure you want to delete [name]? This can be restored by an administrator." |
| Void invoice | "Void invoice INV-2026-0042? Reason required." + textarea |
| Hard delete | Admin must type record ID to confirm |
| Sign out all devices | "This will sign you out everywhere." |

Use ShadCN `AlertDialog` — not browser `confirm()`.

### 10.25 Animation Guidelines

**Library:** Tailwind + `tailwindcss-animate` (ShadCN default)

| Animation | Duration | Easing |
|-----------|----------|--------|
| Modal enter/exit | 200ms | ease-out |
| Toast slide | 300ms | ease |
| Sidebar collapse | 200ms | ease-in-out |
| Skeleton pulse | 2s | infinite |
| Page transitions | None (keep snappy) |

Respect `prefers-reduced-motion: reduce` — disable all animations.

### 10.26 Dark Mode / Light Mode

- Toggle in user menu (header) + System option
- Storage: `localStorage` key `theme` + `next-themes` provider
- Default: System preference
- All components use CSS variables — no hardcoded colors
- Charts adapt colors for dark mode (lighter stroke fills)
- Print always uses light theme

### 10.27 Standard Action Vocabulary

Every module list/detail view uses identical verbs:

| Verb | Icon | Color | Meaning |
|------|------|-------|---------|
| **View** | Eye | Neutral | Read-only detail |
| **Create** | Plus | Primary | New record |
| **Update** | Pencil | Amber/neutral | Edit existing |
| **Delete** | Trash2 | Destructive | Soft-delete (default) |
| **Print** | Printer | Neutral | Print / PDF export |
| **Approve** | CheckCircle | Success | Approve pending action |

**Rules:**
- Same order in every toolbar: View | Create | Update | Delete | Print | Approve
- Hidden (not disabled) when user lacks permission
- No synonyms ("Edit" → always "Update")

---

## 11. Authentication & Session Management

### 11.1 Overview

Authentication proves *who you are*. The system uses **email + password** login with **JWT access tokens** (short-lived) and **refresh tokens** (long-lived, rotatable). There is **no public self-registration** — administrators create all staff accounts.

### 11.2 Token Strategy

| Token | Lifetime | Storage (Web) | Purpose |
|-------|----------|-------------|---------|
| Access Token | 15 minutes | Memory (JS variable) or httpOnly cookie | API authorization |
| Refresh Token | 7 days | httpOnly secure cookie (`SameSite=Strict`) | Obtain new access token |

**Refresh Token Rotation:** Each time a refresh token is used, the server issues a new refresh token and invalidates the old one. If a revoked refresh token is reused, all sessions for that user are terminated (potential theft detected).

### 11.3 Authentication Flows

#### Login
1. User submits email + password
2. Server validates credentials (bcrypt compare)
3. Check account status (active, not locked, email verified)
4. Issue access token + refresh token
5. Store refresh token hash in `RefreshToken` table
6. Return user profile + permissions + access token
7. Set refresh token httpOnly cookie

#### Token Refresh
1. Client detects 401 or proactive refresh (13 min interval)
2. POST `/api/v1/auth/refresh` with refresh cookie
3. Server validates, rotates refresh token, returns new access token

#### Logout
1. POST `/api/v1/auth/logout`
2. Revoke current refresh token
3. Clear cookies client-side

#### Logout All Devices
1. POST `/api/v1/auth/logout-all`
2. Revoke all refresh tokens for user
3. Audit log entry

### 11.4 Password Policy

| Rule | Value |
|------|-------|
| Minimum length | 8 characters |
| Complexity | At least 1 uppercase, 1 lowercase, 1 digit |
| Hashing | bcrypt, cost factor 12 |
| Force change | On first login for new staff |
| History | Prevent reuse of last 3 passwords |

### 11.5 Account Security Features

- **Failed login lockout:** 5 failures → 15-minute lock
- **Email OTP verification:** Required for new accounts and password reset
- **Email notifications:** Password changed, new device login
- **Optional 2FA (email OTP):** For Administrator role
- **Idle timeout:** Configurable (default 30 min) — client redirects to login
- **Session list:** User can view active sessions (device, IP, last active)

### 11.6 Email Verification (OTP)

- 6-digit OTP sent to registered email
- Expiry: configurable (default 10 minutes)
- Resend cooldown: 60 seconds
- Max attempts: 5 per OTP
- Email-only (no SMS)

---

## 12. Authorization & RBAC

### 12.1 Overview

**Authorization** determines *what you can do* after login. The system uses **Role-Based Access Control (RBAC)** with configurable permissions.

**Simple explanation:** A receptionist can create invoices but cannot delete staff accounts. A pharmacist can manage stock but cannot void invoices. These rules are enforced on both frontend (hide buttons) and backend (reject API calls).

### 12.2 Role Hierarchy

| Role | Code | Description |
|------|------|-------------|
| Administrator | `ADMIN` | Full system access |
| Doctor | `DOCTOR` | Clinical records, own patients |
| Receptionist | `RECEPTIONIST` | Patients, billing, payments |
| Pharmacist | `PHARMACIST` | Pharmacy inventory, dispensing |
| Lab Technician | `LAB_TECH` | Lab orders and results |
| Radiologist | `RADIOLOGIST` | Imaging orders and reports |
| Accountant | `ACCOUNTANT` | Finance, expenses, reports |
| Nurse | `NURSE` | Admissions, vitals, bed status |
| HR Manager | `HR_MANAGER` | Staff scheduling, leave |

Users may have **multiple roles** (e.g., Doctor + Admin).

### 12.3 Permission Model

Permissions follow the pattern: `{module}.{action}`

**Actions:** `view`, `create`, `update`, `delete`, `print`, `approve`

**Examples:**
- `patient.view`
- `invoice.create`
- `invoice.void` (maps to delete with business rules)
- `report.financial.view`
- `profit.view`
- `profit.withdraw`
- `profit.disburse`

### 12.4 Permission Matrix (Baseline)

| Module | Admin | Doctor | Receptionist | Pharmacist | Lab Tech | Radiologist | Accountant | Nurse | HR |
|--------|:-----:|:------:|:------------:|:----------:|:--------:|:-----------:|:----------:|:-----:|:--:|
| Staff Management | ✓ | — | — | — | — | — | — | — | — |
| Hospital Settings | ✓ | — | — | — | — | — | — | — | — |
| Roles & Permissions | ✓ | — | — | — | — | — | — | — | — |
| Departments | ✓ | V | V | — | — | — | — | V | V |
| Patients | ✓ | V/C/U | V/C/U | V | V | V | V | V/C/U | — |
| Medical Records | ✓ | V/C/U | V | V | V | V | — | V/C/U | — |
| Doctors | ✓ | V (own) | V | — | — | — | — | V | — |
| Prescriptions | ✓ | V/C/U | V | V/C | — | — | — | V | — |
| Lab Orders | ✓ | V/C | V/C | — | V/U/P | — | — | V | — |
| Radiology | ✓ | V/C | V/C | — | — | V/U/P | — | V | — |
| Pharmacy | ✓ | V | V | V/C/U | V | — | V | V | — |
| Beds & Admissions | ✓ | V | V/C | — | — | — | — | V/C/U | — |
| Invoices | ✓ | V | V/C/P | V/C/P | — | — | V/P | — | — |
| Invoice Void | ✓ | — | — | — | — | — | — | — | — |
| Payments | ✓ | — | V/C/P | V/C/P | — | — | V/C/P | — | — |
| Refunds | ✓/A | — | — | — | — | — | V/C | — | — |
| Insurance Claims | ✓ | V | V/C/U | — | — | — | V | — | — |
| Expenses | ✓ | — | — | — | — | — | V/C/U/P | — | — |
| Income | ✓ | — | — | — | — | — | V | — | — |
| Profit Management | ✓ | — | — | — | — | — | V/W/D | — | — |
| Financial Reports | ✓ | — | — | — | — | — | V/P | — | — |
| Operational Reports | ✓ | V/P | V/P | V/P | V/P | V/P | V/P | V/P | V/P |
| Staff Scheduling | ✓ | V | — | — | — | — | — | V | V/C/U |
| Leave Management | ✓ | V/C | — | — | — | — | — | V/C | V/A |
| Audit Log | ✓ | — | — | — | — | — | V | — | — |
| Categories & Items | ✓ | — | — | — | — | — | V | — | — |
| File Management | ✓ | V/C/U | V/C | V/C | V/C/U | V/C/U | V/C | V/C | V/C |
| Notifications | Own | Own | Own | Own | Own | Own | Own | Own | Own |
| Backup Settings | ✓ | — | — | — | — | — | — | — | — |

**Legend:** ✓ = full CRUD where applicable; V/C/U/P = view/create/update/print; V/W/D = view/withdraw/disburse salary; ✓/A = approve; — = no access; "own" = scoped to own records

### 12.5 Admin Permission Configuration

Administrators can override the baseline matrix from **Settings → Roles & Permissions**:
- Toggle any `{module}.{action}` per role
- Changes take effect on next API call (permissions included in JWT claims, refreshed on token refresh)
- Permission changes logged in audit trail

### 12.6 Authorization Middleware (Backend)

```typescript
// Usage: authorize('invoice.create')
// 1. Extract user from JWT
// 2. Load user's roles → permissions (in-memory TTL cache, 5 min)
// 3. Check required permission
// 4. 403 if missing
```

### 12.7 Resource-Level Authorization

Some permissions are scoped:
- `doctor.view.own` — doctors see only their linked doctor profile
- `medical-record.update.own` — doctor updates only their encounters
- Clinical notes marked "private" visible only to author + admin

---

## 13. Security Requirements

### 13.1 Authentication Security

| Control | Implementation |
|---------|----------------|
| Password hashing | bcrypt (cost 12) |
| JWT signing | RS256 (asymmetric) or HS256 with 256-bit secret |
| Token storage | Access in memory; refresh in httpOnly Secure SameSite=Strict cookie |
| Refresh rotation | New refresh token on every refresh; reuse detection |
| Session revocation | Refresh token table with `revokedAt` |

### 13.2 Input Validation & Injection Prevention

| Threat | Mitigation |
|--------|------------|
| SQL Injection | Prisma parameterized queries only; no raw SQL except vetted migrations |
| XSS | React auto-escaping; sanitize rich text if added; CSP headers |
| NoSQL Injection | N/A (PostgreSQL) |
| Path traversal | Validate file paths; UUID filenames |
| Mass assignment | Zod schemas whitelist allowed fields |

### 13.3 CSRF Strategy

- **API uses Bearer tokens** for access (not cookie-based auth for API calls from SPA)
- Refresh token cookie is `SameSite=Strict` — CSRF not applicable for refresh endpoint
- If cookie-based access token used: implement CSRF double-submit token

### 13.4 CORS

```typescript
// Production
origin: process.env.FRONTEND_URL  // e.g., https://hms.example.com
credentials: true
methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Idempotency-Key']
```

### 13.5 Rate Limiting

| Endpoint Group | Limit |
|----------------|-------|
| Login | 5 requests / 15 min per IP |
| OTP send | 3 requests / 15 min per email |
| General API | 100 requests / min per user |
| Report export | 10 requests / hour per user |
| File upload | 20 requests / hour per user |

Implementation: `express-rate-limit` with default in-memory store (sufficient for single-hospital, single-instance deployment).

### 13.6 Security Headers (Helmet)

```
Content-Security-Policy: default-src 'self'; ...
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
```

### 13.7 Audit Logging (Security Events)

Always audit:
- Login success/failure
- Password change/reset
- Permission changes
- Invoice void
- Refund approval
- Profit withdrawal recorded
- Salary disbursement recorded
- Failed authorization attempts
- Backup restore initiated

### 13.8 Data Protection

- PHI (Protected Health Information) encrypted at rest (PostgreSQL provider encryption)
- TLS 1.2+ for all transit
- File uploads scanned for MIME type (not extension)
- Max upload size: **4 MB** (fixed; enforced on client and server via `MAX_UPLOAD_SIZE`)
- Secrets in environment variables only — never committed

---

## 14. Non-Functional Requirements

### 14.1 Performance

| Metric | Target |
|--------|--------|
| API P95 response (simple GET) | < 200 ms |
| API P95 response (complex report) | < 3 s |
| Search P95 | < 500 ms |
| Initial page load (LCP) | < 2.5 s |
| Time to Interactive | < 3.5 s |
| Database connection pool | 10–20 connections |

**Optimizations:**
- PostgreSQL indexes on filter columns
- TanStack Query staleTime: 30s for lists, 5min for settings
- Pagination mandatory on lists > 50 records
- Report generation async via PostgreSQL `BackgroundJob` queue for large exports
- Next.js image optimization for logos/avatars

### 14.2 Scalability

- Stateless API — horizontal scaling behind load balancer (optional; default single instance)
- PostgreSQL for all persistent data including async job queue
- In-memory TTL cache for RBAC permissions and rate-limit counters (per API instance)
- Object storage for files (not database blobs)

### 14.3 Reliability

- Database transactions for financial operations (invoice + stock + income)
- Idempotency keys for payment creation
- Optimistic locking (`version` column) on concurrent edits
- Health check endpoint: `GET /api/v1/health`

### 14.4 Availability

- Target: 99.5% uptime (portfolio/staging); 99.9% production goal
- Graceful degradation: dashboard shows cached data if API slow
- Maintenance mode page configurable

### 14.5 Maintainability

- Modular vertical slices
- 80%+ test coverage on service layer (target)
- OpenAPI documentation auto-generated
- ADR (Architecture Decision Records) in `docs/adr/`

### 14.6 SEO

- Public pages only: login page `noindex`
- Authenticated app: `noindex, nofollow` via robots meta
- Not applicable for internal HMS — SEO is minimal

### 14.7 Monitoring & Observability

| Tool | Purpose |
|------|---------|
| Pino + log aggregation | Structured logs (Axiom, Datadog, or Railway logs) |
| Sentry | Error tracking (frontend + backend) |
| Uptime monitor | Ping `/api/v1/health` every 60s |
| PostgreSQL metrics | Connection count, slow queries |

### 14.8 Backup & Disaster Recovery

| Item | Strategy |
|------|----------|
| PostgreSQL | Daily automated backups (provider-native); retain 30 days |
| Point-in-time recovery | Enable WAL archiving (production) |
| Object storage | Versioning enabled |
| Recovery Time Objective (RTO) | < 4 hours |
| Recovery Point Objective (RPO) | < 24 hours |
| Backup verification | Weekly restore test to staging |

### 14.9 Responsiveness

- All modules usable on tablet (768px+)
- Critical flows usable on phone (375px): patient lookup, payment recording
- Print layouts always A4 optimized

---

## 15. Database Design Standards

### 15.1 Universal Audit Fields

Every business table includes:

```prisma
model Example {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  createdById String? @map("created_by_id")
  updatedById String? @map("updated_by_id")
  deletedAt DateTime? @map("deleted_at")  // soft delete where applicable

  createdBy User? @relation("CreatedBy", fields: [createdById], references: [id])
  updatedBy User? @relation("UpdatedBy", fields: [updatedById], references: [id])

  @@map("examples")
}
```

### 15.2 Soft Delete Strategy

- **Soft delete** (set `deletedAt`): patients, staff, doctors, medicines, categories, invoices (void uses status, not delete)
- **Hard delete prohibited** for: audit logs, financial records, payments
- **Queries default:** `where: { deletedAt: null }`
- **Restore:** admin can clear `deletedAt` within 90 days

### 15.3 Money & Numbers

- All monetary values: `Decimal @db.Decimal(12, 2)`
- Never use `Float` for money
- Currency stored in hospital settings; amounts assumed in default currency

### 15.4 ID Generation

| Entity | Format | Generation |
|--------|--------|------------|
| Internal PK | CUID | Prisma `@default(cuid())` |
| Patient ID | `PAT-YYYY-NNNN` | Backend sequence |
| Invoice | `INV-YYYY-NNNN` | Backend sequence (configurable prefix) |
| Debit Voucher | `DV-YYYY-NNNN` | Backend sequence |
| Lab Order | `LAB-YYYY-NNNN` | Backend sequence |
| Admission | `ADM-YYYY-NNNN` | Backend sequence |
| Prescription | `RX-YYYY-NNNN` | Backend sequence |

Sequences stored in `DocumentSequence` table (see Section 19).

### 15.5 Indexing Guidelines

- Index all foreign keys
- Composite indexes for common filters: `(status, createdAt)`, `(patientId, createdAt DESC)`
- Full-text search: PostgreSQL `tsvector` on patient name, phone (optional Phase 2)
- Partial indexes: `WHERE deleted_at IS NULL`

### 15.6 Normalization

- 3NF minimum for transactional tables
- Denormalized snapshots on invoices (item name, price at time of billing) for historical accuracy
- JSON columns sparingly — prefer relational for queryable data

---

## 16. API Design Standards

### 16.1 REST Conventions

| Rule | Standard |
|------|----------|
| Base URL | `https://api.example.com/api/v1` |
| Resource naming | Plural nouns, kebab-case: `/patients`, `/lab-orders` |
| HTTP methods | GET (read), POST (create), PUT (full update), PATCH (partial), DELETE (soft delete) |
| Status codes | 200 OK, 201 Created, 204 No Content, 4xx client, 5xx server |
| Pagination | Cursor or offset: `?page=1&limit=20` |
| Sorting | `?sort=-createdAt` (- prefix = descending) |
| Filtering | Query params: `?status=active&departmentId=xxx` |
| Include relations | `?include=department,assignedDoctor` (sparse fieldsets) |
| Idempotency | `X-Idempotency-Key` header on POST payments, invoices |

### 16.2 Standard Response Envelope

**Success (single resource):**
```json
{
  "success": true,
  "data": { /* resource */ },
  "meta": { "requestId": "req_abc123" }
}
```

**Success (list):**
```json
{
  "success": true,
  "data": [ /* items */ ],
  "meta": {
    "requestId": "req_abc123",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 342,
      "totalPages": 18
    }
  }
}
```

### 16.3 Authentication Header

```
Authorization: Bearer <access_token>
```

### 16.4 Common Query Parameters (All List Endpoints)

| Param | Type | Description |
|-------|------|-------------|
| `page` | integer | Page number (default 1) |
| `limit` | integer | Items per page (default 20, max 100) |
| `sort` | string | Sort field, prefix `-` for desc |
| `q` | string | Search query |
| `from` | ISO date | Date range start |
| `to` | ISO date | Date range end |

---

## 17. Module Index

| # | Module | Purpose |
|---|--------|---------|
| M01 | Authentication & Access | Sign in, tokens, password, sessions |
| M02 | User & Staff Management | Staff accounts, profiles, activation |
| M03 | Roles & Permissions | RBAC configuration |
| M04 | Hospital Profile & Settings | Branding, locale, operational defaults |
| M05 | Department Management | Hospital departments/units |
| M06 | Patient Management | Registration, profile, search |
| M07 | Medical Records (EMR) | Encounters, vitals, notes, diagnoses |
| M08 | Doctor Management | Directory, fees, revisit policies |
| M09 | Prescription Management | Rx creation, dispensing linkage |
| M10 | Laboratory Management | Catalog, orders, results, reports |
| M11 | Radiology Management | Imaging orders, reports, attachments |
| M12 | Pharmacy & Inventory | Medicines, batches, FEFO, suppliers |
| M13 | Billing & Invoices | Invoice builder, discount engine, QR |
| M14 | Payments & Receipts | Collections, partial pay, refunds |
| M15 | Insurance Claims | Manual claim tracking |
| M16 | Admission & Bed Management | IPD workflow, bed occupancy |
| M17 | Expense & Debit Vouchers | Outflows, recurring expenses |
| M18 | Income Tracking | Revenue ledger |
| M19 | Accounting & Financial Summary | Cash book, P&L, period locking |
| M20 | Category & Item Management | Billable/spendable catalogs |
| M21 | Staff Scheduling | Shift planning |
| M22 | Leave Management | Leave requests and approval |
| M23 | Reports & Analytics | Operational and financial reports |
| M24 | Dashboard | Role-aware KPI overview |
| M25 | Notifications & Alerts | In-app and email alerts |
| M26 | Audit Log & Activity History | Immutable action log |
| M27 | File Management | Attachments, scanned documents |
| M28 | Global Search & Command Palette | Cross-module search |
| M29 | Import & Export | CSV/Excel bulk operations |
| M30 | Print & Document Center | PDF generation, print templates |
| M31 | Backup & System Health | Backup status, health monitoring |
| M32 | Profit Management | Profit balance, withdrawals, salary disbursement |

---

## 18. Detailed Module Specifications

Each module includes: overview, features, user workflows, database entities, API endpoints, authorization, and validation rules.

---

### M01 — Authentication & Access

#### Overview
Secure entry point controlling identity and session lifecycle.

#### Features
1. Sign in (email + password, remember me)
2. Sign out (current session / all devices)
3. Password change (authenticated)
4. Forgot password (email OTP → reset)
5. Email verification OTP for new accounts
6. Account lockout after failed attempts
7. Session listing and revocation
8. Optional admin 2FA (email OTP)

#### Key Workflows
- **Morning sign-in:** Receptionist logs in once, works full shift
- **Password reset:** Staff requests reset → OTP email → new password without admin
- **Offboarding:** Admin deactivates account → all refresh tokens revoked

#### Database Entities
- `User` (credentials, status, lockout fields)
- `RefreshToken` (token hash, expiresAt, revokedAt, userAgent, ipAddress)
- `EmailOtp` (code hash, purpose, expiresAt, attempts)
- `PasswordHistory` (userId, passwordHash)

#### API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/login` | Public | Login |
| POST | `/auth/refresh` | Cookie | Rotate tokens |
| POST | `/auth/logout` | Bearer | Logout current |
| POST | `/auth/logout-all` | Bearer | Logout all sessions |
| POST | `/auth/forgot-password` | Public | Send reset OTP |
| POST | `/auth/reset-password` | Public | Reset with OTP |
| POST | `/auth/change-password` | Bearer | Change password |
| POST | `/auth/verify-email` | Public/Bearer | Verify OTP |
| POST | `/auth/resend-otp` | Public | Resend OTP |
| GET | `/auth/sessions` | Bearer | List active sessions |
| DELETE | `/auth/sessions/:id` | Bearer | Revoke session |

#### Validation Rules
- Email: valid format, max 255 chars
- Password: policy per Section 11.4
- OTP: 6 digits

#### Authorization
- Public: login, forgot-password, reset-password, verify-email, resend-otp
- Authenticated: all others

---

### M02 — User & Staff Management

#### Overview
Administrator control center for staff lifecycle.

#### Features
1. Staff directory (search, filter by role/status/department)
2. Create staff account (welcome email + OTP)
3. Update profile (photo, contact, department)
4. Activate / deactivate
5. Soft delete with safeguards (cannot delete last admin)
6. Multi-role assignment
7. Staff activity snapshot (last login, recent actions)
8. Link user to doctor profile where applicable

#### Database Entities
- `User` (extends auth fields: firstName, lastName, phone, gender, employeeId, avatarUrl, status)
- `UserRole` (userId, roleId — many-to-many)
- `UserDepartment` (optional)

#### API Endpoints

| Method | Endpoint | Auth | Permission |
|--------|----------|------|------------|
| GET | `/staff` | Bearer | `staff.view` |
| GET | `/staff/:id` | Bearer | `staff.view` |
| POST | `/staff` | Bearer | `staff.create` |
| PATCH | `/staff/:id` | Bearer | `staff.update` |
| DELETE | `/staff/:id` | Bearer | `staff.delete` |
| POST | `/staff/:id/activate` | Bearer | `staff.update` |
| POST | `/staff/:id/deactivate` | Bearer | `staff.update` |
| GET | `/staff/:id/activity` | Bearer | `staff.view` |

#### Request: Create Staff
```json
{
  "firstName": "Sadia",
  "lastName": "Begum",
  "email": "sadia@hospital.com",
  "phone": "+8801712345678",
  "gender": "FEMALE",
  "roleIds": ["role_receptionist"],
  "departmentId": "dept_reception",
  "employeeId": "EMP-001",
  "temporaryPassword": "TempPass1!"
}
```

---

### M03 — Roles & Permissions

#### Overview
Configurable RBAC management.

#### Features
1. List predefined roles
2. View permission matrix per role
3. Toggle permissions (admin only)
4. Custom role creation (optional Phase 2 — v1 uses fixed roles with configurable permissions)

#### Database Entities
- `Role` (code, name, description)
- `Permission` (code, module, action, description)
- `RolePermission` (roleId, permissionId)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/roles` | `role.view` |
| GET | `/roles/:id/permissions` | `role.view` |
| PUT | `/roles/:id/permissions` | `role.update` |

---

### M04 — Hospital Profile & Settings

#### Overview
Single source of truth for hospital identity and system behavior.

#### Features
1. Hospital profile (name, logo, address, contact, license)
2. Currency & localization (BDT default, date format)
3. Invoice/voucher numbering format
4. Tax/VAT defaults
5. Operational defaults (low-stock threshold, expiry warning window, revisit window)
6. System preferences (idle timeout, theme default, OTP expiry)
7. Developer footer (one-time setup, permanently locked — see M30)
8. Email/SMTP configuration (admin only)

#### Database Entities
- `HospitalSettings` (singleton row, id=1)
- `DocumentSequence` (type, prefix, year, lastNumber)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/settings/hospital` | `settings.view` |
| PATCH | `/settings/hospital` | `settings.update` |
| GET | `/settings/system` | `settings.view` |
| PATCH | `/settings/system` | `settings.update` |
| POST | `/settings/logo` | `settings.update` |

---

### M05 — Department Management

#### Overview
Organizational units: OPD, IPD, Pharmacy, Laboratory, Radiology, HR, etc.

#### Features
1. CRUD departments
2. Assign department head (staff user)
3. Active/inactive status
4. Link staff and doctors to departments

#### Database Entities
- `Department` (name, code, description, headUserId, isActive)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/departments` | `department.view` |
| POST | `/departments` | `department.create` |
| PATCH | `/departments/:id` | `department.update` |
| DELETE | `/departments/:id` | `department.delete` |

---

### M06 — Patient Management

#### Overview
Clinical and demographic record-of-truth for all treated individuals.

#### Features
1. Patient registration (demographics, emergency contact, blood group, ID proof)
2. Auto-generated Patient ID
3. Live search (name, phone, ID)
4. 360° profile (visits, invoices, labs, prescriptions, admissions, allergies)
5. Duplicate detection on phone number
6. Patient type: Outpatient / Inpatient
7. Soft delete / archive
8. Export CSV/Excel

#### Database Entities
- `Patient` (demographics, type, status, allergies JSON, chronicConditions JSON)
- `PatientAllergy` (optional normalized)
- `PatientDocument` (file references)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/patients` | `patient.view` |
| GET | `/patients/:id` | `patient.view` |
| POST | `/patients` | `patient.create` |
| PATCH | `/patients/:id` | `patient.update` |
| DELETE | `/patients/:id` | `patient.delete` |
| GET | `/patients/:id/timeline` | `patient.view` |
| GET | `/patients/search` | `patient.view` |
| POST | `/patients/export` | `patient.print` |

#### Validation
- Phone: required, unique (warn on duplicate)
- Name: required, 2–100 chars
- Age or DOB: at least one required
- Gender: enum MALE | FEMALE | OTHER

---

### M07 — Medical Records (EMR)

#### Overview
Structured clinical documentation per patient encounter.

**What is an encounter?** One visit or admission episode — the container for everything that happened clinically that day.

#### Features
1. Create encounter (linked to patient, doctor, department)
2. Record vitals (BP, pulse, temp, weight, SpO2, height)
3. Clinical notes (SOAP format: Subjective, Objective, Assessment, Plan)
4. Diagnosis entry (ICD-10 code optional, description required)
5. Chief complaint and history
6. Encounter status: In Progress → Completed → Signed
7. Sign & lock encounter (doctor only; admin override)
8. View encounter history on patient profile
9. Link encounter to invoice, lab orders, prescriptions

#### Database Entities
- `Encounter` (patientId, doctorId, departmentId, type, status, chiefComplaint, signedAt)
- `VitalSign` (encounterId, bpSystolic, bpDiastolic, pulse, temperature, weight, height, spO2, recordedAt)
- `ClinicalNote` (encounterId, type, content, authorId, isPrivate)
- `Diagnosis` (encounterId, code, description, type PRIMARY|SECONDARY)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/encounters` | `encounter.view` |
| GET | `/encounters/:id` | `encounter.view` |
| POST | `/encounters` | `encounter.create` |
| PATCH | `/encounters/:id` | `encounter.update` |
| POST | `/encounters/:id/vitals` | `encounter.update` |
| POST | `/encounters/:id/notes` | `encounter.update` |
| POST | `/encounters/:id/diagnoses` | `encounter.update` |
| POST | `/encounters/:id/sign` | `encounter.update` |
| GET | `/patients/:patientId/encounters` | `encounter.view` |

---

### M08 — Doctor Management

#### Overview
Directory of consulting doctors with fees and revisit policies.

**Note:** Schedule data supports staff scheduling visibility, not appointment booking.

#### Features
1. Doctor directory (photo, specialty, qualification, registration number)
2. Fee structure (consultation fee, procedure fees)
3. Revisit policy (free / reduced fee / percentage within N days)
4. Per-doctor max consultation discount
5. Department assignment
6. Active/inactive status
7. Performance snapshot (patients seen, revenue — from reports)

#### Database Entities
- `Doctor` (userId optional, name, specialty, qualification, regNumber, fees, revisitPolicy JSON)
- `DoctorFee` (doctorId, serviceType, amount)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/doctors` | `doctor.view` |
| GET | `/doctors/:id` | `doctor.view` |
| POST | `/doctors` | `doctor.create` |
| PATCH | `/doctors/:id` | `doctor.update` |
| DELETE | `/doctors/:id` | `doctor.delete` |
| GET | `/doctors/:id/stats` | `doctor.view` |

---

### M09 — Prescription Management

#### Overview
Electronic prescription creation linked to encounters and pharmacy dispensing.

#### Features
1. Create prescription from encounter
2. Add medicine lines (from pharmacy catalog or free-text)
3. Dosage, frequency, duration, instructions
4. Prescription status: Draft → Active → Dispensed → Cancelled
5. Partial dispensing support
6. Print prescription (PDF)
7. Link to pharmacy invoice on dispense

#### Database Entities
- `Prescription` (encounterId, patientId, doctorId, status, notes)
- `PrescriptionItem` (prescriptionId, medicineId, dosage, frequency, duration, quantity, dispensedQty)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/prescriptions` | `prescription.view` |
| GET | `/prescriptions/:id` | `prescription.view` |
| POST | `/prescriptions` | `prescription.create` |
| PATCH | `/prescriptions/:id` | `prescription.update` |
| POST | `/prescriptions/:id/dispense` | `prescription.update` |
| GET | `/prescriptions/:id/print` | `prescription.print` |

---

### M10 — Laboratory Management

#### Overview
Lab test catalog, ordering, result entry, and printable reports.

#### Features
1. Test catalog (category, parameters, reference ranges, price)
2. Create lab order (patient, tests, referring doctor, encounter link)
3. Sample collection tracking
4. Result entry per parameter with abnormal flags
5. Order status: Ordered → Sample Collected → In Progress → Completed → Cancelled
6. Attach scanned report PDF/image
7. Auto-billing integration
8. Print lab report

#### Database Entities
- `LabTest` (catalog)
- `LabTestParameter` (testId, name, unit, referenceRangeMin, referenceRangeMax)
- `LabOrder` (patientId, doctorId, encounterId, status, sampleCollectedAt)
- `LabOrderItem` (orderId, testId, price)
- `LabResult` (orderItemId, parameterId, value, flag NORMAL|HIGH|LOW)
- `LabReport` (orderId, conclusion, fileId, reportedAt)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/lab-tests` | `lab.view` |
| POST | `/lab-tests` | `lab.create` |
| GET | `/lab-orders` | `lab.view` |
| POST | `/lab-orders` | `lab.create` |
| PATCH | `/lab-orders/:id` | `lab.update` |
| POST | `/lab-orders/:id/results` | `lab.update` |
| POST | `/lab-orders/:id/complete` | `lab.update` |
| GET | `/lab-orders/:id/report` | `lab.print` |

---

### M11 — Radiology Management

#### Overview
Imaging study orders and report management.

#### Features
1. Imaging catalog (X-Ray, CT, MRI, Ultrasound, etc.)
2. Create imaging order
3. Status workflow: Ordered → Scheduled → Completed → Reported
4. Upload report PDF/DICOM reference (store file, not full PACS)
5. Referring doctor and encounter linkage
6. Auto-billing integration
7. Print imaging report

#### Database Entities
- `ImagingStudy` (catalog)
- `ImagingOrder` (patientId, doctorId, studyId, status, scheduledAt)
- `ImagingReport` (orderId, findings, impression, radiologistId, fileId)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/imaging-studies` | `radiology.view` |
| GET | `/imaging-orders` | `radiology.view` |
| POST | `/imaging-orders` | `radiology.create` |
| PATCH | `/imaging-orders/:id` | `radiology.update` |
| POST | `/imaging-orders/:id/report` | `radiology.update` |
| GET | `/imaging-orders/:id/print` | `radiology.print` |

---

### M12 — Pharmacy & Inventory

#### Overview
Batch-level medicine inventory with FEFO dispensing.

#### Features
1. Medicine master list (generic name, strength, form, manufacturer)
2. Batch management (batch number, expiry, quantity, purchase price)
3. FEFO auto-deduction on sale
4. Stock in / stock out / adjustment with reason
5. Expiry tracking (configurable warning window)
6. Low-stock alerts
7. Block sale of expired batches
8. Supplier directory
9. Link to prescription and invoice

#### Database Entities
- `Medicine`
- `MedicineBatch` (medicineId, batchNumber, expiryDate, quantity, purchasePrice, salePrice)
- `StockMovement` (batchId, type IN|OUT|ADJUSTMENT, quantity, reason, referenceType, referenceId)
- `Supplier`

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/medicines` | `pharmacy.view` |
| POST | `/medicines` | `pharmacy.create` |
| GET | `/medicines/:id/batches` | `pharmacy.view` |
| POST | `/medicines/:id/stock-in` | `pharmacy.create` |
| POST | `/stock-movements/adjust` | `pharmacy.update` |
| GET | `/suppliers` | `pharmacy.view` |
| POST | `/suppliers` | `pharmacy.create` |
| GET | `/pharmacy/alerts` | `pharmacy.view` |

#### Business Rules
- Cannot dispense quantity > available batch total
- Cannot dispense from expired batch (configurable override admin-only)
- Stock movement always creates audit log entry

---

### M13 — Billing & Invoice Management

#### Overview
Financial backbone — flexible invoice builder with discount engine.

#### Features
1. Create invoice (patient, line items from categories)
2. Auto-generated sequential invoice number
3. QR code on print (invoice number, patient ID, total, date)
4. Flexible discount system (see §18.13.1)
5. Tax/VAT on post-discount amounts
6. Grand total in figures and words
7. Initial payment capture at creation
8. Invoice statuses: Draft → Issued → Partially Paid → Paid → Void
9. Void with reason (admin)
10. Export PDF/CSV

#### 18.13.1 Discount Engine Rules

1. **Modes:** fixed-amount total, percentage total, or per-line discount
2. **Category eligibility:** `allowDiscount` flag per category; max discount cap
3. **Auto-distribution:** total discount spread proportionally across eligible lines, respecting caps
4. **Doctor consultation:** revisit policy applied before invoice-level discount
5. **Mandatory reason:** discount above configurable threshold
6. **Historical integrity:** line items snapshot category rules at invoice creation

#### Database Entities
- `Invoice` (patientId, encounterId, status, subtotal, discountTotal, taxTotal, grandTotal, balanceDue)
- `InvoiceLineItem` (categoryId, itemName, unitPrice, quantity, discount, tax, total, snapshot JSON)
- `InvoiceDiscount` (reason, amount, type)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/invoices` | `invoice.view` |
| GET | `/invoices/:id` | `invoice.view` |
| POST | `/invoices` | `invoice.create` |
| PATCH | `/invoices/:id` | `invoice.update` |
| POST | `/invoices/:id/void` | `invoice.void` |
| POST | `/invoices/calculate` | `invoice.create` |
| GET | `/invoices/:id/print` | `invoice.print` |
| POST | `/invoices/export` | `invoice.print` |

#### Request: Create Invoice
```json
{
  "patientId": "pat_xxx",
  "encounterId": "enc_xxx",
  "lineItems": [
    { "categoryId": "cat_consult", "itemId": "item_gp", "quantity": 1, "unitPrice": 500 }
  ],
  "discount": { "type": "FIXED", "value": 100, "reason": "Staff family concession" },
  "initialPayment": { "amount": 400, "method": "CASH" }
}
```

---

### M14 — Payments & Receipts

#### Overview
Payment lifecycle — partial payments, receipts, refunds. **No online payment gateway.**

#### Features
1. Add payment to invoice (amount, method, reference number)
2. Payment methods: Cash, Card, Bank Transfer, Mobile Banking (bKash, Nagad, Rocket)
3. Printable receipt per payment
4. Outstanding balance view
5. Daily cash collection summary
6. Refund workflow (admin approval)
7. Idempotent payment creation

#### Database Entities
- `Payment` (invoiceId, amount, method, reference, collectedById, receiptNumber)
- `Refund` (paymentId, amount, reason, approvedById, status)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/payments` | `payment.view` |
| POST | `/payments` | `payment.create` |
| GET | `/payments/:id/receipt` | `payment.print` |
| GET | `/payments/outstanding` | `payment.view` |
| GET | `/payments/daily-summary` | `payment.view` |
| POST | `/refunds` | `refund.create` |
| POST | `/refunds/:id/approve` | `refund.approve` |

---

### M15 — Insurance Claims

#### Overview
Manual insurance claim tracking without external TPA integration.

#### Features
1. Link claim to patient and invoice
2. Insurance provider directory
3. Claim status: Draft → Submitted → Under Review → Approved → Rejected → Paid
4. Coverage amount, approved amount, patient responsibility
5. Document attachments (claim forms, approval letters)
6. Claim number and submission date tracking

#### Database Entities
- `InsuranceProvider`
- `InsuranceClaim` (patientId, invoiceId, providerId, status, claimedAmount, approvedAmount)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/insurance-providers` | `insurance.view` |
| GET | `/insurance-claims` | `insurance.view` |
| POST | `/insurance-claims` | `insurance.create` |
| PATCH | `/insurance-claims/:id` | `insurance.update` |

---

### M16 — Admission & Bed Management

#### Overview
Inpatient admission, bed assignment, transfer, and discharge.

#### Features
1. Bed inventory by ward/room (General, ICU, Cabin, etc.)
2. Bed status: Available → Occupied → Maintenance → Reserved
3. Admit patient (assign bed, admission date, admitting doctor)
4. Transfer bed/ward
5. Discharge workflow (summary notes, discharge date, final billing flag)
6. Length-of-stay calculation
7. Bed occupancy dashboard

#### Database Entities
- `Ward` (name, departmentId)
- `Bed` (wardId, bedNumber, type, status, dailyRate)
- `Admission` (patientId, bedId, doctorId, status, admittedAt, dischargedAt, dischargeNotes)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/wards` | `admission.view` |
| GET | `/beds` | `admission.view` |
| GET | `/beds/availability` | `admission.view` |
| GET | `/admissions` | `admission.view` |
| POST | `/admissions` | `admission.create` |
| POST | `/admissions/:id/transfer` | `admission.update` |
| POST | `/admissions/:id/discharge` | `admission.update` |

---

### M17 — Expense & Debit Voucher

#### Overview
Document every outflow with printable debit vouchers.

#### Features
1. Record expense (user-defined category, amount, paid-to, remarks)
2. Auto-generated voucher number + QR code
3. Attachment support
4. Recurring expense templates
5. Filter, search, export

#### Database Entities
- `Expense` (categoryId, amount, paidTo, voucherNumber, date, remarks, attachmentFileId)
- `RecurringExpenseTemplate`

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/expenses` | `expense.view` |
| POST | `/expenses` | `expense.create` |
| PATCH | `/expenses/:id` | `expense.update` |
| DELETE | `/expenses/:id` | `expense.delete` |
| GET | `/expenses/:id/print` | `expense.print` |

---

### M18 — Income Tracking

#### Overview
Granular income ledger — auto from invoices + manual entries.

#### Features
1. Auto income lines from invoice line items
2. Manual income (donations, rentals)
3. Filter by category, date, collector
4. Reconciliation with invoice totals

#### Database Entities
- `IncomeRecord` (sourceType INVOICE|MANUAL, invoiceLineItemId, categoryId, amount, date)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/income` | `income.view` |
| POST | `/income/manual` | `income.create` |
| GET | `/income/summary` | `income.view` |

---

### M19 — Accounting & Financial Summary

#### Overview
Lightweight ledger — cash book, receivables, period locking.

#### Features
1. Daily cash book (opening, income, expenses, closing)
2. Receivables aging (0-30, 30-60, 60-90, 90+ days)
3. Month-end close (lock period)
4. Profit & Loss quick view
5. Admin override on locked periods (audited)
6. Feeds accrued net profit to M32 Profit Management balance calculation

#### Database Entities
- `DailyCashBook` (date, openingBalance, closingBalance, status)
- `AccountingPeriod` (year, month, status OPEN|CLOSED, closedAt, closedById)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/accounting/cash-book` | `accounting.view` |
| POST | `/accounting/cash-book/close-day` | `accounting.update` |
| GET | `/accounting/receivables` | `accounting.view` |
| POST | `/accounting/periods/close` | `accounting.update` |
| GET | `/accounting/profit-loss` | `accounting.view` |

---

### M20 — Category & Item Management

#### Overview
User-managed catalogs for billable (invoice) and spendable (expense) items.

#### Features
1. Two catalogs: Invoice Categories + Expense Categories
2. Category fields: name, code, default price, allowDiscount, maxDiscount, requireRemarks
3. Optional items within categories
4. CSV bulk import
5. Soft delete preserves historical snapshots

#### Database Entities
- `BillingCategory` (type INCOME|EXPENSE, rules JSON)
- `BillingItem` (categoryId, name, code, price)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/categories` | `category.view` |
| POST | `/categories` | `category.create` |
| PATCH | `/categories/:id` | `category.update` |
| DELETE | `/categories/:id` | `category.delete` |
| POST | `/categories/import` | `category.create` |

---

### M21 — Staff Scheduling

#### Overview
Shift planning for hospital staff — **not patient appointment booking**.

#### Features
1. Weekly schedule grid by staff/department
2. Shift types: Morning, Evening, Night, Off
3. Assign staff to shifts
4. Conflict detection (double-booked staff)
5. Print/export weekly roster

#### Database Entities
- `ShiftTemplate` (name, startTime, endTime)
- `StaffSchedule` (userId, date, shiftTemplateId, departmentId, notes)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/schedules` | `schedule.view` |
| POST | `/schedules` | `schedule.create` |
| PUT | `/schedules/bulk` | `schedule.update` |
| DELETE | `/schedules/:id` | `schedule.delete` |

---

### M22 — Leave Management

#### Overview
Staff leave requests and approval workflow.

#### Features
1. Submit leave request (type, dates, reason)
2. Leave types: Annual, Sick, Emergency, Unpaid
3. Approval workflow (pending → approved/rejected)
4. Balance tracking (annual entitlement)
5. Calendar view of team leave

#### Database Entities
- `LeaveRequest` (userId, type, startDate, endDate, status, approverId, reason)
- `LeaveBalance` (userId, year, type, total, used)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/leave-requests` | `leave.view` |
| POST | `/leave-requests` | `leave.create` |
| POST | `/leave-requests/:id/approve` | `leave.approve` |
| POST | `/leave-requests/:id/reject` | `leave.approve` |
| GET | `/leave-balances` | `leave.view` |

---

### M23 — Reports & Analytics

#### Overview
Presentation-quality operational and financial reports.

#### Report Catalog

| Report | Audience | Export |
|--------|----------|--------|
| Profit & Loss | Admin, Accountant | PDF, Excel |
| Profit Ledger (Withdrawals & Salaries) | Admin, Accountant | PDF, Excel |
| Invoice/Sales Summary | Admin, Accountant | PDF, Excel |
| Pharmacy Stock & Sales | Admin, Pharmacist | PDF, Excel |
| Lab Volume & Revenue | Admin, Lab Tech | PDF, Excel |
| Patient Demographics | Admin | PDF, Excel |
| Doctor Performance | Admin, Doctor | PDF, Excel |
| Bed Occupancy | Admin, Nurse | PDF, Excel |
| Receivables Aging | Admin, Accountant | PDF, Excel |
| Audit Log Summary | Admin | CSV |

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/reports/:type` | `report.view` |
| POST | `/reports/:type/export` | `report.print` |

Large exports: async job → notification when ready → download link.

---

### M24 — Dashboard

#### Overview
Role-aware landing page after sign-in.

#### Widgets by Role

| Role | Widgets |
|------|---------|
| Admin | KPIs, revenue chart, profit balance, action items, recent invoices, stock alerts, bed occupancy |
| Receptionist | Today's new patients, unpaid invoices, quick actions |
| Pharmacist | Low stock, expiring batches, pending dispenses |
| Lab Tech | Pending orders, completed today |
| Nurse | Current admissions, available beds, vitals due |
| Accountant | Today's collections, expenses, receivables, profit balance |

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/dashboard` | Authenticated |
| GET | `/dashboard/kpis` | Authenticated |
| GET | `/dashboard/action-items` | Authenticated |

---

### M25 — Notifications & Alerts

#### Features
1. In-app notification center (bell icon, unread count)
2. Categories: Stock, Finance, Security, Clinical, HR
3. Mark read / dismiss
4. Email delivery (configurable per user)
5. Owner daily summary email

#### Database Entities
- `Notification` (userId, type, title, body, actionUrl, readAt)
- `NotificationPreference` (userId, type, inApp, email)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/notifications` | Authenticated |
| PATCH | `/notifications/:id/read` | Authenticated |
| POST | `/notifications/read-all` | Authenticated |
| GET | `/notifications/preferences` | Authenticated |
| PATCH | `/notifications/preferences` | Authenticated |

---

### M26 — Audit Log & Activity History

#### Features
1. Immutable log: who, what, when, IP, user agent
2. Filter by user, module, action, date
3. Record change history (old vs new values JSON)
4. Export CSV/PDF
5. No delete/edit by anyone

#### Database Entities
- `AuditLog` (userId, action, module, entityType, entityId, oldValues JSON, newValues JSON, ipAddress)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/audit-logs` | `audit.view` |
| GET | `/audit-logs/:entityType/:entityId` | `audit.view` |
| POST | `/audit-logs/export` | `audit.view` |

---

### M27 — File Management

#### Features
1. Upload files (PDF, JPG, PNG — **max 4 MB**)
2. Attach to patients, lab orders, expenses, claims
3. UUID-based storage paths
4. Signed download URLs (expiring)
5. Soft delete with retention policy

#### Database Entities
- `File` (originalName, mimeType, size, storageKey, uploadedById)

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| POST | `/files/upload` | Authenticated + module permission |
| GET | `/files/:id` | Authenticated |
| DELETE | `/files/:id` | `file.delete` |

---

### M28 — Global Search & Command Palette

#### Features
1. `Ctrl+K` / `⌘+K` opens palette
2. Search patients, invoices, doctors, medicines by name/ID/phone
3. Quick actions: "New Patient", "New Invoice", "Go to Dashboard"
4. Recent items
5. Keyboard navigation

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/search?q=` | Authenticated |
| GET | `/search/quick-actions` | Authenticated |

---

### M29 — Import & Export

#### Features
1. CSV import: categories, medicines, lab tests, patients (bulk onboarding)
2. Export: any list view → CSV/Excel
3. Import validation preview before commit
4. Error report for failed rows

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| POST | `/import/:entity/preview` | Module create permission |
| POST | `/import/:entity/commit` | Module create permission |

---

### M30 — Print & Document Center

#### Document Types
Invoice, payment receipt, debit voucher, lab report, imaging report, prescription, patient card, cash book, P&L report, stock summary, admission summary

#### Developer Footer Rule
- Set once during onboarding wizard
- Permanently locked — no admin override
- Rendered on every printable document in small font
- Backend rejects any update attempt; logs security event

#### QR Code Content
- Invoice: `{ type, invoiceNumber, patientId, total, date, checksum }`
- Voucher: `{ type, voucherNumber, amount, paidTo, date, checksum }`

---

### M31 — Backup & System Health

#### Features
1. Display last backup timestamp (from provider)
2. Manual backup trigger (admin — calls provider API or pg_dump job)
3. Health dashboard: API, DB, storage, scheduled jobs status
4. Failed backup alert notification

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/system/health` | Public (minimal) / Admin (detailed) |
| GET | `/system/backup-status` | `settings.view` |
| POST | `/system/backup/trigger` | `settings.update` |

---

### M32 — Profit Management

#### Overview
Tracks **distributable hospital profit** — the money available to owners after operating income and expenses. Administrators and accountants can view the **current profit balance**, record **profit withdrawals** (owner/partner distributions), and process **salary disbursements** to staff from the profit pool. All movements reduce the available balance and are fully audited.

#### Features
1. **Current Profit Balance** — real-time card showing available distributable profit (derived from net P&L for open accounting periods minus cumulative withdrawals and salary disbursements)
2. **Profit Withdrawal** — record owner/partner profit withdrawals with amount, date, recipient name, payment method, and optional remarks; printable withdrawal voucher
3. **Salary Disbursement** — pay staff salaries linked to a staff account with pay period (month/year), gross amount, optional deductions, net paid, payment date, and payment method; printable disbursement slip
4. Unified transaction ledger (withdrawals + salary disbursements) with filters by type, date range, and staff
5. Balance guard — withdrawal or disbursement rejected if amount exceeds current profit balance (422 response)
6. Integration with M19 Accounting — profit movements recorded as cash-book outflows; P&L remains source of accrued profit
7. Period awareness — blocked when accounting period is CLOSED unless admin override (audited)

#### User Workflows

**View current balance**
1. Navigate to **Finance → Profit Management**
2. Dashboard shows: Current Balance, Total Withdrawn (period), Total Salaries Paid (period), Last transaction
3. Balance refreshes after each transaction

**Withdraw profit**
1. Click **Withdraw Profit**
2. Enter: amount, date, recipient name, payment method (Cash, Bank Transfer, etc.), remarks
3. System shows balance before/after preview
4. Confirm → balance reduced → audit log + printable voucher

**Disburse salary**
1. Click **Disburse Salary**
2. Select staff member from active staff list
3. Enter: pay period (month/year), gross amount, deductions (optional), net amount (auto-calculated), payment date, payment method, remarks
4. Confirm → balance reduced → audit log + printable disbursement slip

#### Database Entities
- `ProfitWithdrawal` (amount, withdrawalDate, recipientName, paymentMethod, notes, createdById)
- `SalaryDisbursement` (staffUserId, payPeriodMonth, payPeriodYear, grossAmount, deductions, netAmount, paymentDate, paymentMethod, notes, createdById)

**Computed (not stored):** `currentProfitBalance` = accrued net profit (from M19 P&L, open periods) − Σ withdrawals − Σ salary net amounts

#### API Endpoints

| Method | Endpoint | Permission |
|--------|----------|------------|
| GET | `/profit/balance` | `profit.view` |
| GET | `/profit/transactions` | `profit.view` |
| POST | `/profit/withdrawals` | `profit.withdraw` |
| POST | `/profit/salary-disbursements` | `profit.disburse` |
| GET | `/profit/withdrawals/:id/print` | `profit.view` |
| GET | `/profit/salary-disbursements/:id/print` | `profit.view` |
| GET | `/profit/summary` | `profit.view` |

#### Authorization
- **Admin** — full access (view, withdraw, disburse)
- **Accountant** — view, withdraw, disburse
- **All other roles** — no access

#### Validation Rules
- Amount must be > 0
- `netAmount` on salary disbursement = `grossAmount` − `deductions` (≥ 0)
- Withdrawal + disbursement total cannot exceed `currentProfitBalance`
- Staff must be ACTIVE at time of disbursement
- Duplicate salary for same staff + pay period blocked (409)
- Accounting period for transaction date must be OPEN (or admin override with audit)

---

## 19. Master Database Schema Reference

### 19.1 Entity Relationship Overview

```mermaid
erDiagram
    User ||--o{ UserRole : has
    Role ||--o{ UserRole : assigned
    Role ||--o{ RolePermission : has
    Permission ||--o{ RolePermission : granted

    Patient ||--o{ Encounter : has
    Patient ||--o{ Admission : has
    Patient ||--o{ Invoice : billed
    Doctor ||--o{ Encounter : conducts
    Encounter ||--o{ VitalSign : records
    Encounter ||--o{ Prescription : generates
    Encounter ||--o{ LabOrder : orders

    Invoice ||--o{ InvoiceLineItem : contains
    Invoice ||--o{ Payment : receives
    Payment ||--o{ Refund : may_have

    Medicine ||--o{ MedicineBatch : stocked
    MedicineBatch ||--o{ StockMovement : tracks

    Ward ||--o{ Bed : contains
    Bed ||--o{ Admission : assigned

    BillingCategory ||--o{ BillingItem : contains
    BillingCategory ||--o{ InvoiceLineItem : categorizes
```

### 19.2 Complete Model List

| Model | Table | Soft Delete | Key Relationships |
|-------|-------|-------------|-------------------|
| User | users | Yes | UserRole, RefreshToken |
| Role | roles | No | UserRole, RolePermission |
| Permission | permissions | No | RolePermission |
| RefreshToken | refresh_tokens | No | User |
| EmailOtp | email_otps | No | User |
| HospitalSettings | hospital_settings | No | Singleton |
| DocumentSequence | document_sequences | No | — |
| Department | departments | Yes | User, Doctor, Ward |
| Patient | patients | Yes | Encounter, Admission, Invoice |
| Doctor | doctors | Yes | User, Department, Encounter |
| Encounter | encounters | No | Patient, Doctor, Vitals, Notes |
| VitalSign | vital_signs | No | Encounter |
| ClinicalNote | clinical_notes | No | Encounter, User |
| Diagnosis | diagnoses | No | Encounter |
| Prescription | prescriptions | No | Encounter, PrescriptionItem |
| PrescriptionItem | prescription_items | No | Prescription, Medicine |
| LabTest | lab_tests | Yes | LabTestParameter |
| LabOrder | lab_orders | No | Patient, LabOrderItem |
| LabResult | lab_results | No | LabOrderItem |
| ImagingStudy | imaging_studies | Yes | ImagingOrder |
| ImagingOrder | imaging_orders | No | Patient, ImagingReport |
| Medicine | medicines | Yes | MedicineBatch |
| MedicineBatch | medicine_batches | No | Medicine, StockMovement |
| StockMovement | stock_movements | No | MedicineBatch |
| Supplier | suppliers | Yes | — |
| BillingCategory | billing_categories | Yes | BillingItem |
| BillingItem | billing_items | Yes | BillingCategory |
| Invoice | invoices | No (void status) | Patient, InvoiceLineItem, Payment |
| InvoiceLineItem | invoice_line_items | No | Invoice, BillingCategory |
| Payment | payments | No | Invoice, Refund |
| Refund | refunds | No | Payment |
| InsuranceProvider | insurance_providers | Yes | InsuranceClaim |
| InsuranceClaim | insurance_claims | No | Patient, Invoice |
| Ward | wards | Yes | Bed |
| Bed | beds | No | Ward, Admission |
| Admission | admissions | No | Patient, Bed, Doctor |
| Expense | expenses | Yes | BillingCategory |
| IncomeRecord | income_records | No | Invoice, BillingCategory |
| DailyCashBook | daily_cash_books | No | — |
| AccountingPeriod | accounting_periods | No | — |
| ProfitWithdrawal | profit_withdrawals | No | User |
| SalaryDisbursement | salary_disbursements | No | User |
| StaffSchedule | staff_schedules | No | User, ShiftTemplate |
| LeaveRequest | leave_requests | No | User |
| LeaveBalance | leave_balances | No | User |
| Notification | notifications | No | User |
| AuditLog | audit_logs | No | User |
| BackgroundJob | background_jobs | No | User |
| File | files | Yes | — |

### 19.3 Key Enums

```prisma
enum UserStatus { ACTIVE INACTIVE LOCKED PENDING_VERIFICATION }
enum Gender { MALE FEMALE OTHER }
enum PatientType { OUTPATIENT INPATIENT }
enum EncounterStatus { IN_PROGRESS COMPLETED SIGNED }
enum EncounterType { OPD IPD EMERGENCY }
enum PrescriptionStatus { DRAFT ACTIVE DISPENSED CANCELLED }
enum LabOrderStatus { ORDERED SAMPLE_COLLECTED IN_PROGRESS COMPLETED CANCELLED }
enum ImagingOrderStatus { ORDERED SCHEDULED COMPLETED REPORTED CANCELLED }
enum InvoiceStatus { DRAFT ISSUED PARTIALLY_PAID PAID VOID }
enum PaymentMethod { CASH CARD BANK_TRANSFER BKASH NAGAD ROCKET }
enum ProfitTransactionType { WITHDRAWAL SALARY_DISBURSEMENT }
enum BedStatus { AVAILABLE OCCUPIED MAINTENANCE RESERVED }
enum AdmissionStatus { ADMITTED TRANSFERRED DISCHARGED }
enum LeaveStatus { PENDING APPROVED REJECTED CANCELLED }
enum LeaveType { ANNUAL SICK EMERGENCY UNPAID }
enum InsuranceClaimStatus { DRAFT SUBMITTED UNDER_REVIEW APPROVED REJECTED PAID }
enum StockMovementType { IN OUT ADJUSTMENT }
enum BillingCategoryType { INCOME EXPENSE }
enum DiscountType { FIXED PERCENTAGE }
enum AuditAction { CREATE UPDATE DELETE LOGIN LOGOUT VOID APPROVE EXPORT }
enum BackgroundJobStatus { PENDING RUNNING COMPLETED FAILED }
```

### 19.4 Critical Indexes

```sql
-- Patients
CREATE INDEX idx_patients_phone ON patients(phone) WHERE deleted_at IS NULL;
CREATE INDEX idx_patients_name_trgm ON patients USING gin(name gin_trgm_ops);

-- Invoices
CREATE INDEX idx_invoices_patient_status ON invoices(patient_id, status);
CREATE INDEX idx_invoices_created ON invoices(created_at DESC);

-- Audit
CREATE INDEX idx_audit_user_date ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);

-- Stock
CREATE INDEX idx_batches_expiry ON medicine_batches(expiry_date) WHERE quantity > 0;
```

### 19.5 DocumentSequence Table

```prisma
model DocumentSequence {
  id         String @id @default(cuid())
  type       DocumentType  // INVOICE, VOUCHER, PATIENT, LAB_ORDER, etc.
  prefix     String
  year       Int
  lastNumber Int       @default(0) @map("last_number")

  @@unique([type, year])
  @@map("document_sequences")
}
```

Number generation uses `SELECT ... FOR UPDATE` in transaction to prevent duplicates.

---

## 20. Master API Reference

### 20.1 Endpoint Summary by Module

| Module | Base Path | Endpoints Count |
|--------|-----------|-----------------|
| Auth | `/auth` | 11 |
| Staff | `/staff` | 8 |
| Roles | `/roles` | 3 |
| Settings | `/settings` | 5 |
| Departments | `/departments` | 4 |
| Patients | `/patients` | 8 |
| Encounters | `/encounters` | 9 |
| Doctors | `/doctors` | 6 |
| Prescriptions | `/prescriptions` | 6 |
| Lab | `/lab-tests`, `/lab-orders` | 10 |
| Radiology | `/imaging-studies`, `/imaging-orders` | 6 |
| Pharmacy | `/medicines`, `/suppliers`, `/pharmacy` | 10 |
| Invoices | `/invoices` | 8 |
| Payments | `/payments`, `/refunds` | 7 |
| Insurance | `/insurance-providers`, `/insurance-claims` | 5 |
| Admissions | `/wards`, `/beds`, `/admissions` | 8 |
| Expenses | `/expenses` | 5 |
| Income | `/income` | 3 |
| Accounting | `/accounting` | 5 |
| Profit | `/profit` | 7 |
| Categories | `/categories` | 5 |
| Schedules | `/schedules` | 4 |
| Leave | `/leave-requests`, `/leave-balances` | 5 |
| Reports | `/reports` | 2 + dynamic types |
| Dashboard | `/dashboard` | 3 |
| Notifications | `/notifications` | 5 |
| Audit | `/audit-logs` | 3 |
| Files | `/files` | 3 |
| Search | `/search` | 2 |
| Import | `/import` | 2 |
| System | `/system` | 3 |

**Total:** ~147 endpoints

### 20.2 Health Check

```
GET /api/v1/health

Response 200:
{
  "success": true,
  "data": {
    "status": "healthy",
    "version": "1.0.0",
    "timestamp": "2026-06-29T10:00:00Z",
    "services": {
      "database": "up",
      "storage": "up",
      "scheduler": "up"
    }
  }
}
```

---

## 21. Cross-Cutting Requirements

### 21.1 Usability
- Single sign-on experience across all modules
- Consistent layout via dashboard shell
- Minimum-click daily workflows
- Keyboard shortcuts: `Ctrl+K` palette, `Ctrl+N` new record (context-aware), `Ctrl+S` save form
- Friendly error messages with suggested next steps

### 21.2 Multi-User Concurrency
- Optimistic locking on editable records (`version` integer column)
- Conflict response: 409 with latest server version
- Financial transactions use DB transactions (invoice + stock + income atomic)

### 21.3 Localization
- Default: English
- Currency/date formatting from HospitalSettings
- i18n-ready structure (next-intl) — Phase 2 for Bengali

### 21.4 Data Integrity Rules
- Invoice void does not delete — sets status VOID, reverses stock if configured
- Payment total cannot exceed invoice balance
- Profit withdrawal or salary disbursement cannot exceed current profit balance
- Duplicate salary disbursement blocked for same staff and pay period
- Bed cannot be assigned if not AVAILABLE
- Encounter must be signed before certain reports finalize

### 21.5 Developer Footer (Cross-Cutting)
- Stored in `HospitalSettings.developerFooterWebsite` and `developerFooterEmail`
- `developerFooterLocked: true` after onboarding — immutable at API level
- Print service always appends footer

---

## 22. Background Jobs & Scheduled Tasks

**Scheduler:** `node-cron` running inside the Express API process (no separate worker service, no Redis).

**On-demand async jobs** (large report exports, email dispatch): persisted in PostgreSQL `BackgroundJob` table (`status`: PENDING → RUNNING → COMPLETED | FAILED), processed by a cron tick every 1–5 minutes.

| # | Job | Schedule | Description |
|---|-----|----------|-------------|
| 1 | `medicine.expiry-scan` | Daily 06:00 | Find batches expiring within warning window → notifications |
| 2 | `medicine.low-stock-scan` | Daily 06:00 | Check reorder levels → notifications |
| 3 | `invoice.overdue-scan` | Daily 07:00 | Flag unpaid invoices > 30 days |
| 4 | `expense.recurring-reminder` | Daily 08:00 | Remind accountant of recurring expenses |
| 5 | `report.daily-summary-email` | Daily 08:00 | Owner email digest |
| 6 | `auth.otp-cleanup` | Hourly | Purge expired OTP records |
| 7 | `auth.lock-reset` | Every 15 min | Release expired account locks |
| 8 | `backup.pg-dump` | Daily 23:00 | Trigger database backup |
| 9 | `audit.archive` | Monthly | Archive logs older than 12 months |
| 10 | `report.async-export` | On demand | Generate large PDF/Excel exports |
| 11 | `notification.email-dispatch` | Every 5 min | Send queued emails |
| 12 | `session.cleanup` | Daily | Purge expired refresh tokens |

Each job logs start/end to audit trail. Failures create admin notification.

---

## 23. File Storage & Document Generation

### 23.1 Storage Strategy

| Environment | Storage |
|-------------|---------|
| Development | Local `./uploads` directory |
| Production | S3-compatible (AWS S3, Cloudflare R2) |

**Path pattern:** `{tenantId}/{entityType}/{year}/{uuid}.{ext}`

**Upload limits:**
- Maximum file size: **4 MB** (`MAX_UPLOAD_SIZE=4194304`)
- Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`
- Requests exceeding the limit return `413 Payload Too Large`

### 23.2 PDF Generation

- Server-side via Puppeteer rendering HTML templates
- Templates in `apps/api/src/templates/` (Handlebars or React Email)
- QR codes via `qrcode` npm package
- Fonts embedded for consistent print

### 23.3 Print Flow

1. Client requests `GET /invoices/:id/print`
2. Server renders HTML template with data
3. Returns PDF stream or HTML for browser print
4. Client opens print preview (PDF viewer or print dialog)

---

## 24. Testing Strategy

### 24.1 Testing Pyramid

| Layer | Tool | Coverage Target |
|-------|------|-----------------|
| Unit tests | Vitest | Service layer 80%+ |
| Integration tests | Vitest + Supertest | API endpoints 70%+ |
| E2E tests | Playwright | Critical flows 100% |
| Component tests | Vitest + Testing Library | Shared components 60%+ |

### 24.2 Critical E2E Flows (Playwright)

1. Login → dashboard
2. Register patient → create encounter → create invoice → record payment
3. Lab order → enter results → print report
4. Medicine stock-in → dispense via invoice → verify FEFO deduction
5. Admit patient → assign bed → discharge
6. Create expense → print voucher
7. Admin void invoice → verify audit log
8. Permission denied flow (receptionist cannot access staff management)
9. Record profit withdrawal → verify balance reduced → disburse staff salary → verify balance and audit log

### 24.3 Test Database

- Separate PostgreSQL database for tests
- `prisma migrate reset` before integration test suite
- Seed minimal fixtures via factory functions

### 24.4 CI Test Commands

```bash
pnpm test:unit
pnpm test:integration
pnpm test:e2e  # against docker-compose test stack
```

---

## 25. CI/CD Pipeline

### 25.1 GitHub Actions Workflow

```yaml
# .github/workflows/ci.yml
on: [push, pull_request]

jobs:
  lint:
    - pnpm lint
    - pnpm typecheck

  test:
    - docker-compose up -d postgres
    - pnpm test:unit
    - pnpm test:integration

  build:
    - pnpm build (web + api)

  migrate-check:
    - prisma migrate diff (no pending unapplied)
```

### 25.2 Deployment Pipeline

| Branch | Action |
|--------|--------|
| `main` | Deploy to production (Vercel + Railway) |
| `develop` | Deploy to staging |
| PR | Preview deployment (Vercel preview + Railway PR env) |

### 25.3 Deployment Order

1. Run database migrations (`prisma migrate deploy`)
2. Deploy API (Railway)
3. Deploy Web (Vercel)
4. Smoke test health endpoint
5. Notify team (optional Slack webhook)

---

## 26. Git Workflow & Documentation Standards

### 26.1 Branching Strategy (GitHub Flow)

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready |
| `develop` | Integration branch (optional) |
| `feature/<ticket>-<description>` | New features |
| `fix/<ticket>-<description>` | Bug fixes |
| `chore/<description>` | Maintenance |

### 26.2 Commit Convention (Conventional Commits)

```
feat(invoice): add QR code to PDF template
fix(auth): handle expired refresh token rotation
docs(prd): update module specifications
test(patient): add duplicate phone validation tests
chore(deps): upgrade prisma to 6.x
```

### 26.3 Pull Request Requirements

- Descriptive title and summary
- Link to issue/ticket
- Screenshots for UI changes
- Test plan checklist
- No decrease in test coverage for changed services
- 1 approval required for merge to main

### 26.4 Documentation Standards

| Document | Location | When Updated |
|----------|----------|--------------|
| PRD | `PRD-v3-Web-Application.md` | Scope changes |
| README | Root | Setup instructions |
| API docs | `/api/docs` (Swagger UI) | Every endpoint change |
| ADR | `docs/adr/` | Architectural decisions |
| CHANGELOG | `CHANGELOG.md` | Every release |

---

## 27. Deployment & Infrastructure

### 27.1 Production Architecture

```mermaid
flowchart LR
    subgraph Vercel
        WEB[Next.js App]
    end
    subgraph Railway
        API[Express API<br/>+ node-cron]
        PG[(PostgreSQL)]
    end
    subgraph Storage
        S3[S3 / R2]
    end

    Users --> WEB
    WEB --> API
    API --> PG
    API --> S3
```

### 27.2 Docker Compose (Local Development)

```yaml
services:
  postgres:
    image: postgres:16
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: delta_hms
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres

  api:
    build: ./docker/Dockerfile.api
    ports: ["4000:4000"]
    depends_on: [postgres]
    env_file: .env

  web:
    build: ./docker/Dockerfile.web
    ports: ["3000:3000"]
    depends_on: [api]
```

### 27.3 Vercel Configuration (Frontend)

- Framework: Next.js
- Root directory: `apps/web`
- Environment variables: `NEXT_PUBLIC_API_URL`
- Build command: `pnpm build --filter=web`

### 27.4 Railway Configuration (Backend)

- Dockerfile or Nixpacks
- Start command: `node dist/app.js` (cron scheduler starts with the API process)
- Managed PostgreSQL plugin

### 27.5 SSL/TLS

- Vercel: automatic HTTPS
- Railway: automatic HTTPS on assigned domain
- Custom domain: CNAME + SSL certificate

### 27.6 Environment Separation

| Environment | Frontend URL | API URL | Database |
|-------------|-------------|---------|----------|
| Development | localhost:3000 | localhost:4000 | Local Docker |
| Staging | staging.hms.vercel.app | api-staging.railway.app | Staging PG |
| Production | app.hospital.com | api.hospital.com | Production PG |

---

## 28. Environment Variables Reference

### 28.1 Backend (`apps/api/.env`)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NODE_ENV` | Yes | Environment | `production` |
| `PORT` | Yes | API port | `4000` |
| `DATABASE_URL` | Yes | PostgreSQL connection | `postgresql://...` |
| `JWT_ACCESS_SECRET` | Yes | Access token signing | 256-bit random |
| `JWT_REFRESH_SECRET` | Yes | Refresh token signing | 256-bit random |
| `JWT_ACCESS_EXPIRES_IN` | No | Access TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | No | Refresh TTL | `7d` |
| `FRONTEND_URL` | Yes | CORS origin | `https://app.example.com` |
| `SMTP_HOST` | Yes | Email server | `smtp.resend.com` |
| `SMTP_PORT` | Yes | Email port | `587` |
| `SMTP_USER` | Yes | Email username | — |
| `SMTP_PASS` | Yes | Email password | — |
| `EMAIL_FROM` | Yes | Sender address | `noreply@hospital.com` |
| `STORAGE_PROVIDER` | Yes | `local` or `s3` | `s3` |
| `S3_BUCKET` | If S3 | Bucket name | `delta-hms-files` |
| `S3_REGION` | If S3 | AWS region | `ap-southeast-1` |
| `S3_ACCESS_KEY` | If S3 | Access key | — |
| `S3_SECRET_KEY` | If S3 | Secret key | — |
| `SENTRY_DSN` | No | Error tracking | — |
| `LOG_LEVEL` | No | Pino level | `info` |
| `MAX_UPLOAD_SIZE` | No | Max file upload bytes | `4194304` (4 MB) |

### 28.2 Frontend (`apps/web/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Backend API base URL |
| `NEXT_PUBLIC_APP_NAME` | No | Display name |
| `NEXT_PUBLIC_SENTRY_DSN` | No | Frontend error tracking |

### 28.3 Secrets Management

- **Never commit** `.env` files
- Production secrets via Vercel/Railway environment UI
- Rotate JWT secrets quarterly
- Use different secrets per environment

---

## 29. First-Time Setup & Onboarding Wizard

When the application is deployed fresh (empty database), the first visitor with no users is redirected to the **Setup Wizard**.

### 29.1 Wizard Steps

| Step | Content |
|------|---------|
| 1. Admin Account | Create first administrator (name, email, password) |
| 2. Hospital Identity | Name, logo, address, phone, email, license |
| 3. Localization | Currency (BDT default), date format, tax % |
| 4. Document Numbering | Invoice prefix, voucher prefix |
| 5. Developer Footer | Website + email (**locked forever after this step**) |
| 6. Initial Categories | Optional CSV import or manual entry |
| 7. Confirmation | Review all settings → Complete Setup |

### 29.2 Post-Setup Checklist

1. ✅ Create departments
2. ✅ Add doctors and fee structures
3. ✅ Configure billing and expense categories
4. ✅ Import medicine and lab test catalogs
5. ✅ Create staff accounts and assign roles
6. ✅ Configure wards and beds
7. ✅ Configure backup schedule
8. ✅ Verify SMTP email delivery
9. ✅ Train staff (1 hour per role)

### 29.3 Reusability for New Hospital Deployments

Same codebase, different deployment instance. Only configuration data differs:
- Hospital identity, categories, doctors, medicines, staff
- No code changes required per client

---

## 30. Future Enhancements (Out of Scope)

| Feature | Description |
|---------|-------------|
| Online payment gateway | Stripe/bKash API integration |
| Patient portal | Self-service reports, bills |
| Telemedicine | Video consultations |
| Multi-branch | Chain hospital support |
| Bengali localization | Full UI translation |
| HL7/FHIR integration | Healthcare interoperability |
| Drug interaction API | E-prescription safety checks |
| TPA insurance API | Real-time claim submission |
| Mobile native apps | iOS/Android |
| AI clinical assist | Diagnosis suggestions (experimental) |
| Advanced PACS | Full DICOM viewer |

---

## 31. Appendices

### Appendix A — Workflow Diagrams

#### A.1 Outpatient Visit Flow (No Appointments)

```mermaid
flowchart TD
    A[Patient arrives] --> B[Register / Lookup Patient]
    B --> C[Create Encounter]
    C --> D[Doctor consultation]
    D --> E[Record vitals & notes]
    E --> F{Orders needed?}
    F -->|Lab| G[Create Lab Order]
    F -->|Rx| H[Create Prescription]
    F -->|Imaging| I[Create Imaging Order]
    G --> J[Generate Invoice]
    H --> J
    I --> J
    F -->|None| J
    J --> K[Collect Payment]
    K --> L[Print Receipt]
    H --> M[Pharmacy Dispense]
    G --> N[Lab Results → Report]
```

#### A.2 Inpatient Admission Flow

```mermaid
flowchart TD
    A[Decision to admit] --> B[Check bed availability]
    B --> C[Create Admission + Assign Bed]
    C --> D[Bed status → Occupied]
    D --> E[Daily encounters & vitals]
    E --> F[Running invoices for room charges]
    F --> G[Discharge workflow]
    G --> H[Final billing settlement]
    H --> I[Bed status → Available]
```

### Appendix B — Page Route Map (Frontend)

| Route | Page | Component Type |
|-------|------|----------------|
| `/login` | Login | Client |
| `/dashboard` | Dashboard | Mixed |
| `/patients` | Patient list | Mixed |
| `/patients/new` | Register patient | Client |
| `/patients/[id]` | Patient profile | Mixed |
| `/encounters/[id]` | Encounter detail | Client |
| `/doctors` | Doctor directory | Mixed |
| `/prescriptions/[id]` | Prescription | Client |
| `/lab/orders` | Lab orders | Mixed |
| `/lab/orders/[id]` | Lab order detail | Client |
| `/radiology/orders` | Imaging orders | Mixed |
| `/pharmacy/medicines` | Medicine list | Mixed |
| `/pharmacy/alerts` | Stock alerts | Server |
| `/invoices` | Invoice list | Mixed |
| `/invoices/new` | Create invoice | Client |
| `/invoices/[id]` | Invoice detail | Mixed |
| `/payments/outstanding` | Outstanding balances | Mixed |
| `/admissions` | Active admissions | Mixed |
| `/beds` | Bed management | Mixed |
| `/expenses` | Expense list | Mixed |
| `/accounting` | Financial summary | Mixed |
| `/profit` | Profit management (balance, withdrawals, salaries) | Mixed |
| `/reports` | Report center | Mixed |
| `/staff` | Staff management | Mixed |
| `/schedules` | Staff scheduling | Client |
| `/leave` | Leave management | Mixed |
| `/settings` | Hospital settings | Mixed |
| `/settings/roles` | Permissions matrix | Client |
| `/audit-logs` | Audit log | Mixed |

### Appendix C — Implementation Priority (Suggested Build Order)

| Phase | Modules | Milestone |
|-------|---------|-----------|
| **Phase 1 — Foundation** | Auth, Staff, Roles, Settings, Departments | Login works, RBAC enforced |
| **Phase 2 — Core Clinical** | Patients, Doctors, Encounters, Categories | Patient registration + clinical notes |
| **Phase 3 — Financial** | Invoices, Payments, Expenses, Income, Accounting, Profit Management | End-to-end billing + profit distribution |
| **Phase 4 — Diagnostics** | Lab, Radiology, Prescriptions, Pharmacy | Clinical orders + dispensing |
| **Phase 5 — Inpatient** | Beds, Admissions, Insurance | IPD workflow |
| **Phase 6 — Operations** | Scheduling, Leave, Notifications, Audit | HR + compliance |
| **Phase 7 — Insight** | Dashboard, Reports, Search, Import/Export | Analytics + polish |
| **Phase 8 — Production** | Files, Print, Backup, CI/CD, Docker | Deployment-ready |

### Appendix D — Success Criteria Checklist (Definition of Done)

- [ ] All 32 modules implemented per specification
- [ ] All ~147 API endpoints functional with validation
- [ ] RBAC enforced on frontend and backend
- [ ] JWT refresh rotation working
- [ ] All E2E critical flows passing
- [ ] WCAG AA audit passed
- [ ] Dark/light mode complete
- [ ] Docker compose runs full stack locally
- [ ] Deployed to Vercel + Railway staging
- [ ] Database migrations automated in CI
- [ ] Daily backup job running
- [ ] OpenAPI documentation published
- [ ] README with setup instructions complete

---

**End of Document**

*DELTA Hospital Management System — PRD v3.1 — Web Application Edition*  
*This document is the single source of truth for building the production-grade HMS.*
