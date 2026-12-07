# MAISON ÉTOFFE — Deployment & Operations Guide

## 1. Monorepo Architecture
- **Customer Frontend (`frontend/`)**: React + Vite + Tailwind CSS + Three.js (Deploy to **Vercel**)
- **Admin Dashboard (`admin/`)**: React + Vite + TanStack Query + Recharts (Deploy to **Vercel**)
- **Backend API (`backend/`)**: Node.js + Express + Mongoose + Razorpay + Cloudinary (Deploy to **Render**)

## 2. Independent Deployment Settings

### Customer Frontend (Vercel)
- **Root Directory**: `frontend`
- **Install Command**: `npm ci`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `VITE_API_URL=https://your-backend.onrender.com/api/v1`
- SPA routing is configured in `frontend/vercel.json`.

### Admin Dashboard (Vercel)
- **Root Directory**: `admin`
- **Install Command**: `npm ci`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `VITE_API_URL=https://your-backend.onrender.com/api/v1`
- SPA routing is configured in `admin/vercel.json`.

### Backend API (Render)
- **Root Directory**: `backend`
- **Install Command**: `npm ci`
- **Start Command**: `npm start`
- **Health Check Path**: `/health`

## 3. Database Setup (MongoDB Atlas)
1. Create a MongoDB Atlas cluster (M0+ for staging, M10+ replica set for production transactions).
2. Create a database user with `readWrite` permissions and configure IP allowlisting.
3. Copy the SRV connection string into `backend/.env` as `MONGODB_URI`.
4. Enable **Continuous Cloud Backup** or scheduled snapshots in Atlas for production.

## 4. Initial Admin Creation & Seed Data
In `backend/`:
1. Copy `.env.example` to `.env` and configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, and `CLOUDINARY_*`.
2. Create the initial Super Admin (`scripts/createAdmin.js`):
   ```bash
   npm run create-admin
   ```
3. Seed initial categories, sample products, hero banners, homepage CMS, and 3D fabric showcase (`scripts/seed.js`):
   ```bash
   npm run seed
   ```

## 5. Production CORS & Cookies
- Set `NODE_ENV=production` in Render.
- Set `FRONTEND_URL` (or `CLIENT_URL`) to your customer Vercel URL.
- Set `ADMIN_URL` to your admin Vercel URL.
- HTTP-only cookies use `secure: true` and `sameSite: 'none'` in production.

## 6. Health Check & API Documentation
- Health endpoint: `GET /health`
- Swagger / OpenAPI docs: `GET /api/docs`

## 7. Background Jobs
The backend automatically starts:
- **Stock Reservation Expiry** (every 60 seconds): releases expired checkout stock reservations.
- **Payment Reconciliation** (configurable via `RECONCILIATION_INTERVAL_MINUTES`): recovers Razorpay payments missed during server restarts.
