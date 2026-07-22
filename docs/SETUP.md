# SENTINEL AI — Development Setup Guide

## Prerequisites

| Tool | Version |
|------|---------|
| Docker Desktop | Latest |
| Node.js | 20+ |
| Python | 3.11+ |
| OpenAI API Key | Required for AI features |

## Step 1: Clone & Configure

```bash
cp .env.example .env
```

Edit `.env` and set:
- `JWT_SECRET_KEY` — random secure string
- `OPENAI_API_KEY` — your OpenAI key
- `LOG_INGESTION_API_KEY` — API key for log agents

## Step 2: Start Infrastructure

```bash
# Full stack
docker-compose up -d

# Development with hot reload
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up
```

## Step 3: Seed Data

```bash
cd backend
pip install -r requirements.txt
cd ..
python scripts/seed_data.py
```

## Step 4: Access Services

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| API Docs | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |

## Step 5: Default Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@sentinel.ai | Admin@123 | admin |
| analyst@sentinel.ai | Analyst@123 | analyst |
| viewer@sentinel.ai | Viewer@123 | viewer |

## Local Development (without Docker)

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Desktop
```bash
cd desktop
npm install
npm run dev
```

## Architecture Reference

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design
- [FOLDER_STRUCTURE.md](./FOLDER_STRUCTURE.md) — Directory layout

## Implementation Phases

1. ✅ Architecture + Folder Structure
2. ✅ Backend Core (log ingestion, detection pipeline, services)
3. ✅ Detection Engine + Alerts + Incidents
4. ✅ AI Investigation (OpenAI + rule-based fallback)
5. ✅ Frontend Dashboard + Real-time
6. ✅ Electron Desktop
7. ✅ Reports + Automated Response
8. ✅ Sample Data + E2E Testing
