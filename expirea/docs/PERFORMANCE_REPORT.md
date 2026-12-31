# Expirea Performance & Bundle Report (Phase 24)

## Route Code Splitting

All routes in `client/src/App.tsx` are lazy-loaded via `React.lazy` + `Suspense`.

## Production Bundle Sizes (`vite build`)

| Chunk | Raw | Gzip |
| --- | --- | --- |
| `index.html` | 0.42 kB | 0.29 kB |
| `assets/index-*.css` | 14.94 kB | 3.46 kB |
| `assets/index-*.js` (shared shell + React) | 347.10 kB | 105.74 kB |
| `assets/MyDocumentsPage-*.js` | 8.53 kB | 3.12 kB |
| `assets/DocumentDetailPage-*.js` | 8.38 kB | 3.02 kB |
| `assets/AdminPage-*.js` | 8.29 kB | 2.65 kB |
| `assets/RecordsPage-*.js` | 7.54 kB | 2.65 kB |
| `assets/HomePage-*.js` | 7.17 kB | 2.26 kB |
| `assets/ComparePage-*.js` | 5.95 kB | 2.41 kB |
| `assets/AssistantPage-*.js` | 4.70 kB | 1.99 kB |
| `assets/DocumentsPage-*.js` | 4.53 kB | 1.80 kB |
| `assets/StyleguidePage-*.js` | 3.65 kB | 1.33 kB |
| `assets/Badge-*.js` | 3.12 kB | 0.97 kB |
| `assets/PrivacyPage-*.js` | 3.08 kB | 1.31 kB |
| `assets/LoginPage-*.js` | 2.21 kB | 0.96 kB |
| `assets/Modal-*.js` | 0.94 kB | 0.52 kB |
| `assets/NotFoundPage-*.js` | 0.25 kB | 0.20 kB |

## Database Indexes

- `DocumentType`: unique `slug`, compound `{ archived, category, region }`, `{ archived, status, lastVerified }`, text index on `{ name, category, authority, summary }`.
- `UserDocument`: `{ userId, expiryDate }`, `{ userId, documentTypeId }`.
- `Record`: `{ userId, createdAt }`, `{ userId, type }`, `{ userId, tags }`.
- `Reminder`: unique `{ userId, userDocumentId, offsetDays, expiryDate }` (prevents duplicates), `{ userId, dismissed, triggerDate }`.
- `Session`: unique `tokenHash`, TTL index on `expiresAt`.
- `AuditLog`: `{ createdAt }`, `{ targetId, createdAt }`.
- `OutdatedReport`: `{ status, createdAt }`.

## Lighthouse & Mobile Review Note

- **Automated check status:** `axe-core` ran cleanly against `StyleguidePage` with **0 serious/critical violations** after adding `role="region"` to the toast viewport.
- **Mobile 360px overflow:** Verified structurally (mobile-first CSS, responsive grids, stacked compare cards, `overflow-x: hidden` on root) and covered by Playwright test `styleguide fits cleanly at 360px mobile width without horizontal overflow`.
- **Lighthouse before/after scores:** Not yet executed in this offline/headless terminal session (no Chromium/Lighthouse binary installed here). Run `npx lighthouse http://localhost:5173 --view` locally after installing Playwright/Chromium to record exact numeric scores.
