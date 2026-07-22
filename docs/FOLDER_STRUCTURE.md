# SENTINEL AI — Folder Structure

Complete project directory layout with file responsibilities.

---

## Root

```
sentinel-ai/
├── backend/                 # FastAPI Python backend
├── frontend/                # Next.js 14 React frontend
├── desktop/                 # Electron desktop wrapper
├── docker/                  # Docker configs & init scripts
├── docs/                    # Architecture & documentation
├── scripts/                 # Dev utilities & seed data
├── docker-compose.yml       # Multi-service orchestration
├── docker-compose.dev.yml   # Development overrides
├── .env.example             # Environment variable template
├── .gitignore
└── README.md                # Setup & quick start guide
```

---

## Backend (`backend/`)

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                      # FastAPI app entry point
│   │
│   ├── api/                         # REST API route handlers
│   │   ├── __init__.py
│   │   ├── router.py                # Aggregates all routers
│   │   ├── auth.py                  # Login, register, refresh
│   │   ├── logs.py                  # Log ingestion & query
│   │   ├── alerts.py                # Alert CRUD & filters
│   │   ├── incidents.py             # Incident investigation
│   │   ├── dashboard.py             # Dashboard widget data
│   │   ├── response.py              # Automated response actions
│   │   ├── reports.py               # Report generation
│   │   ├── threat_intel.py          # IOC management
│   │   └── chat.py                  # AI chatbot endpoints
│   │
│   ├── models/                      # Pydantic schemas & DB models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── log.py
│   │   ├── alert.py
│   │   ├── incident.py
│   │   ├── report.py
│   │   ├── response_log.py
│   │   └── threat_intel.py
│   │
│   ├── services/                    # Business logic layer
│   │   ├── __init__.py
│   │   ├── auth_service.py
│   │   ├── log_collector.py
│   │   ├── detection_engine.py
│   │   ├── detection_rules/
│   │   │   ├── __init__.py
│   │   │   ├── base.py              # DetectionRule ABC
│   │   │   ├── brute_force.py
│   │   │   ├── port_scan.py
│   │   │   ├── ddos.py
│   │   │   ├── suspicious_downloads.py
│   │   │   └── credential_stuffing.py
│   │   ├── alert_service.py
│   │   ├── incident_service.py
│   │   ├── dashboard_service.py
│   │   ├── response_engine.py
│   │   ├── report_service.py
│   │   ├── threat_intel_service.py
│   │   ├── risk_scoring.py
│   │   ├── anomaly_detector.py
│   │   └── mitre_mapper.py
│   │
│   ├── ai/                          # AI / LLM layer
│   │   ├── __init__.py
│   │   ├── providers/
│   │   │   ├── __init__.py
│   │   │   ├── base.py              # LLMProvider interface
│   │   │   └── openai_provider.py
│   │   ├── prompts/
│   │   │   ├── __init__.py
│   │   │   ├── investigation.py
│   │   │   └── chatbot.py
│   │   ├── investigation_agent.py
│   │   └── chatbot.py
│   │
│   ├── core/                        # App configuration & security
│   │   ├── __init__.py
│   │   ├── config.py                # Settings from env
│   │   ├── database.py              # MongoDB connection
│   │   ├── redis.py                 # Redis connection
│   │   ├── security.py              # JWT, password hashing
│   │   └── dependencies.py          # FastAPI DI dependencies
│   │
│   ├── websocket/                   # Real-time communication
│   │   ├── __init__.py
│   │   ├── manager.py               # Connection manager
│   │   └── handlers.py              # WS event handlers
│   │
│   └── utils/                       # Shared utilities
│       ├── __init__.py
│       ├── geo.py                   # IP geolocation
│       ├── pagination.py
│       └── datetime.py
│
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_logs.py
│   ├── test_detection.py
│   └── test_alerts.py
│
├── requirements.txt
├── requirements-dev.txt
├── Dockerfile
└── .env.example
```

---

## Frontend (`frontend/`)

```
frontend/
├── app/                             # Next.js App Router
│   ├── layout.tsx                   # Root layout (dark theme)
│   ├── page.tsx                     # Redirect to dashboard/login
│   ├── globals.css                  # Tailwind + custom CSS vars
│   │
│   ├── (auth)/                      # Auth route group
│   │   ├── layout.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   └── register/
│   │       └── page.tsx
│   │
│   └── (dashboard)/                 # Protected dashboard routes
│       ├── layout.tsx               # Sidebar + topbar shell
│       ├── dashboard/
│       │   └── page.tsx             # Main SOC dashboard
│       ├── alerts/
│       │   └── page.tsx
│       ├── incidents/
│       │   ├── page.tsx
│       │   └── [id]/
│       │       └── page.tsx         # Investigation detail
│       ├── logs/
│       │   └── page.tsx
│       ├── threat-intel/
│       │   └── page.tsx
│       ├── reports/
│       │   └── page.tsx
│       ├── response/
│       │   └── page.tsx
│       └── settings/
│           └── page.tsx
│
├── components/
│   ├── ui/                          # ShadCN UI primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── input.tsx
│   │   ├── badge.tsx
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── select.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   └── ...
│   │
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── TopBar.tsx
│   │   ├── PageHeader.tsx
│   │   └── AuthGuard.tsx
│   │
│   ├── dashboard/
│   │   ├── StatCard.tsx
│   │   ├── AttackTimeline.tsx
│   │   ├── ThreatDistribution.tsx
│   │   ├── AlertsBySeverity.tsx
│   │   ├── AttackTypePie.tsx
│   │   ├── TopSuspiciousIPs.tsx
│   │   ├── GeoHeatmap.tsx
│   │   └── LiveAlertFeed.tsx
│   │
│   ├── alerts/
│   │   ├── AlertCard.tsx
│   │   ├── AlertFilters.tsx
│   │   └── AlertList.tsx
│   │
│   ├── incidents/
│   │   ├── IncidentTimeline.tsx
│   │   ├── AttackGraph.tsx
│   │   ├── AIAnalysis.tsx
│   │   ├── RelatedLogs.tsx
│   │   └── RecommendedActions.tsx
│   │
│   ├── chat/
│   │   ├── Chatbot.tsx
│   │   ├── ChatMessage.tsx
│   │   └── ChatInput.tsx
│   │
│   └── shared/
│       ├── LoadingSpinner.tsx
│       ├── ErrorBoundary.tsx
│       ├── SeverityBadge.tsx
│       └── GlassCard.tsx
│
├── services/                        # API client layer
│   ├── api.ts                       # Axios instance + interceptors
│   ├── auth.service.ts
│   ├── logs.service.ts
│   ├── alerts.service.ts
│   ├── incidents.service.ts
│   ├── dashboard.service.ts
│   ├── reports.service.ts
│   ├── threat-intel.service.ts
│   └── chat.service.ts
│
├── hooks/
│   ├── useAuth.ts
│   ├── useWebSocket.ts
│   ├── useDashboard.ts
│   ├── useAlerts.ts
│   └── useChat.ts
│
├── store/
│   ├── authStore.ts                 # Zustand auth state
│   ├── alertStore.ts
│   └── dashboardStore.ts
│
├── utils/
│   ├── constants.ts
│   ├── formatters.ts
│   └── cn.ts                        # Tailwind class merge
│
├── lib/
│   └── utils.ts
│
├── public/
│   ├── logo.svg
│   └── favicon.ico
│
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
├── postcss.config.js
├── components.json                  # ShadCN config
├── Dockerfile
└── .env.local.example
```

---

## Desktop (`desktop/`)

```
desktop/
├── electron/
│   ├── main.ts                      # Electron main process
│   ├── preload.ts                   # Context bridge
│   └── menu.ts                      # Application menu
├── assets/
│   ├── icon.png
│   └── icon.ico
├── package.json
├── tsconfig.json
└── main.js                          # Entry (compiled or JS)
```

---

## Docker (`docker/`)

```
docker/
├── mongodb/
│   └── init-mongo.js                # DB initialization & indexes
├── redis/
│   └── redis.conf
└── nginx/
    └── nginx.conf                   # Reverse proxy (production)
```

---

## Scripts (`scripts/`)

```
scripts/
├── seed_data.py                     # Sample logs, alerts, IOCs
├── seed_users.py                    # Default admin/analyst/viewer
└── generate_test_logs.py            # Continuous log generator
```

---

## Documentation (`docs/`)

```
docs/
├── ARCHITECTURE.md                  # System architecture (this repo)
├── FOLDER_STRUCTURE.md              # Directory layout
├── API.md                           # API reference (generated)
└── SETUP.md                         # Development setup guide
```
