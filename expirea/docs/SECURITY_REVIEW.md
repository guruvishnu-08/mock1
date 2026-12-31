# Expirea Security Review (Phase 22)

## Implemented Controls

- **Authentication & Sessions:** Passwords hashed with `bcryptjs` (10 rounds). Opaque random session tokens stored server-side as SHA-256 hashes in MongoDB with TTL expiry index. Cookies use `httpOnly: true`, `sameSite: 'lax'`, and `secure: true` in production.
- **Authorization & Ownership:** Every `/api/documents`, `/api/records`, `/api/reminders`, and `/api/privacy` query scopes strictly by `userId: req.user._id`. Every `/api/admin/*` endpoint enforces `requireAdmin` (403 for normal users).
- **CSRF Protection:** Double-submit token pattern (`expirea_csrf` cookie matched against `X-CSRF-Token` header using `crypto.timingSafeEqual`) required on all state-changing routes.
- **Input Validation & Injection Defense:** All params, query strings, and request bodies validated with Zod schemas. Search strings escape regex metacharacters before creating MongoDB `RegExp` queries. Express JSON body limit capped at `100kb`.
- **XSS & Headers:** React JSX escapes dynamic content by default. `helmet` enforces CSP (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), disables `X-Powered-By`, and sets `X-Content-Type-Options: nosniff`. External official links use `rel="noopener noreferrer"`.
- **Rate Limiting:** Global `/api` limiter (`300` req / 15 min) and stricter `/api/auth/login` & `/api/auth/register` limiter (`25` req / 15 min).
- **CSV Formula Injection:** `escapeCsvCell` prefixes values starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
- **Privacy & Deletion:** Zero document numbers/ID scans collected; request logs omit query strings, bodies, cookies, and PII. `DELETE /api/privacy/account` permanently removes the user, tracked documents, records, reminders, and sessions, and anonymizes outdated reports.

## `npm audit --omit=dev` Findings

Run on 2026-12-31 (`npm.cmd audit --omit=dev`):

1. **`mongoose` -> `mongodb` driver (critical advisories GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm, GHSA-c5cf-gf4q-92vj)**
   - Fix requires breaking major upgrade `mongoose@9.14.2`.
   - Mitigation in current codebase: OIDC authentication is not used; MongoDB URI is admin-controlled via environment config only. Schedule major upgrade to Mongoose 9 after staging compatibility tests.
2. **`zod < 4.6.6` (high advisory GHSA-mrhx-c7xc-m3w5)**
   - Fix requires breaking major upgrade `zod@4.6.7`.
   - Mitigation in current codebase: Express body limit is `100kb`, and every array/string field in `shared/src/schemas.ts` carries strict `.max(...)` bounds. Schedule major upgrade to Zod 4 in a dedicated dependency PR.
