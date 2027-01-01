# MyFit — Real-Time Fitness Coaching Platform

Production-ready, **separately deployable Backend & Frontend** built for **free-tier cloud hosting** with **PostgreSQL (Neon)** and real-time **Server-Sent Events (SSE)**.

## Architecture

```text
MYFIT/
├── backend/              # Standalone Node.js + PostgreSQL + SSE API (Deploy on Render / Koyeb / Railway free tier)
│   ├── src/
│   │   ├── config/       # env loader & validation
│   │   ├── db/           # pg pool, schema.sql, migrate.js, seed.js
│   │   ├── middleware/   # scrypt auth, signed tokens, CORS allowlist, HTTP helpers
│   │   ├── realtime/     # SSE live event bus with 25s keep-alive heartbeats
│   │   ├── routes/       # auth, dashboard, clients, messaging, liveSessions, payments, CRUD tables
│   │   ├── utils/        # macro conversion math, JSON hydration, CRUD helper
│   │   └── server.js     # API server entry point
│   ├── Dockerfile
│   └── .env.example
├── frontend/             # Standalone React 18 + Vite + Tailwind SPA (Deploy on Vercel / Netlify / Cloudflare Pages)
│   ├── src/web/          # Coach / Admin Web Dashboard (incl. Live Sessions & Payment Checkout/Refunds)
│   ├── src/mobile/       # Dual-view Mobile App (Client View & Admin View)
│   ├── vercel.json
│   ├── netlify.toml
│   └── .env.example
├── render.yaml           # One-click Render free backend blueprint
└── package.json          # Root convenience scripts
```

## Key Features
- **Live Coaching Sessions:** Start/schedule group classes & 1-on-1 video rooms, live attendance tracking (`join`/`leave`), and real-time room chat persisted in PostgreSQL (`live_sessions`, `session_participants`, `session_messages`).
- **Payments & Checkout:** Real-time checkout endpoint (`/api/payments/checkout`) with transaction references (`MF-...`), automatic client activation, refund handling (`/api/sales/:id/refund`), and MRR/revenue dashboard.
- **Full FitBudd Module Parity:** Home KPIs, Clients/Leads, Messages & Broadcasts, Check-ins, Fitness (49 exercises, Gym/Home workouts, cardio, schedules), Nutrition (32 foods, live 1-for-1 serving↔grams converter, recipes, meal plans, supplements, schedules), Resources, Explore, Appointments, Smart Flow, Client App Preview, Website Editor, Settings.
- **Dual-View Mobile App (`/mobile.html`):** Switch instantaneously between **Client View** and **Admin View**.

## Local Development

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment:**
   - Copy `backend/.env.example` → `backend/.env` and set your `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct).
   - Optionally copy `frontend/.env.example` → `frontend/.env` (leave `VITE_API_BASE_URL` empty to use the Vite dev proxy to `http://127.0.0.1:4000`).
3. **Run migrations & seed PostgreSQL:**
   ```bash
   npm run migrate
   npm run seed
   ```
4. **Start backend & frontend in two terminals:**
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   - Coach Web Dashboard: `http://localhost:5173/`
   - Mobile App (Client & Admin View): `http://localhost:5173/mobile.html`
   - Backend API Health: `http://127.0.0.1:4000/api/health`

## Free Cloud Deployment Guide

### 1. Database — Neon PostgreSQL (Free)
- Already provisioned (`myfit` database in `TEJA-PROJECT`), or create a free Neon project.
- Copy both the **pooled** URL (`DATABASE_URL`) and **direct** URL (`DATABASE_URL_UNPOOLED`).

### 2. Backend — Render (Free Web Service)
1. Push repo to GitHub.
2. In Render → **New → Blueprint** (uses `render.yaml`) or **Web Service** with Root Directory `backend`.
3. Set environment variables:
   - `DATABASE_URL` = your Neon pooled URL
   - `DATABASE_URL_UNPOOLED` = your Neon direct URL
   - `FRONTEND_ORIGINS` = your Vercel/Netlify frontend URL (e.g. `https://myfit.vercel.app`)
   - `AUTH_SECRET` = random secret string
4. Health check path: `/api/health`.

### 3. Frontend — Vercel (Free)
1. In Vercel → **Import Project** → select this repo.
2. Set **Root Directory** to `frontend`.
3. Add environment variable:
   - `VITE_API_BASE_URL` = your deployed Render backend URL (e.g. `https://myfit-backend.onrender.com`)
4. Deploy! Both `/` (Coach Web Dashboard) and `/mobile.html` (Mobile App) work automatically via `vercel.json`.

## Demo Credentials
- **Coach / Admin:** `coach@myfit.app` / `admin123`
- **Client:** `gaurav@myfit.app` / `client123`
