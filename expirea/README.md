# Expirea

> **Disclaimer:** Expirea is an **information tool, not a government service**. All guidance entries must be verified against official sources before relying on them. Unverified records use clearly fake sample values and display an **Unverified** badge.

Expirea helps users compare document-expiry rules in one place, follow step-by-step guidance, track personal expiry dates, and keep a record of decisions and learning.

Expirea **never** collects or stores document numbers, ID scans, or Aadhaar/PAN/passport numbers. Calendar dates are stored as `YYYY-MM-DD` strings to avoid timezone drift.

## Workspaces

- `client/` — React, Vite, TypeScript, React Router, plain CSS with design tokens
- `server/` — Node.js, Express, TypeScript, (MongoDB/Mongoose & Zod ready for upcoming phases)
- `shared/` — Shared TypeScript types and `YYYY-MM-DD` calendar date helpers

## Prerequisites

- Node.js `>=20`
- npm `>=10`

## Setup (Windows PowerShell)

```powershell
Set-Location c:\world\expirea
Copy-Item .env.example .env
npm install
```

## Scripts

Run from `c:\world\expirea`:

- `npm run dev` — builds `@expirea/shared` and starts both `server` (`http://localhost:4000`) and `client` (`http://localhost:5173`)
- `npm run build` — builds `shared`, `server`, and `client`
- `npm run typecheck` — typechecks all workspaces
- `npm run lint` — runs ESLint across all workspaces
- `npm run lint:fix` — runs ESLint with `--fix`
- `npm run format` — formats files with Prettier
- `npm run format:check` — checks formatting with Prettier
- `npm run test` — runs Vitest tests across `shared`, `server`, and `client`

## Phase Status

- **Phase 1:** npm workspaces scaffold (`client`, `server`, `shared`), TypeScript, ESLint, Prettier, root scripts, `.gitignore`, `.env.example`, and `README.md`.
