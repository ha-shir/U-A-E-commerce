# MAISON ÉTOFFE — Luxury Textile & Accessories E-Commerce Platform

A full-stack MERN monorepo for bespoke fabrics, laces, linings, and tailoring accessories, featuring an editorial storefront, an interactive 3D fabric showcase, a precision multi-unit backend API, and a dynamic admin dashboard.

## Project Structure

```text
├── frontend/          # Customer-facing React + Vite + Three.js storefront (Port 5173)
├── admin/             # React + Vite + TanStack Query admin dashboard (Port 5174)
├── backend/           # Node.js + Express + MongoDB REST API (Port 5000)
├── docs/              # Deployment and operations documentation
├── package.json       # Root development orchestration scripts
└── .gitignore         # Monorepo ignore rules
```

## Quick Start

1. **Install all dependencies** from the root directory:
   ```bash
   npm run install:all
   ```
2. **Configure environment variables**:
   - Copy `frontend/.env.example` -> `frontend/.env`
   - Copy `admin/.env.example` -> `admin/.env`
   - Copy `backend/.env.example` -> `backend/.env`
3. **Run all three applications concurrently**:
   ```bash
   npm run dev
   ```
4. **Individual scripts**:
   - `npm run dev:frontend` — Start customer frontend on `http://localhost:5173`
   - `npm run dev:admin` — Start admin dashboard on `http://localhost:5174`
   - `npm run dev:backend` — Start backend API on `http://localhost:5000`
   - `npm run build` — Build both `frontend` and `admin` for production
   - `npm run test:backend` — Run backend Vitest integration suite

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for Vercel, Render, MongoDB Atlas, and Cloudinary deployment instructions.
