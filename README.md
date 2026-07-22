# SENTINEL AI — Autonomous Security Agent for SOC Automation

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb)](https://www.mongodb.com/atlas)
[![License](https://img.shields.io/badge/License-Proprietary-red)](#license)

Enterprise-grade AI-powered SOC automation platform for log collection, threat detection, AI investigation, automated response, and real-time security operations.

---

## Project Overview

**SENTINEL AI** is a full-stack Security Operations Center (SOC) platform that ingests security logs, detects threats with rule-based and behavioral engines, investigates incidents with AI assistance, and executes automated containment actions — all from a unified dashboard.

The platform supports **local development** on your machine and **public cloud deployment** (Vercel + Render + MongoDB Atlas) without code changes — only environment configuration.

---

## Features

- **Real-time dashboard** — KPIs, charts, threat trends, severity breakdown
- **Alert management** — Filter, acknowledge, resolve, bulk actions
- **Incident investigation** — AI-powered analysis with MITRE mapping
- **Log ingestion & search** — Global search across alerts, incidents, logs
- **Threat intelligence** — IOC tracking, enrichment, risk scoring
- **Automated response** — Block IP, disable user, send alert emails
- **Audit logging** — Full activity trail for compliance
- **RBAC** — Admin, analyst, viewer roles with permission enforcement
- **MFA** — TOTP authenticator support
- **Notifications** — Real-time alerts via WebSocket with sound/toast
- **Dark / Light theme** — User preference with persistence
- **Desktop app** — Optional Electron wrapper (see [docs/DESKTOP.md](docs/DESKTOP.md))
- **Production-ready** — Health checks, CORS, security headers, Docker, cloud deploy configs

---

## Architecture

```
┌──────────────┐   REST + WebSocket   ┌──────────────┐
│   Frontend   │ ◄──────────────────► │   Backend    │
│  Next.js 14  │                      │   FastAPI    │
└──────────────┘                      └──────┬───────┘
                                           │
                    ┌──────────────────────┼──────────────────────┐
                    │                      │                      │
             ┌──────▼──────┐       ┌───────▼───────┐      ┌───────▼───────┐
             │  MongoDB    │       │    Redis      │      │    Worker     │
             │  (Atlas)    │       │   (Cache)     │      │  (Background) │
             └─────────────┘       └───────────────┘      └───────────────┘
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed system design.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS, Framer Motion |
| Backend | FastAPI, Python 3.11, Pydantic v2 |
| Database | MongoDB (Motor async driver) |
| Cache / Queue | Redis |
| AI | OpenAI GPT (optional, with offline fallback) |
| Auth | JWT + refresh tokens, bcrypt, TOTP MFA |
| Real-time | WebSockets |
| Desktop | Electron |
| Containers | Docker, Docker Compose |
| Deploy | Vercel (frontend), Render (backend), MongoDB Atlas |

---

## Screenshots

> Add screenshots of your deployed instance here.

| Dashboard | Alerts | Incidents |
|-----------|--------|-----------|
| _screenshot_ | _screenshot_ | _screenshot_ |

---

## Installation

### Prerequisites

- **Node.js** 20+
- **Python** 3.11+
- **Docker** & Docker Compose (optional, recommended)
- **MongoDB** — local or [MongoDB Atlas](https://www.mongodb.com/atlas) account
- **Redis** — local or [Upstash](https://upstash.com) / Redis Cloud account
- **OpenAI API key** (optional — chatbot works offline without it)

### Clone the repository

```bash
git clone https://github.com/YOUR_ORG/sentinel-ai.git
cd sentinel-ai
```

### Configure environment

```bash
# Root (Docker Compose)
cp .env.example .env

# Or per-service
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

Edit the files with your connection strings and secrets. **Never commit `.env` files.**

---

## Local Development

Local development runs services on your machine for building and testing. URLs default to your local ports unless you set `NEXT_PUBLIC_*` variables.

### Option A — Docker (recommended)

```bash
# Production-like containers (no hot reload)
docker compose up -d --build

# Hot reload for development
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
```

After containers start, open the frontend URL shown in `docker compose ps` (default port **3000**). Seed data:

```bash
MONGODB_URL=mongodb://localhost:27017 python scripts/seed_data.py --reset
```

### Option B — Manual (no Docker)

```bash
# Terminal 1 — Backend
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Terminal 2 — Worker
cd backend && python -m app.worker

# Terminal 3 — Frontend
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

The frontend dev server prints its URL when it starts (default **http://localhost:3000**). The API runs on port **8000**.

### Seed sample data

```bash
MONGODB_URL=mongodb://localhost:27017 python scripts/seed_data.py --reset
python scripts/seed_data.py --full    # extended dataset
```

### Run tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest -v
```

See [docs/TESTING.md](docs/TESTING.md) for the full test guide.

---

## Docker Setup

| File | Purpose |
|------|---------|
| `docker-compose.yml` | Default local stack (MongoDB, Redis, backend, worker, frontend) |
| `docker-compose.dev.yml` | Hot reload overrides (bind mounts) |
| `docker-compose.prod.yml` | Legacy prod overrides for base compose |
| `docker-compose.prod.example.yml` | Self-hosted production example (Atlas + Redis Cloud) |

```bash
# Local stack
docker compose up -d --build

# Development with hot reload
docker compose -f docker-compose.yml -f docker-compose.dev.yml up

# Self-hosted production (configure .env first)
docker compose -f docker-compose.prod.example.yml up -d --build
```

All services use `restart: unless-stopped` (or `always` in production configs).

---

## Environment Variables

Three template files are provided (no secrets):

| File | Used by |
|------|---------|
| [`.env.example`](.env.example) | Docker Compose / full stack |
| [`backend/.env.example`](backend/.env.example) | FastAPI backend |
| [`frontend/.env.example`](frontend/.env.example) | Next.js frontend |

Key production variables:

| Variable | Service | Description |
|----------|---------|-------------|
| `ENVIRONMENT` | Backend | `development` or `production` |
| `MONGODB_URL` | Backend | MongoDB connection string |
| `REDIS_URL` | Backend | Redis connection string |
| `JWT_SECRET_KEY` | Backend | JWT signing secret (32+ chars in prod) |
| `FRONTEND_URL` | Backend | Primary CORS origin |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend API URL (build time) |
| `NEXT_PUBLIC_WS_URL` | Frontend | WebSocket URL (build time) |

Full reference: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#environment-variables-reference)

---

## Deployment Guide

### Local vs Live

| | **Local Setup** | **Live Deployment** |
|--|-----------------|---------------------|
| Goal | Develop and test on your PC | Public access on the internet |
| Frontend | `npm run dev` or local Docker | **Vercel** |
| Backend | `uvicorn` or local Docker | **Render**, Railway, Fly.io, VPS |
| Database | Local MongoDB / Docker | **MongoDB Atlas** |
| Redis | Local Redis / Docker | **Upstash** / Redis Cloud |
| Config | `.env` with localhost URLs | Production URLs + secrets |

### Quick deploy path

1. **MongoDB Atlas** — create cluster, get connection string
2. **Redis Cloud** — create database, get `REDIS_URL`
3. **Render** — deploy backend from `render.yaml`, set env vars
4. **Vercel** — deploy `frontend/`, set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL`
5. **Render** — set `FRONTEND_URL` to your Vercel URL, redeploy
6. **Seed** — run `seed_data.py` against Atlas once

Detailed steps: **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**

### Deploy commands

```bash
# Verify backend after Render deploy
curl https://YOUR-BACKEND.onrender.com/health
curl https://YOUR-BACKEND.onrender.com/ready

# Test frontend production build locally
cd frontend
NEXT_PUBLIC_API_URL=https://YOUR-BACKEND.onrender.com/api/v1 \
NEXT_PUBLIC_WS_URL=wss://YOUR-BACKEND.onrender.com/ws \
npm run build && npm start

# Seed production database (one time)
MONGODB_URL="mongodb+srv://..." python scripts/seed_data.py --reset
```

---

## API Documentation

When the backend is running, interactive docs are available at:

- **Swagger UI:** `{API_URL}/docs`
- **ReDoc:** `{API_URL}/redoc`
- **Health (liveness):** `GET /health`
- **Readiness:** `GET /ready` (checks MongoDB + Redis)

API prefix: `/api/v1`

---

## Login Credentials

After running `scripts/seed_data.py`:

| Email | Password | Role |
|-------|----------|------|
| admin@sentinel.ai | Admin@123 | Admin (full access) |
| analyst@sentinel.ai | Analyst@123 | Analyst |
| viewer@sentinel.ai | Viewer@123 | Viewer (read-only) |

> Change these passwords immediately in any public deployment.

---

## Folder Structure

```
sentinel-ai/
├── backend/                 # FastAPI application
│   ├── app/
│   │   ├── api/             # REST route handlers
│   │   ├── core/            # Config, DB, Redis, middleware, security
│   │   ├── models/          # Pydantic schemas
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Email, geo, helpers
│   │   └── websocket/       # Real-time handlers
│   ├── Dockerfile
│   └── .env.example
├── frontend/                # Next.js application
│   ├── app/                 # App router pages
│   ├── components/          # UI components
│   ├── lib/                 # api-config, utilities
│   ├── services/            # API client modules
│   ├── Dockerfile
│   ├── vercel.json
│   └── .env.example
├── desktop/                 # Electron wrapper
├── docker/                  # MongoDB init, Redis config
├── docs/                    # Architecture, deployment, testing
├── scripts/                 # Seed data, utilities
├── docker-compose.yml
├── docker-compose.prod.example.yml
├── render.yaml              # Render Blueprint
├── .env.example
└── README.md
```

See [docs/FOLDER_STRUCTURE.md](docs/FOLDER_STRUCTURE.md) for details.

---

## Future Enhancements

- Kubernetes Helm charts
- SIEM integrations (Splunk, Elastic, Sentinel)
- SSO / SAML / OIDC
- Multi-tenant organization support
- Advanced ML anomaly detection
- Mobile-optimized SOC view
- Automated playbooks (SOAR)

---

## License

<<<<<<< Updated upstream
Proprietary — SENTINEL AI Platform 
Available
=======
Proprietary — SENTINEL AI Platform. All rights reserved.

---

## Author

**SENTINEL AI Team**

For deployment support, see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).  
For architecture details, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
>>>>>>> Stashed changes
