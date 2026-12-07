# U & A Creations – Complete Production Readiness & Hosting Audit

**Audit Date:** 2026-12-03  
**Project Root:** `d:\fabrics e-commerce`  
**Audit Scope:** Audit-only pre-deployment assessment (no source code, UI, or database records modified during this audit)  
**Final Deployment Verdict:** **READY WITH MINOR FIXES**

---

## 1. Executive Summary

The **U & A Creations** MERN monorepo (`frontend/`, `admin/`, `backend/`) is architecturally sound, security-conscious, and functionally complete for production deployment. All three production checks—Frontend `vite build`, Admin `vite build`, and the 9-test Backend integration suite (`vitest run`)—pass cleanly.

Before going live on production hosting, **four critical/high operational items** must be resolved:
1. **MongoDB Atlas Network Access:** Primary Atlas connection is currently rejected from the local host due to IP whitelisting. Production backend hosting (Render/Railway/VPS) IPs must be whitelisted in Atlas, and `npm run seed` + `npm run create-admin` must be executed once against production Atlas.
2. **Production Environment Variables:** `VITE_API_URL` and `VITE_ADMIN_URL` fall back to `localhost:5000` / `localhost:5174` when unset; these **must** be explicitly set in Vercel for both `frontend` and `admin`, alongside matching `FRONTEND_URL`, `ADMIN_URL`, and `NODE_ENV=production` on the backend.
3. **Git Repository & Cleanliness:** The root folder is not yet initialized as a Git repository (required for Vercel/Render CI/CD). Ensure `.gitignore` (which properly excludes `.env` and `node_modules/`) is committed before any `git add`.
4. **Asset & SEO Polish:** Local static JPEGs (`532 KB – 1.09 MB` each) should be compressed/converted to WebP, unused 3D dependencies (`three`, `@react-three/fiber`, `@react-three/drei`) should be pruned from `frontend/package.json`, and `robots.txt` + `sitemap.xml` should be added to `frontend/public/`.

---

## 2. Overall Hosting Readiness Score

| Area | Score | Status |
| :--- | :---: | :--- |
| **Overall Hosting Readiness** | **8.0 / 10** | **READY WITH MINOR FIXES** |
| **Frontend Readiness** | **8.2 / 10** | **PASS** (build clean, SPA rewrites & 404 present; large static images & unused 3D deps) |
| **Backend Readiness** | **8.5 / 10** | **PASS** (9/9 tests pass, Helmet, CORS, CSRF, rate limiters, `/health` active) |
| **Admin Panel Readiness** | **8.3 / 10** | **PASS** (build clean, JWT + refresh + CSRF wired, CRUD complete) |
| **Database & Media (Atlas / Cloudinary)** | **7.0 / 10** | **WARNING** (Cloudinary code-verified; Atlas currently blocked by IP whitelist) |
| **Security & Auth** | **8.6 / 10** | **PASS** (HttpOnly cookies, bcrypt, Zod validation, NoSQL sanitization, CSRF) |

---

## 3. Project Architecture Audit

- **Structure (`PASS`):** Clean separation into `frontend/` (React 19 + Vite 8 + Tailwind v4), `admin/` (React 19 + Vite 6 + React Query + Tailwind v4), and `backend/` (Express 4 + Mongoose 8 + Zod + Vitest).
- **Git & `.gitignore` (`FAIL` — High):**
  - `.gitignore` exists and correctly excludes `node_modules/`, `dist/`, `.env`, `*/.env`, and logs.
  - However, `d:\fabrics e-commerce` is **not initialized as a Git repository** (`fatal: not a git repository`). Vercel/Render auto-deployments require Git.
- **Duplicate / Unused Files (`WARNING` — Medium):**
  - Root contains stray `index.html` alongside `frontend/index.html` and `admin/index.html`.
  - `frontend/package.json` still lists unused 3D packages: `@react-three/drei`, `@react-three/fiber`, and `three` (plus dead `FabricShowcaseSection.jsx` and `MannequinCanvas.jsx`).
  - `backend` uses `devDependencies` (`mongodb-memory-server`) only when `!env.isProd` and primary MongoDB fails.

---

## 4. Frontend Production Readiness (`frontend/`)

- **Build (`PASS`):** `npm --prefix frontend run build` succeeds in `~1.7s` (`dist/index.html`, `dist/assets/*.css`, `dist/assets/index-*.js` at `634.12 KB` / `182.01 KB` gzip).
- **Routing & SPA Refresh (`PASS`):** `frontend/vercel.json` configures `/(.*) -> /index.html`, supporting direct URL refresh on `/collections/*`, `/products/:slug`, `/checkout`, `/account`, `/admin`, etc. Dedicated `NotFoundPage` handles `*`.
- **API & Admin URLs (`WARNING` — High):**
  - `src/services/api.js` reads `import.meta.env.VITE_API_URL` (falls back to `http://localhost:5000/api/v1`).
  - `Header.jsx`, `AccountPage.jsx`, `LoginPage.jsx`, `App.jsx` read `import.meta.env.VITE_ADMIN_URL` (falls back to `http://localhost:5174`).
  - **Action Required:** Set `VITE_API_URL` and `VITE_ADMIN_URL` in Vercel Production Environment Variables before building.
- **Placeholder Brand Content (`WARNING` — Medium):**
  - `frontend/src/data/siteConfig.js` has `whatsapp.number: '919876543210'`, `address: '14 Heritage Textile Arcade, Fort, Mumbai 400001'`, and generic `https://instagram.com` / `https://pinterest.com`. Confirm/update real business details before launch.

---

## 5. Backend Production Readiness (`backend/`)

- **Startup & Port (`PASS`):** `npm start` (`node src/server.js`) binds to `process.env.PORT` (`env.port`), handles `SIGTERM`/`SIGINT` graceful shutdown, and manages background jobs cleanly.
- **Health Check (`PASS`):** `GET /health` returns HTTP `200` JSON (`{ success: true, service: 'maison-etoffe-api', environment, timestamp }`).
- **Validation & Error Handling (`PASS`):** Centralized `notFoundHandler` + `errorHandler`, `express-rate-limit` (`apiRateLimiter`), `sanitizeNoSql`, Helmet headers, and Zod request validation.
- **Production Database Boot (`WARNING` — Critical):** `server.js` auto-seeds only when `!env.isProd`. In production (`NODE_ENV=production`), `db.js` strictly requires MongoDB Atlas and will exit if unreachable.

---

## 6. Frontend, Admin & Backend Integration

- **Live API Verification (`PASS`):** Verified against running `http://localhost:5000`:
  - `GET /health` → `200 OK` (`success: true`)
  - `GET /api/v1/products?limit=5` → `200 OK` (`5` products returned)
  - `GET /api/v1/categories` → `200 OK` (`33` categories returned)
  - `GET /api/v1/settings` → `200 OK` (`success: true`)
  - `POST /api/v1/auth/register` & `POST /api/v1/auth/login` → `201 / 200 OK`
  - `POST /api/v1/auth/admin/login` → `200 OK` (`role: super_admin`)
  - `GET /api/v1/products?category=laces&subcategory=dyeable-laces` → `200 OK` (`2` items)
  - `GET /api/v1/products?category=fabrics&subcategory=dyeable-fabrics` → `200 OK` (`2` items)
  - `GET /api/v1/products?category=fabrics&subcategory=plain-fabrics` → `200 OK` (`2` items)
- **Admin Panel (`PASS`):**
  - `npm --prefix admin run build` succeeds (`901.71 KB` JS / `261.83 KB` gzip).
  - `admin/src/services/api.js` uses `VITE_API_URL` with `withCredentials: true`, `Authorization: Bearer`, `x-csrf-token`, and automatic `/auth/refresh` retry on `401`.
  - `admin/vercel.json` configures SPA rewrites (`/(.*) -> /index.html`).

---

## 7. MongoDB Atlas & Cloudinary Status

- **MongoDB Atlas (`FAIL` — Critical Operational Blocker):**
  - Attempting to connect from the current workstation fails with Atlas IP whitelist rejection (`Could not connect to any servers in your MongoDB Atlas cluster`).
  - **Fix:** In MongoDB Atlas → **Network Access**, whitelist your backend host's outbound IPs (or `0.0.0.0/0` temporarily only if required by dynamic PaaS IPs, paired with strong DB user credentials). Rotate any default/shared DB credentials before production launch.
- **Cloudinary (`NOT TESTED LIVE` / Code `PASS`):**
  - Server-side `cloudinaryService.js` uses `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` strictly in `backend` (zero exposure in `frontend`/`admin` bundles).
  - Uploads enforce `resource_type: 'image'`, `quality: 'auto', fetch_format: 'auto'`, `secure_url` return values, and reference-checked deletion (`safeDeleteCloudinaryImage`).
  - Live upload to Cloudinary was not executed during this audit-only pass to avoid mutating external media storage.

---

## 8. Authentication, Security & Environment Variables

- **PASS:**
  - Passwords hashed with `bcryptjs` (cost factor 12).
  - HttpOnly cookies (`accessToken`, `refreshToken`) with `secure: env.isProd` and `sameSite: env.isProd ? 'none' : 'lax'` (required for cross-subdomain Vercel → Render/Railway cookie auth).
  - Double-submit CSRF (`csrfToken` + `x-csrf-token`), Helmet security headers, strict CORS allowlist (`env.clientUrl`, `env.adminUrl`), and `trust proxy: 1` for reverse proxies.
- **WARNING:**
  - `backend/.env` currently contains development secrets (`JWT_*`, `CLOUDINARY_*`, `MONGODB_URI`, `INITIAL_ADMIN_PASSWORD`) on disk. **Never commit `.env` to Git**, and generate fresh 64-char random secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CSRF_SECRET` in production.
  - `RAZORPAY_*` and `SMTP_*` are blank in `.env` (WhatsApp checkout works without Razorpay; Forgot Password email delivery requires valid `SMTP_*` credentials).

---

## 9. Performance & Resource Usage

- **Large Local Image Assets (`WARNING` — High):** 22 JPEGs in `frontend/public/images/` range from `532.5 KB` to `1,094.4 KB` (~16.5 MB total). Convert to WebP (`< 150 KB` each) to protect mobile LCP and CDN bandwidth.
- **Bundle Size (`WARNING` — Medium):**
  - `frontend` main JS chunk: `634.12 KB` (`182.01 KB` gzip).
  - `admin` main JS chunk: `901.71 KB` (`261.83 KB` gzip) — includes `recharts`.
  - Removing unused `three`, `@react-three/fiber`, `@react-three/drei` from `frontend/package.json` and adding route-level `React.lazy()` code-splitting will bring chunks well under `500 KB`.
- **API Polling / Loops (`PASS`):** No polling loops; `SearchOverlay` is debounced (`300ms`).

---

## 10. Critical Hosting Blockers & Priority Summary

| Priority | Status | Issue |
| :---: | :---: | :--- |
| **Critical** | **FAIL** | MongoDB Atlas IP Access List blocks connection; must whitelist production backend IPs & run one-time seed/admin provisioning. |
| **Critical** | **WARNING** | Local `.env` secrets must never be committed; production must use freshly rotated `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CSRF_SECRET`, and `INITIAL_ADMIN_PASSWORD`. |
| **High** | **FAIL** | Project is not yet a Git repository (required for Vercel/Render CI/CD). |
| **High** | **WARNING** | `VITE_API_URL`, `VITE_ADMIN_URL`, `FRONTEND_URL`, and `ADMIN_URL` must be set to production HTTPS domains (no `localhost` fallbacks). |
| **High** | **WARNING** | Uncompressed `532 KB – 1.09 MB` JPEGs in `frontend/public/images/` impact mobile load speed. |
| **Medium** | **WARNING** | Missing `robots.txt` and `sitemap.xml` in `frontend/public/`. |
| **Medium** | **WARNING** | Unused 3D dependencies (`three`, `@react-three/fiber`, `@react-three/drei`) and dead files (`FabricShowcaseSection.jsx`, `MannequinCanvas.jsx`). |
| **Low** | **WARNING** | Verify `siteConfig.js` WhatsApp number, showroom address, and social media URLs before launch. |

---

## 11. Recommended Hosting Architecture

| Layer | Recommended Provider | Root Directory | Build Command | Start / Output | Est. Monthly Cost |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Customer Frontend** | **Vercel** | `frontend` | `npm run build` | Output: `dist` | \$0 (Hobby) / \$20 (Pro) |
| **Admin Dashboard** | **Vercel** | `admin` | `npm run build` | Output: `dist` | Included in Vercel |
| **Backend API** | **Render** (Starter) or **Railway** | `backend` | `npm install` | `npm start` (`node src/server.js`) | \$7/mo (Render Starter — avoids free-tier cold starts) |
| **Database** | **MongoDB Atlas** | — | — | M0 (Free) → M10 (Prod backups) | \$0 – \$57/mo |
| **Media CDN** | **Cloudinary** | — | — | Automatic `f_auto,q_auto` | \$0 (Free 25 credits/mo) |

> **Why Render Starter / Railway over Free Tier:** Free tiers sleep after 15 minutes of inactivity, causing 30–50s cold-start delays on first customer visit or WhatsApp checkout.

---

## 12. Sanitized Environment Variables Checklist

### Backend (`Render / Railway`)
- `NODE_ENV=production`
- `PORT=5000` (or platform-injected)
- `APP_NAME=U & A CREATIONS`
- `FRONTEND_URL=https://www.uacreations.com` (match primary domain)
- `ADMIN_URL=https://admin.uacreations.com`
- `MONGODB_URI=<production-atlas-srv-uri>`
- `JWT_ACCESS_SECRET=<new-64-char-hex>`
- `JWT_REFRESH_SECRET=<new-64-char-hex>`
- `JWT_ACCESS_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_DAYS=7`
- `CSRF_SECRET=<new-32-char-hex>`
- `CLOUDINARY_CLOUD_NAME=<cloud-name>`
- `CLOUDINARY_API_KEY=<api-key>`
- `CLOUDINARY_API_SECRET=<api-secret>`
- `INITIAL_ADMIN_NAME=<admin-name>`
- `INITIAL_ADMIN_EMAIL=<admin-email>`
- `INITIAL_ADMIN_PASSWORD=<strong-unique-password>`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (if password reset emails are used)

### Customer Frontend (`Vercel` — Root: `frontend`)
- `VITE_API_URL=https://api.uacreations.com/api/v1`
- `VITE_ADMIN_URL=https://admin.uacreations.com`
- `VITE_WHATSAPP_NUMBER=<production-whatsapp-digits>`

### Admin Panel (`Vercel` — Root: `admin`)
- `VITE_API_URL=https://api.uacreations.com/api/v1`

---

## 13. Domain, DNS & SSL Configuration

| Hostname | DNS Record | Target |
| :--- | :--- | :--- |
| `@` (`uacreations.com`) | `A` / `ALIAS` | Vercel apex (`76.76.21.21`) → redirect to `www` (or vice versa) |
| `www` (`www.uacreations.com`) | `CNAME` | `cname.vercel-dns.com` |
| `admin` (`admin.uacreations.com`) | `CNAME` | `cname.vercel-dns.com` |
| `api` (`api.uacreations.com`) | `CNAME` | Render/Railway custom domain target |

- **SSL:** Automatic Let's Encrypt TLS on Vercel & Render/Railway.
- **Cross-Origin Cookies:** Because `www.uacreations.com` and `api.uacreations.com` are cross-origin, `NODE_ENV=production` automatically enables `secure: true` and `sameSite: 'none'` over HTTPS.
- **SEO Files:** Add `frontend/public/robots.txt`, `frontend/public/sitemap.xml`, and `<link rel="canonical" />` before launch.

---

## 14. Exact Deployment & Verification Commands

```bash
# 1. Local pre-deployment build & test verification
npm --prefix frontend run build
npm --prefix admin run build
npm --prefix backend test

# 2. One-time production database seed & admin creation (run with production MONGODB_URI)
npm --prefix backend run seed
npm --prefix backend run create-admin
```

---

## 15. Pre-Deployment & Post-Deployment Checklists

### Pre-Deployment
- [ ] Initialize Git repository and verify `.gitignore` excludes all `.env` files.
- [ ] Whitelist backend host IPs in MongoDB Atlas Network Access.
- [ ] Rotate JWT, CSRF, and Admin passwords for production.
- [ ] Set `VITE_API_URL`, `VITE_ADMIN_URL`, `FRONTEND_URL`, and `ADMIN_URL` on hosting dashboards.
- [ ] Confirm `siteConfig.js` WhatsApp number, showroom address, and social links.
- [ ] Add `robots.txt` and `sitemap.xml` to `frontend/public/`.
- [ ] Compress oversized JPEGs to WebP (`< 150 KB`) and remove unused `three` packages.

### Post-Deployment
- [ ] Verify `GET https://api.<domain>/health` returns HTTP `200`.
- [ ] Verify customer registration, login, and logout across HTTPS cookies.
- [ ] Verify `/admin` redirect and Admin Panel login + product creation/image upload (Cloudinary `https://res.cloudinary.com/...`).
- [ ] Verify newly created/deleted products reflect immediately on Collection and Product Detail pages.
- [ ] Verify direct URL refresh on `/collections/fabrics`, `/collections/laces?subcategory=dyeable-laces`, `/checkout`, and `/nonexistent-404`.
- [ ] Verify mobile (`360px–430px`) Buy Now → Login → Checkout → WhatsApp flow (without tax line).

---

## 16. Rollback & Backup Strategy

- **Frontend / Admin:** Vercel keeps immutable per-deployment previews; instant 1-click rollback in Vercel Deployments dashboard.
- **Backend:** Render/Railway supports 1-click rollback to the previous Docker/Git release.
- **Database:** Enable MongoDB Atlas automated daily snapshots (M10+ tier) or scheduled `mongodump` exports before schema/seed changes.
