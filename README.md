# Khutta Certificates — Full-Stack CPE Assessment & Credentialing Platform

<div align="center">

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![NestJS 11](https://img.shields.io/badge/NestJS_11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL_16-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma_7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white)

**Production full-stack Continuing Professional Education (CPE) assessment, credentialing, and QR-verified digital certificate platform for accounting, audit, and governance professionals.**

Live Application: **[certificates.khutta.app](https://certificates.khutta.app)** • Interactive API Docs: **`/docs`**

</div>

---

## Overview

Maintaining international professional certifications (**CIA, CMA, CPA, CFE, CISA**) requires earning accredited Continuing Professional Education (CPE) credit hours each renewal cycle. **Khutta CPE Pro** replaces passive video-watching with a competency-based assessment and credentialing workflow where professionals complete timed exams and receive tamper-resistant bilingual certificates with public QR verification.

The platform is built as an isomorphic **TypeScript monorepo** (`certificates/`, `certificates-backend/`, `shared/`) deployed as a unified single-origin container behind Traefik TLS on a self-hosted VPS via Coolify.

---

## Engineering Highlights

- **Unified Flexible Bundle State Machine (`ActiveBundle` + `ActiveBundleItem`):**
  Consolidates single and multi-course assessments into one consistent bundle workflow. Users can lock bundles of one or more courses, append additional courses mid-bundle (`POST /api/bundles/items`) without losing completed exam progress, and safely remove unfinished items (`DELETE /api/bundles/items/:testVariantId`).
- **Server-Side Search, Sorting & Test-Level Pagination:**
  `TestVariantsService` paginates at the parent `Test` level (`9` tests / `27` variants per page) rather than slicing raw variants, guaranteeing a course's `SMALL` / `MEDIUM` / `LARGE` tiers are never split across pages while supporting multi-field case-insensitive search (`arabicTitle`, `englishTitle`, `desc`, `cert`), certification track chips, and deterministic sorting.
- **Regulatory Anti-Tamper Certificate Date Locking:**
  Identical client (`CustomDatePicker.tsx`) and server (`PATCH /api/certificates/:id/dates`) invariants enforce training windows (`1 <= durationDays <= variant.hours`), derive `issueDate = endDate + 2 days` server-side, prevent future issue dates, and enforce permanent write-once immutability once locked.
- **High-DPI A4 PDF Rendering, Batch ZIP Export & QR Audit Trail:**
  Generates 5x pixel-ratio A4 landscape PNGs embedded into PDFs (`html-to-image` + `jsPDF`), exports multi-certificate ZIP archives (`JSZip`), and issues deterministic public verification codes (`KH-XXXX-XXXX`) resolved via `/certificate/:identifier`.
- **Resilient Timed Assessment Runner & Draft Recovery:**
  Supports timed MCQ exams with an Honor Code attestation gate, question flagging, `70%` pass threshold with unlimited retakes, and automatic `localStorage` draft persistence (`test_draft_<variantId>`).
- **Structured English-Only Logging & Global Exception Handling:**
  Implements a custom `EnglishConsoleLogger`, `AllExceptionsFilter`, and `HttpLoggerMiddleware` that sanitize sensitive fields and localize-strip log streams to strictly English while preserving Arabic user-facing API responses.
- **Single-Origin Full-Stack Deployment:**
  In production, NestJS serves both `/api/*` REST endpoints, `/docs` OpenAPI/Swagger UI, and the compiled React 19 SPA (`ServeStaticModule`) from a single container connected to PostgreSQL 16 via `@prisma/adapter-pg`.

---

## System Architecture & End-to-End Workflow

```mermaid
flowchart LR
  A["1. Auth & Profile<br/>HTTP-only JWT Cookie<br/>Latin Name Validation"] --> B["2. Catalog & Bundle Cart<br/>Server Search & Sort<br/>2h / 4h / 6h Tiers"]
  B --> C["3. Active Bundle Lock<br/>Confirm or Expand Mid-Way<br/>Add / Remove Unfinished"]
  C --> D["4. Timed Assessment<br/>Honor Code + Auto-Drafts<br/>70% Pass / Free Retakes"]
  D --> E["5. Credential Issuance<br/>Atomic DB Transaction<br/>Accumulate CPE Hours"]
  E --> F["6. Verification & Export<br/>Write-Once Dates (End+2d)<br/>QR Verify & A4 PDF/ZIP"]
```

---

## Platform Features & Domain Invariants

### 1. Standardized Assessment Tiers

Enforced identically across frontend and backend:

| Tier         | Exam Questions | Duration | Accredited CPE    | Course Title Behavior                              |
| :----------- | :------------- | :------- | :---------------- | :------------------------------------------------- |
| **`SMALL`**  | 10 MCQs        | 10 min   | **2.0 CPE Hours** | Same accredited title; tier controls hours & depth |
| **`MEDIUM`** | 20 MCQs        | 20 min   | **4.0 CPE Hours** | Same accredited title; tier controls hours & depth |
| **`LARGE`**  | 30 MCQs        | 30 min   | **6.0 CPE Hours** | Same accredited title; tier controls hours & depth |

### 2. Exam Runner & Resilient Draft Persistence

- **Pass Threshold & Retakes:** Passing requires `>= 70%` (`score / totalGradable >= 0.7`). Failed or timed-out attempts do not lock the user out and can be retried immediately without restriction.
- **Honor Code Gate:** Candidates must accept the integrity attestation on the pre-test screen before the countdown timer starts.
- **Draft Recovery:** [`TestTaking.tsx`](certificates/src/pages/TestTaking.tsx) persists `phase`, `currentQ`, `answers`, `flagged`, `honorCode`, and absolute `expirationTime` to `localStorage` (`test_draft_<variantId>`).

### 3. Unified Flexible Bundle Lifecycle

- **Single Active Bundle Constraint:** Enforced by `@unique` `userId` on `ActiveBundle` in PostgreSQL.
- **Progress Preservation:** Users can add extra variants to an active bundle (`POST /api/bundles/items`) without resetting completed tests, and can remove any unfinished test (`DELETE /api/bundles/items/:testVariantId`) while at least 1 test remains.
- **Completion Gate:** Bundle issuance requires every `ActiveBundleItem` in the bundle to have `finished === true`.
- **Full Cancellation:** `DELETE /api/auth/active-lock` deletes the active bundle and cascades to its items.

### 4. Starter Welcome Certificate Onboarding

- New accounts start with `hasFreeSmallCert = true`, allowing them to select a `SMALL` (2 CPE hour) certificate from `GET /api/certificates/free-options` and claim it once via `POST /api/certificates/claim-free`.

### 5. Regulatory Date Locking & Deterministic Verification

- **Latin Name Enforcement:** Registration and profile updates validate `firstName` and `lastName` against `/^[A-Za-z\s'-]+$/` for consistent international English certificates.
- **Write-Once Training Dates:** Once `startDate` and `endDate` are set (`1 <= diffDays <= variant.hours`) and `issueDate` (`endDate + 2 days <= today`) is derived, subsequent calls to `PATCH /api/certificates/:id/dates` fail with `400 Bad Request`.
- **Public Verification Lookup:** [`deriveCertificateNumber`](certificates-backend/src/utils.ts) derives `'KH' + ulid.slice(-8).toUpperCase()`, formatted as `KH-XXXX-XXXX`. `GET /api/certificates/:identifier` resolves both raw ULIDs and hyphenated/case-insensitive codes.

---

## Database Schema (`certificates-backend/prisma/schema.prisma`)

| Model                  | Primary Key | Key Columns & Relations                                                                                               | Responsibility                                                      |
| :--------------------- | :---------- | :-------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| **`User`**             | `id` (ULID) | `email` (`@unique`), `password` (bcrypt), `firstName`, `lastName`, `phoneNumber`, `totalCpeHours`, `hasFreeSmallCert` | Account identity, professional profile, and cumulative CPE credits. |
| **`Test`**             | `id` (ULID) | `arabicTitle`, `englishTitle`, `cert` (`CertType`), `desc`, `questions[]`, `variants[]`                               | Master course metadata across `CIA`, `CMA`, `CPA`, `CFE`, `CISA`.   |
| **`TestVariant`**      | `id` (ULID) | `testId`, `tierName` (`SMALL` \| `MEDIUM` \| `LARGE`)                                                                 | Hour/question tier attached to a `Test`.                            |
| **`Question`**         | `id` (ULID) | `text`, `options` (`Json`), `testId`                                                                                  | Multiple-choice question pool (30 questions seeded per `Test`).     |
| **`ActiveBundle`**     | `id` (ULID) | `userId` (`@unique`), `createdAt`, `items[]`                                                                          | Active user bundle lock in progress or ready for completion.        |
| **`ActiveBundleItem`** | `id` (ULID) | `bundleId`, `testVariantId`, `finished`, `finishedAt` (`@@unique([bundleId, testVariantId])`)                         | Per-variant completion status within an `ActiveBundle`.             |
| **`UserCertificate`**  | `id` (ULID) | `certificateNumber` (`@unique`), `userId`, `testVariantId`, `startDate`, `endDate`, `issueDate`                       | Issued credential record and immutable training date audit trail.   |

---

## REST API Surface (`/api`)

Authentication uses `JwtAuthGuard` reading an HTTP-only `token` cookie. OpenAPI / Swagger UI is available at `/docs`.

| Module           | Method & Route                             | Auth   | Description                                                         |
| :--------------- | :----------------------------------------- | :----- | :------------------------------------------------------------------ |
| **Health**       | `GET /api/health`                          | Public | Liveness check (`ok`).                                              |
| **Auth**         | `POST /api/auth/register`                  | Public | Register user (bcrypt + Latin name validation) & set JWT cookie.    |
|                  | `POST /api/auth/login`                     | Public | Authenticate credentials & set HTTP-only JWT cookie.                |
|                  | `POST /api/auth/logout`                    | Public | Clear authentication cookie.                                        |
|                  | `GET /api/auth/me`                         | JWT    | Current user profile, `activeBundle`, and `activeLock` summary.     |
|                  | `PATCH /api/auth/profile`                  | JWT    | Update personal and professional profile details.                   |
|                  | `PATCH /api/auth/change-password`          | JWT    | Verify current password and update password hash.                   |
|                  | `DELETE /api/auth/active-lock`             | JWT    | Cancel active bundle lock and discard item progress.                |
| **Catalog**      | `GET /api/test-variants`                   | Public | Test-level paginated catalog (`page`, `cert`, `search`, `sort`).    |
|                  | `GET /api/test-variants/:id`               | Public | Variant details, tier metrics, and sliced question set.             |
| **Bundles**      | `POST /api/bundles/confirm`                | JWT    | Lock selected `variantIds` into an `ActiveBundle`.                  |
|                  | `POST /api/bundles/progress`               | JWT    | Mark a `testVariantId` finished inside the active bundle.           |
|                  | `POST /api/bundles/items`                  | JWT    | Append `testVariantId` / `variantIds` to an existing active bundle. |
|                  | `DELETE /api/bundles/items/:testVariantId` | JWT    | Remove an unfinished variant from an active bundle.                 |
| **Certificates** | `GET /api/certificates/my`                 | JWT    | Paginated user certificates filterable by `cert`.                   |
|                  | `GET /api/certificates/free-options`       | JWT    | Available `SMALL` options for the starter welcome certificate.      |
|                  | `POST /api/certificates/claim-free`        | JWT    | Atomically claim the one-time starter welcome certificate.          |
|                  | `GET /api/certificates/:identifier`        | Public | Public verification lookup by ULID or `KH-XXXX-XXXX` code.          |
|                  | `PATCH /api/certificates/:id/dates`        | JWT    | Validate and permanently lock training/issue dates.                 |

---

## Technology Stack

| Layer               | Stack                                                                 | Purpose                                                                                   |
| :------------------ | :-------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| **Frontend**        | React 19, TypeScript, Vite 8, React Router 7                          | Responsive RTL SPA with protected/public routing and mobile-friendly drawer/modal UX.     |
| **UI & Motion**     | Tailwind CSS 3, shadcn/ui, Radix UI, Framer Motion, Lucide, Driver.js | Accessible component primitives, transitions, and interactive platform onboarding tour.   |
| **Data & Forms**    | TanStack Query v5, React Hook Form, Zod                               | Client state synchronization, schema validation, and API service abstractions.            |
| **Document Export** | `html-to-image`, `jsPDF`, `jszip`                                     | 5x pixel-ratio A4 landscape certificate capture, PDF generation, and batch ZIP downloads. |
| **Backend**         | NestJS 11, Express 5, TypeScript, Swagger                             | Modular REST API, exception filter, English-only structured logger, and OpenAPI docs.     |
| **Database**        | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`), ULID                  | Relational integrity, atomic transactions, and lexicographically sortable IDs.            |
| **Auth**            | `@nestjs/jwt`, `bcrypt`, HTTP-only Cookies                            | Stateless session verification with automatic client session refresh.                     |
| **Testing**         | Vitest, React Testing Library, Jest, Supertest                        | Frontend and backend test tooling.                                                        |

---

## Monorepo Structure

```text
certificates-repo/
├── certificates/                      # Frontend SPA (React 19 + Vite 8 + Tailwind)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                    # shadcn/ui Radix primitives
│   │   │   ├── CustomDatePicker.tsx   # RTL calendar & write-once date-locking modal
│   │   │   ├── DashboardLayout.tsx    # Authenticated shell & navigation
│   │   │   └── NavLink.tsx
│   │   ├── hooks/                     # useAuth (session context), useToast, useMobile
│   │   ├── pages/                     # Landing, Login, Register, Tests, TestTaking,
│   │   │                              # Certificates, CertificateView, Profile, Policy, Contact
│   │   └── services/                  # auth, test-variants, certificates, tour
│   └── vite.config.ts
│
├── certificates-backend/              # Backend API (NestJS 11 + Prisma 7)
│   ├── prisma/
│   │   ├── schema.prisma              # PostgreSQL schema & enums (CertType, TierName)
│   │   ├── seed.ts                    # Deterministic seeder (50 tests, 150 variants, 1,500 questions)
│   │   └── seeding/                   # JSON question banks (cia, cma, cpa, cfe, cisa)
│   └── src/
│       ├── auth/                      # JWT cookie auth, profile, password, active-lock cancel
│       ├── bundles/                   # ActiveBundle confirm, progress, add/remove items
│       ├── certificates/              # Issuance, starter claim, date locking, public verification
│       ├── common/
│       │   ├── filters/               # Global exception filter
│       │   ├── logger/                # English-only ConsoleLogger & Arabic log sanitizer
│       │   └── middleware/            # HTTP action & response logger middleware
│       ├── prisma/                    # PrismaPg adapter service
│       ├── test-variants/             # Server-side search/sort & test-level pagination
│       ├── utils.ts                   # ULID-to-certificate-number helper
│       └── main.ts                    # NestJS bootstrap, CORS, Swagger (/docs), SPA serving
│
├── shared/                            # Isomorphic TypeScript contracts (@shared/*)
│   ├── dtos-and-types/                # Auth, Bundle, Certificate, TestVariant DTOs
│   └── index.ts
│
├── dev.mjs                            # Unified local dev runner (frontend + backend)
├── reset-db.ps1                       # Local DB force-reset + reseed helper script
└── package.json                       # Monorepo scripts & dependencies
```

---

## Local Development Setup

### Prerequisites

- **Node.js** v18+
- **pnpm** v9+
- **PostgreSQL** v15+ (local or Docker)

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Configure Environment Variables

Create `certificates-backend/.env` with your local values:

```env
DATABASE_URL="postgresql://dev:dev@localhost:5433/devuser?schema=public"
JWT_SECRET="replace-with-a-strong-random-secret"
PORT=3000
FRONTEND_URL="http://localhost:8080"
```

Optional Docker PostgreSQL instance:

```bash
docker run -d --name certificates \
  -e POSTGRES_USER=dev \
  -e POSTGRES_PASSWORD=dev \
  -e POSTGRES_DB=devuser \
  -p 5433:5432 \
  postgres:15-alpine
```

### 3. Sync Schema & Seed Database

```bash
cd certificates-backend
npx prisma generate
npx prisma db push
cd ..
pnpm db:seed
```

To wipe and reseed your local database from scratch on Windows:

```powershell
.\reset-db.ps1
```

### 4. Run & Build

```bash
# Start both frontend and backend concurrently
pnpm dev

# Or run individually
pnpm dev:backend     # NestJS API on :3000 (Swagger at /docs)
pnpm dev:frontend    # Vite SPA dev server

# Production build & start
pnpm build:frontend
pnpm build:backend
pnpm start:prod

# Tests & formatting
pnpm test:frontend
pnpm test:backend
pnpm format:check
```
