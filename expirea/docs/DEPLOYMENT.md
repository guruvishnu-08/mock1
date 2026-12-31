# Expirea Deployment & Operations Guide

> **Disclaimer:** Expirea is an information tool, not a government service. Always verify guidance entries against official government sources before marking them `verified`.

## 1. Environment Checklist

Set these environment variables in your host (never commit `.env`):

| Variable | Required in prod | Example | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | `production` | Enables secure defaults and disables verbose logs |
| `PORT` | Yes | `4000` | HTTP port bound by Express |
| `HOST` | Yes | `0.0.0.0` | Listen address inside container/host |
| `CLIENT_ORIGIN` | Yes | `https://expirea.example.com` | Comma-separated exact origin allowlist for CORS |
| `MONGODB_URI` | Yes | `mongodb+srv://...` | Production MongoDB URI (TLS enabled) |
| `USE_MEMORY_DB` | Yes | `false` | Never use in-memory DB in production |
| `SESSION_TTL_DAYS` | Optional | `7` | Session expiry in days (1–30) |
| `COOKIE_SECURE` | Yes | `true` | Requires HTTPS in production |
| `TRUST_PROXY` | Yes (behind proxy) | `true` | Needed behind Render/Fly/Nginx/Cloudflare |
| `STALE_DAYS` | Optional | `180` | Days before verified guidance is flagged stale |
| `VITE_API_BASE_URL` | Optional | `/api` or `https://api.expirea.example.com/api` | Baked into client build at compile time |

## 2. Production Build Commands (Windows PowerShell)

```powershell
Set-Location c:\world\expirea
npm.cmd ci
npm.cmd run build
npm.cmd run seed
```

Start the compiled server:

```powershell
npm.cmd run start --workspace=@expirea/server
```

Serve `client/dist/` from any static host (or reverse-proxy `/api` to the Express server so cookies stay same-origin).

## 3. Database Backup & Restore (MongoDB)

### Backup

```powershell
mongodump --uri="$env:MONGODB_URI" --out="./backups/expirea-backup-$(Get-Date -Format yyyy-MM-dd)"
```

### Restore

```powershell
mongorestore --uri="$env:MONGODB_URI" --drop "./backups/expirea-backup-YYYY-MM-DD"
```

Recommended cadence: daily automated snapshots (e.g., MongoDB Atlas snapshots) + monthly restore drill into a staging database.

## 4. Hosting Options Comparison (Ask before deploying or spending money)

| Option | Best for | Pros | Considerations |
| --- | --- | --- | --- |
| **Render + MongoDB Atlas (M0)** | Quick low-cost full-stack setup | Simple Node service + static site, free starter tiers | Free tier cold starts on web services |
| **Fly.io + MongoDB Atlas** | Low-latency global containers | Predictable Docker deploys, persistent TLS | Requires Dockerfile setup & billing card |
| **Railway + Atlas / Managed DB** | Fast DX for monorepos | Easy env management & preview deploys | Usage-based billing |
| **Self-hosted VPS (Docker + Caddy)** | Full data control | Predictable monthly cost, automatic HTTPS | You own OS patching, backups, and uptime |

## 5. Release Checklist

- [ ] Official sources filled into [official-sources-template.json](./official-sources-template.json) and verified by human reviewer
- [ ] All production env variables set (`COOKIE_SECURE=true`, `USE_MEMORY_DB=false`, exact `CLIENT_ORIGIN`)
- [ ] `npm.cmd run lint`, `npm.cmd run build`, `npm.cmd run test` all passing
- [ ] `npm.cmd audit --omit=dev` reviewed with zero unresolved critical/high findings
- [ ] MongoDB backup schedule enabled and restore tested
- [ ] Privacy page, non-government disclaimer, and `.ics`/CSV exports verified on staging
- [ ] User explicitly approved hosting provider and spend before deploying
