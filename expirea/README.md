# Expirea

> **Disclaimer:** Expirea is an **information tool, not a government service**. Verify all rules, fees, validity periods, and deadlines against official government sources. Unverified records display clearly marked `[SAMPLE]` values and an **Unverified** badge.

Expirea helps users compare document-expiry rules in one place, follow step-by-step checklists, track personal expiry dates, run a deterministic "What should I do?" flow, and keep an immutable record of decisions and learning.

## Privacy First

- **Never** collects document numbers, ID scans, file uploads, or Aadhaar/PAN/passport numbers.
- Stores calendar dates strictly as `YYYY-MM-DD` strings to avoid timezone/DST drift.
- Server request logs omit query strings, request bodies, cookies, and personal data.
- Full JSON data export and permanent cascading account deletion available on `/privacy`.

## Workspaces

- `shared/` — Pure `YYYY-MM-DD` date engine, configurable status thresholds, Zod schemas, CSV formula escaper, and RFC 5545 `.ics` calendar generator.
- `server/` — Node.js, Express, TypeScript, MongoDB/Mongoose models & indexes, bcrypt + httpOnly SameSite cookie auth, double-submit CSRF protection, rate limiting, RBAC (`user` / `admin`), review queue, stale flagging (>180 days), audit log, and idempotent seeding.
- `client/` — React 19, Vite, TypeScript, React Router, plain CSS design tokens with light & dark themes, WCAG 2.2 AA components, lazy-loaded routes, and English UI locale file (`src/locales/en.ts`).

## Prerequisites

- Node.js `>=20`
- npm `>=10`
- MongoDB (local or Atlas URI) — or set `USE_MEMORY_DB=true` in `.env` for instant zero-setup local preview.

## Quick Start (Windows PowerShell)

```powershell
Set-Location c:\world\expirea
Copy-Item .env.example .env
npm.cmd install
# Optional: seed 6 unverified sample document types (safe to run multiple times)
npm.cmd run seed
npm.cmd run dev
```

*(Use `npm.cmd` in Windows PowerShell if script execution policy disables `npm.ps1`.)*

Open:
- Client: `http://localhost:5173`
- API health: `http://localhost:4000/api/health`
- Styleguide (light & dark themes): `http://localhost:5173/styleguide`

## Root Scripts

- `npm.cmd run dev` — builds `@expirea/shared` and starts server + client together
- `npm.cmd run build` — compiles `shared`, `server`, and production `client/dist` bundle
- `npm.cmd run typecheck` — runs TypeScript checks across all workspaces
- `npm.cmd run lint` — runs ESLint across all workspaces
- `npm.cmd run format:check` — verifies Prettier formatting
- `npm.cmd run test` — runs Vitest unit, model, integration (Supertest + `mongodb-memory-server`), and `axe-core` accessibility tests
- `npm.cmd run seed` — idempotently inserts the 6 sample document types (creates zero duplicates)
- `npm.cmd run test:e2e` — runs Playwright end-to-end tests (`e2e/expirea.spec.ts`)

## Documentation

- [Official Sources JSON Template](docs/official-sources-template.json) — fill in real official government URLs and verification dates before changing any record to `verified`.
- [Deployment & Operations Guide](docs/DEPLOYMENT.md) — environment checklist, MongoDB backup/restore, hosting comparison, and release checklist.
- [3-Minute Demo Script](docs/DEMO_SCRIPT.md) — walkthrough of all core flows.

## Architecture Overview

| Route | Purpose |
| --- | --- |
| `/` | Dashboard for signed-in users (status counts, timeline, next action) or catalog preview for guests |
| `/documents` | API-backed searchable, filterable, sortable guidance catalog (state kept in URL) |
| `/documents/:slug` | Full guidance page with persisted checklist, fee, sources, stale warning, outdated report |
| `/compare` | Side-by-side (desktop) / stacked (mobile) comparison of 2–4 docs with differences-only toggle & snapshot save |
| `/my-documents` | Protected tracker CRUD, configurable reminder offsets (default 90/30/7), and `.ics` download |
| `/records` | Protected decision/learning log, immutable comparison snapshots, and formula-safe CSV export |
| `/assistant` | Deterministic rule-based "What should I do?" wizard (no AI advice) |
| `/login` | Login & register with bcrypt + httpOnly cookie session + CSRF |
| `/privacy` | Privacy policy, JSON export, and permanent account deletion |
| `/admin` | Admin-only CRUD, archive, verify guard, review queue, outdated reports, and audit log |
| `/styleguide` | All UI components and status badges in light & dark themes at 360px width |
