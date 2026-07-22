# Deployment Guide — SENTINEL AI

Complete guide for deploying SENTINEL AI locally and to production cloud platforms.

---

## Architecture Overview

```
┌─────────────────┐     HTTPS/WSS      ┌──────────────────┐
│  Vercel         │ ◄───────────────► │  Render / VPS    │
│  (Next.js UI)   │                   │  (FastAPI API)   │
└─────────────────┘                   └────────┬─────────┘
                                               │
                                    ┌──────────┴──────────┐
                                    │                     │
                             ┌──────▼──────┐      ┌───────▼──────┐
                             │ MongoDB     │      │ Redis        │
                             │ Atlas       │      │ Cloud        │
                             └─────────────┘      └──────────────┘
```

| Component | Recommended platform | Alternative |
|-----------|---------------------|-------------|
| Frontend | Vercel | Docker on VPS, Railway |
| Backend API | Render | Railway, Fly.io, VPS |
| Worker | Render Background Worker | Same VPS as backend |
| MongoDB | MongoDB Atlas | Local Docker (dev only) |
| Redis | Upstash / Redis Cloud | Local Docker (dev only) |

---

## Environment Variables Reference

### Backend (Render / Docker / VPS)

| Variable | Required (prod) | Description | Example |
|----------|-----------------|-------------|---------|
| `ENVIRONMENT` | Yes | `production` | `production` |
| `MONGODB_URL` | Yes | MongoDB connection string | `mongodb+srv://user:pass@cluster.mongodb.net` |
| `MONGODB_DB_NAME` | Yes | Database name | `sentinel_ai` |
| `REDIS_URL` | Yes | Redis connection string | `rediss://default:pass@host:6379` |
| `JWT_SECRET_KEY` | Yes | 32+ char random secret | `openssl rand -hex 32` |
| `FRONTEND_URL` | Yes | Primary frontend origin (CORS) | `https://sentinel.vercel.app` |
| `CORS_ORIGINS` | No | Extra CORS origins (comma-separated) | `https://www.example.com` |
| `API_PUBLIC_URL` | No | Public backend URL for links | `https://sentinel-api.onrender.com` |
| `OPENAI_API_KEY` | No | OpenAI key for AI features | `sk-...` |
| `LOG_INGESTION_API_KEY` | Yes | Secure key for log ingestion API | random string |
| `LOG_LEVEL` | No | Logging level | `INFO` |
| `SMTP_*` | No | Email alert delivery | Gmail App Password |

### Frontend (Vercel / Docker build)

| Variable | Required (prod) | Description | Example |
|----------|-----------------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Yes | Backend REST API base | `https://sentinel-api.onrender.com/api/v1` |
| `NEXT_PUBLIC_WS_URL` | Yes | WebSocket URL | `wss://sentinel-api.onrender.com/ws` |
| `NEXT_PUBLIC_APP_URL` | No | Frontend public URL | `https://sentinel.vercel.app` |
| `NEXT_PUBLIC_API_PORT` | No | LAN dev fallback port | `8000` |

> **Important:** `NEXT_PUBLIC_*` variables are embedded at **build time**. After changing them on Vercel, trigger a redeploy.

---

## MongoDB Atlas Setup

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. **Database Access** → create a database user with read/write role.
3. **Network Access** → add `0.0.0.0/0` (or Render IP ranges) for cloud access.
4. **Connect** → Drivers → copy connection string:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Set `MONGODB_URL` in Render backend environment.
6. After deploy, seed data once from your machine:
   ```bash
   MONGODB_URL="mongodb+srv://..." python scripts/seed_data.py --reset
   ```

---

## Redis Cloud Setup (Optional but Recommended)

1. Create a free database at [upstash.com](https://upstash.com) or [redis.com/cloud](https://redis.com/cloud).
2. Copy the connection URL (use TLS `rediss://` when available).
3. Set `REDIS_URL` on Render backend and worker.

Without Redis, rate limiting and caching degrade; the backend requires Redis at startup.

---

## Render Deployment (Backend + Worker)

### Option A: Blueprint (recommended)

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New** → **Blueprint**.
3. Connect the repository — Render reads `render.yaml`.
4. Set secret environment variables when prompted:
   - `MONGODB_URL`
   - `REDIS_URL`
   - `FRONTEND_URL` (set after Vercel deploy)
   - `OPENAI_API_KEY` (optional)
5. Deploy. Note your backend URL: `https://sentinel-backend-xxxx.onrender.com`.

### Option B: Manual Web Service

1. **New Web Service** → connect repo.
2. **Runtime:** Docker
3. **Dockerfile Path:** `backend/Dockerfile`
4. **Docker Context:** `backend`
5. **Health Check Path:** `/ready`
6. Add all backend environment variables from the table above.
7. **New Background Worker** with same Docker image, command: `python -m app.worker`.

### Post-deploy backend checks

```bash
curl https://YOUR-BACKEND.onrender.com/health
curl https://YOUR-BACKEND.onrender.com/ready
```

Set on Render after frontend is live:
```
FRONTEND_URL=https://your-app.vercel.app
CORS_ORIGINS=https://your-app.vercel.app
API_PUBLIC_URL=https://YOUR-BACKEND.onrender.com
```

---

## Vercel Deployment (Frontend)

1. Push repo to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import repo.
3. Set **Root Directory** to `frontend`.
4. Framework preset: **Next.js** (auto-detected).
5. Add environment variables:

   | Name | Value |
   |------|-------|
   | `NEXT_PUBLIC_API_URL` | `https://YOUR-BACKEND.onrender.com/api/v1` |
   | `NEXT_PUBLIC_WS_URL` | `wss://YOUR-BACKEND.onrender.com/ws` |
   | `NEXT_PUBLIC_APP_URL` | `https://YOUR-APP.vercel.app` |

6. Deploy.
7. Copy the Vercel URL → update `FRONTEND_URL` on Render → redeploy backend.

### Custom domain (optional)

- Add domain in Vercel project settings.
- Update `FRONTEND_URL` and `CORS_ORIGINS` on Render to match.

---

## Self-Hosted Docker (Linux VPS)

For a single server with MongoDB Atlas + Redis Cloud:

```bash
git clone https://github.com/YOUR_ORG/sentinel-ai.git
cd sentinel-ai
cp .env.example .env
# Edit .env: ENVIRONMENT=production, MONGODB_URL, REDIS_URL, FRONTEND_URL, secrets
docker compose -f docker-compose.prod.example.yml up -d --build
```

Access:
- Frontend: `http://SERVER_IP:3000`
- Backend: `http://SERVER_IP:8000`

Put **nginx** or **Caddy** in front for HTTPS. Example Caddy:

```
your-domain.com {
  reverse_proxy localhost:3000
}

api.your-domain.com {
  reverse_proxy localhost:8000
}
```

Then set:
```
FRONTEND_URL=https://your-domain.com
NEXT_PUBLIC_API_URL=https://api.your-domain.com/api/v1
NEXT_PUBLIC_WS_URL=wss://api.your-domain.com/ws
```

---

## Local Development vs Live Deployment

| | Local Development | Live Deployment |
|--|-------------------|-----------------|
| **Purpose** | Build and test on your machine | Public access for users |
| **Frontend** | `npm run dev` or Docker dev compose | Vercel or production Docker |
| **Backend** | `uvicorn --reload` or Docker dev compose | Render / VPS Docker |
| **Database** | Local MongoDB / Docker | MongoDB Atlas |
| **Redis** | Local Redis / Docker | Redis Cloud |
| **URLs** | Optional `.env.local` or LAN auto-detect | Must set `NEXT_PUBLIC_*` + `FRONTEND_URL` |
| **CORS** | All origins allowed in dev | Strict — only `FRONTEND_URL` |
| **Secrets** | Placeholder values OK | Strong JWT + ingestion keys required |

---

## Commands Cheat Sheet

### Local development (no Docker)

```bash
# Terminal 1 — Backend
cd backend && pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — Frontend
cd frontend && npm install
cp .env.example .env.local
npm run dev

# Terminal 3 — Worker (optional)
cd backend && python -m app.worker

# Seed data
MONGODB_URL=mongodb://localhost:27017 python scripts/seed_data.py --reset
```

### Local Docker (full stack)

```bash
cp .env.example .env
docker compose up -d --build                    # production-like containers
docker compose -f docker-compose.yml -f docker-compose.dev.yml up   # hot reload
```

### Production deploy

```bash
# Backend health
curl https://YOUR-API/health
curl https://YOUR-API/ready

# Seed production DB (one time)
MONGODB_URL="mongodb+srv://..." python scripts/seed_data.py --reset

# Frontend build test locally
cd frontend
NEXT_PUBLIC_API_URL=https://YOUR-API/api/v1 \
NEXT_PUBLIC_WS_URL=wss://YOUR-API/ws \
npm run build && npm start
```

### Tests

```bash
cd backend && pip install -r requirements-dev.txt && pytest -v
```

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| CORS errors in browser | Set `FRONTEND_URL` on backend to exact Vercel URL (no trailing slash mismatch) |
| WebSocket fails | Use `wss://` when frontend is HTTPS; ensure Render allows WebSocket |
| `JWT_SECRET_KEY` error on startup | Set a 32+ character secret in production |
| Frontend calls wrong API | Redeploy Vercel after changing `NEXT_PUBLIC_*` |
| `/ready` returns 503 | Check `MONGODB_URL` and `REDIS_URL` connectivity |
| Render cold start | Free tier sleeps after inactivity — first request may be slow |

---

## Security Checklist (Production)

- [ ] `ENVIRONMENT=production`
- [ ] Strong `JWT_SECRET_KEY` (32+ chars)
- [ ] Unique `LOG_INGESTION_API_KEY`
- [ ] `FRONTEND_URL` set to exact production origin
- [ ] MongoDB Atlas IP allowlist configured
- [ ] Redis TLS enabled (`rediss://`)
- [ ] SMTP credentials secured (not in git)
- [ ] `.env` never committed

---

## API Documentation

When backend is running:

- Swagger UI: `https://YOUR-API/docs`
- ReDoc: `https://YOUR-API/redoc`
- Health: `GET /health`
- Readiness: `GET /ready`
