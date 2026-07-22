# SENTINEL AI — System Architecture

> Autonomous Security Agent for SOC Automation  
> Enterprise-grade AI-powered SIEM / SOAR platform

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [High-Level Architecture](#high-level-architecture)
3. [Data Flow Pipeline](#data-flow-pipeline)
4. [Technology Stack](#technology-stack)
5. [Component Design](#component-design)
6. [Database Schema](#database-schema)
7. [API Design](#api-design)
8. [Real-Time Architecture](#real-time-architecture)
9. [Security Architecture](#security-architecture)
10. [AI Layer Architecture](#ai-layer-architecture)
11. [Detection Engine](#detection-engine)
12. [Deployment Architecture](#deployment-architecture)
13. [Scalability & Resilience](#scalability--resilience)
14. [Module Dependency Graph](#module-dependency-graph)

---

## Executive Summary

SENTINEL AI is a modular SOC automation platform that ingests security logs from heterogeneous sources, applies rule-based and AI-driven detection, investigates incidents autonomously, correlates threat intelligence, and enables automated response — all surfaced through a premium command-center dashboard.

The system is designed as three deployable surfaces:

| Surface | Role |
|---------|------|
| **Backend (FastAPI)** | Core engine: ingestion, detection, AI, APIs, WebSockets |
| **Frontend (Next.js 14)** | SOC dashboard, incident management, chatbot UI |
| **Desktop (Electron)** | Native wrapper for enterprise desktop deployment |

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER                                       │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐   │
│  │  Electron Desktop │  │  Next.js Web App │  │  External Log Sources    │   │
│  │  (main.js)        │  │  (React + ShadCN)│  │  (Syslog, Agents, API)   │   │
│  └────────┬─────────┘  └────────┬─────────┘  └────────────┬─────────────┘   │
└───────────┼─────────────────────┼──────────────────────────┼─────────────────┘
            │                     │                          │
            └─────────────────────┼──────────────────────────┘
                                  │ HTTPS / WSS
┌─────────────────────────────────▼───────────────────────────────────────────┐
│                         API GATEWAY LAYER (FastAPI)                          │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │ JWT Auth    │  │ RBAC Middleware│ │ Rate Limiter │  │ CORS / Security │  │
│  └─────────────┘  └──────────────┘  └──────────────┘  └─────────────────┘  │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼───────────────────────────────────────────┐
│                           SERVICE LAYER                                      │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Log Collector│  │  Detection   │  │  AI Agent    │  │ Alert Engine │  │
│  │   Service    │──▶│   Engine     │──▶│  Service     │──▶│   Service    │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Incident    │  │  Response    │  │  Report      │  │  Threat Intel│  │
│  │  Service     │  │  Engine      │  │  Generator   │  │  Service     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Risk Score  │  │  Anomaly     │  │  MITRE       │  │  Chatbot     │  │
│  │  Engine      │  │  Detection   │  │  Mapper      │  │  Service     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
└─────────────────────────────────┬───────────────────────────────────────────┘
                                  │
┌─────────────────────────────────▼───────────────────────────────────────────┐
│                          DATA & MESSAGING LAYER                              │
│  ┌─────────────────────┐  ┌─────────────────────┐  ┌─────────────────────┐   │
│  │      MongoDB        │  │       Redis         │  │   OpenAI API        │   │
│  │  (Primary Store)    │  │  (Cache + Queue)    │  │  (LLM Provider)     │   │
│  └─────────────────────┘  └─────────────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Pipeline

```
Log Sources
    │
    ▼
┌─────────────────┐
│  POST /api/logs │  ← Firewall, Linux auth, Windows events, Web, Network
│  Log Ingestion  │
└────────┬────────┘
         │ normalize + enrich (geo, threat intel lookup)
         ▼
┌─────────────────┐
│  MongoDB: logs  │
└────────┬────────┘
         │ async via Redis queue
         ▼
┌─────────────────┐
│ Detection Engine│  ← Rule-based: brute force, port scan, DDoS, etc.
│  (5 core rules) │
└────────┬────────┘
         │ on match
         ▼
┌─────────────────┐
│ MongoDB: alerts │  ← WebSocket broadcast to dashboard
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ AI Investigation│  ← OpenAI analyzes logs, patterns, timeline
│     Agent       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│MongoDB:incidents│  ← Risk score, verdict, remediation
└────────┬────────┘
         │
    ┌────┴────┐
    ▼         ▼
┌────────┐ ┌──────────────┐
│Dashboard│ │Response Engine│ → block IP, disable user, email, reports
└────────┘ └──────────────┘
```

### Pipeline Stages

| Stage | Input | Output | Latency Target |
|-------|-------|--------|----------------|
| Ingestion | Raw log JSON | Normalized log document | < 50ms |
| Enrichment | Log document | Log + geo + TI flags | < 100ms |
| Detection | Log stream | Alert (if rule match) | < 200ms |
| AI Investigation | Alert + related logs | Incident with AI analysis | 2–10s |
| Real-time push | Any state change | WebSocket event | < 100ms |

---

## Technology Stack

### Backend
| Component | Technology | Purpose |
|-----------|------------|---------|
| API Framework | FastAPI 0.110+ | Async REST + WebSocket |
| ODM | Motor (async MongoDB) | Document persistence |
| Auth | python-jose + passlib | JWT + bcrypt |
| Validation | Pydantic v2 | Request/response schemas |
| Queue | Redis + arq/celery-lite | Async job processing |
| AI | OpenAI SDK (abstracted) | Investigation + chatbot |
| Reports | ReportLab / weasyprint | PDF generation |

### Frontend
| Component | Technology | Purpose |
|-----------|------------|---------|
| Framework | Next.js 14 (App Router) | SSR + routing |
| UI | ShadCN UI + Tailwind | Component library |
| State | Zustand | Global state |
| Charts | Recharts | Dashboard visualizations |
| Animation | Framer Motion | Transitions |
| HTTP | Axios + React Query | API client + caching |
| WebSocket | native WebSocket hook | Real-time updates |

### Infrastructure
| Component | Technology |
|-----------|------------|
| Database | MongoDB 7 |
| Cache/Queue | Redis 7 |
| Containerization | Docker + Docker Compose |
| Desktop | Electron 28+ |

---

## Component Design

### 1. Authentication System (`backend/app/api/auth`, `backend/app/core/security`)

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ POST /login  │────▶│ Verify creds │────▶│ Issue JWT    │
└──────────────┘     └──────────────┘     │ access+refresh│
                                          └──────────────┘
┌──────────────┐     ┌──────────────┐
│ POST /register│───▶│ Hash password│───▶ Create user (role: viewer default)
└──────────────┘     └──────────────┘
```

**Roles & Permissions:**

| Permission | Admin | Analyst | Viewer |
|------------|:-----:|:-------:|:------:|
| View dashboard | ✓ | ✓ | ✓ |
| View alerts/incidents | ✓ | ✓ | ✓ |
| Update alert status | ✓ | ✓ | ✗ |
| Execute response actions | ✓ | ✗ | ✗ |
| Manage users | ✓ | ✗ | ✗ |
| Manage threat intel | ✓ | ✓ | ✗ |
| Generate reports | ✓ | ✓ | ✗ |

### 2. Log Collection Engine (`backend/app/services/log_collector.py`)

Accepts logs via REST API with source-type normalization:

| Source Type | Key Fields |
|-------------|------------|
| `firewall` | src_ip, dst_ip, port, action, protocol |
| `linux_auth` | source_ip, user, event_type, success |
| `windows_event` | event_id, user, source_ip, logon_type |
| `web_server` | source_ip, url, method, status_code, user_agent |
| `network_traffic` | source_ip, destination_ip, bytes, protocol |

Normalization pipeline:
1. Validate schema (Pydantic)
2. Parse timestamp to UTC
3. Enrich with geolocation (MaxMind or IP-API)
4. Cross-reference threat intelligence IOCs
5. Persist to `logs` collection
6. Publish to Redis detection queue

### 3. Detection Engine (`backend/app/services/detection_engine.py`)

Rule engine with pluggable rule interface:

```python
class DetectionRule(ABC):
    name: str
    severity: Severity
    mitre_techniques: list[str]

    async def evaluate(self, logs: list[Log], context: DetectionContext) -> DetectionResult | None
```

**Core Rules:**

| Rule | Trigger Condition | Severity | MITRE |
|------|-------------------|----------|-------|
| Brute Force | 20+ failed logins from same IP in 2 min | High | T1110 |
| Port Scan | 10+ unique ports from same IP in 5 min | Medium | T1046 |
| DDoS | 500+ requests from single IP in 1 min | Critical | T1498 |
| Suspicious Downloads | 50+ file downloads in 10 min | Medium | T1105 |
| Credential Stuffing | 10+ unique usernames from same IP in 5 min | High | T1110.004 |

### 4. AI Investigation Agent (`backend/app/ai/investigation_agent.py`)

Provider-agnostic LLM interface:

```
┌─────────────────────────────────────────┐
│           LLMProvider (ABC)              │
│  ┌─────────────┐  ┌─────────────────┐  │
│  │ OpenAIProvider│  │ LocalLLMProvider │  │ ← future
│  └─────────────┘  └─────────────────┘  │
└─────────────────────────────────────────┘
```

**Investigation Output Schema:**
```json
{
  "incident_summary": "string",
  "threat_classification": "Brute Force Attack",
  "risk_score": 91,
  "severity": "critical",
  "timeline": [{"timestamp": "...", "event": "..."}],
  "recommended_actions": ["Block source IP", "Enable MFA"],
  "final_verdict": "Confirmed malicious activity",
  "mitre_mapping": ["T1110", "T1078"]
}
```

### 5. Alert Engine (`backend/app/services/alert_service.py`)

- CRUD for alerts with status workflow: `open` → `investigating` → `resolved`
- Auto-triggers AI investigation on creation
- WebSocket broadcast on state changes
- Severity levels: `low`, `medium`, `high`, `critical`

### 6. Incident Management (`backend/app/services/incident_service.py`)

- One-to-one or one-to-many relationship with alerts
- Stores AI investigation results
- Attack graph data (nodes: IPs, users, hosts; edges: connections)
- Related logs aggregation

### 7. Automated Response Engine (`backend/app/services/response_engine.py`)

| Action | Description | Audit |
|--------|-------------|-------|
| `block_ip` | Add IP to firewall blocklist | response_logs |
| `disable_user` | Disable user account | response_logs |
| `send_email` | SMTP alert to SOC team | response_logs |
| `generate_report` | Emergency PDF report | reports |

All actions require `admin` role and are logged immutably.

### 8. Reports Module (`backend/app/services/report_service.py`)

| Report Type | Content | Formats |
|-------------|---------|---------|
| Incident | Single incident deep-dive | PDF, CSV |
| Daily | 24h alert/incident summary | PDF, CSV |
| Weekly | 7-day trends + top threats | PDF, CSV |
| Threat Summary | TI + detection stats | PDF, CSV |

### 9. AI Security Chatbot (`backend/app/ai/chatbot.py`)

RAG-lite approach:
1. Parse user intent
2. Query relevant MongoDB collections
3. Inject context into LLM prompt
4. Stream response via WebSocket

Supported intents: incident queries, IP analysis, attack explanation, threat summary.

### 10. Threat Intelligence (`backend/app/services/threat_intel_service.py`)

- IOC types: IP, domain, hash, URL
- Feed ingestion API
- Auto-enrichment on log ingest
- Alert correlation: flag if source_ip matches known malicious IOC

---

## Database Schema

### `users`
```javascript
{
  _id: ObjectId,
  email: String,          // unique, indexed
  username: String,       // unique
  hashed_password: String,
  role: "admin" | "analyst" | "viewer",
  is_active: Boolean,
  created_at: DateTime,
  updated_at: DateTime,
  last_login: DateTime
}
```

### `logs`
```javascript
{
  _id: ObjectId,
  timestamp: DateTime,    // indexed
  source_type: String,    // firewall|linux_auth|windows_event|web_server|network_traffic
  source_ip: String,      // indexed
  destination_ip: String,
  event_type: String,     // indexed
  severity: String,
  raw_data: Object,
  geo: { country, city, lat, lon },
  threat_intel_match: Boolean,
  ioc_ids: [ObjectId],
  created_at: DateTime
}
// Indexes: timestamp, source_ip, event_type, compound(source_ip, timestamp)
```

### `alerts`
```javascript
{
  _id: ObjectId,
  alert_type: String,
  source_ip: String,
  severity: "low"|"medium"|"high"|"critical",
  status: "open"|"investigating"|"resolved",
  detection_rule: String,
  log_ids: [ObjectId],
  mitre_techniques: [String],
  threat_intel_match: Boolean,
  created_at: DateTime,
  updated_at: DateTime,
  assigned_to: ObjectId
}
```

### `incidents`
```javascript
{
  _id: ObjectId,
  alert_ids: [ObjectId],
  title: String,
  incident_summary: String,
  threat_classification: String,
  risk_score: Number,       // 0-100
  severity: String,
  status: String,
  timeline: [{ timestamp, event, source }],
  attack_graph: { nodes: [], edges: [] },
  ai_analysis: Object,
  recommended_actions: [String],
  final_verdict: String,
  mitre_mapping: [String],
  related_log_ids: [ObjectId],
  created_at: DateTime,
  resolved_at: DateTime
}
```

### `reports`
```javascript
{
  _id: ObjectId,
  report_type: "incident"|"daily"|"weekly"|"threat_summary",
  title: String,
  generated_by: ObjectId,
  date_range: { start, end },
  content: Object,
  file_path: String,
  format: "pdf"|"csv",
  created_at: DateTime
}
```

### `response_logs`
```javascript
{
  _id: ObjectId,
  action_type: String,
  target: String,
  executed_by: ObjectId,
  status: "success"|"failed",
  details: Object,
  created_at: DateTime
}
```

### `threat_intelligence`
```javascript
{
  _id: ObjectId,
  ioc_type: "ip"|"domain"|"hash"|"url",
  ioc_value: String,      // indexed
  threat_type: String,
  severity: String,
  source_feed: String,
  description: String,
  first_seen: DateTime,
  last_seen: DateTime,
  is_active: Boolean
}
```

---

## API Design

### Base URL: `/api/v1`

#### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | Public | Create account |
| POST | `/auth/login` | Public | Get JWT tokens |
| POST | `/auth/refresh` | Refresh token | Renew access token |
| GET | `/auth/me` | JWT | Current user profile |

#### Logs
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/logs/ingest` | API Key / JWT | Ingest single log |
| POST | `/logs/ingest/bulk` | API Key / JWT | Bulk ingest |
| GET | `/logs` | JWT | Query logs (paginated) |
| GET | `/logs/{id}` | JWT | Get log by ID |

#### Alerts
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/alerts` | JWT | List alerts (filterable) |
| GET | `/alerts/{id}` | JWT | Alert detail |
| PATCH | `/alerts/{id}` | Analyst+ | Update status |
| GET | `/alerts/stats` | JWT | Dashboard stats |

#### Incidents
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/incidents` | JWT | List incidents |
| GET | `/incidents/{id}` | JWT | Full investigation view |
| POST | `/incidents/{id}/investigate` | Analyst+ | Re-run AI investigation |

#### Dashboard
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/dashboard/overview` | JWT | Top cards + widgets data |
| GET | `/dashboard/timeline` | JWT | Attack timeline |
| GET | `/dashboard/threat-map` | JWT | Geolocation data |

#### Response
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/response/block-ip` | Admin | Block IP address |
| POST | `/response/disable-user` | Admin | Disable user |
| POST | `/response/send-alert` | Admin | Email notification |
| GET | `/response/logs` | Admin | Response audit trail |

#### Reports
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/reports/generate` | Analyst+ | Generate report |
| GET | `/reports` | JWT | List reports |
| GET | `/reports/{id}/download` | JWT | Download PDF/CSV |

#### Threat Intelligence
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/threat-intel` | JWT | List IOCs |
| POST | `/threat-intel` | Analyst+ | Add IOC |
| POST | `/threat-intel/check` | JWT | Check value against IOCs |

#### Chatbot
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/chat/message` | JWT | Send chat message |
| GET | `/chat/history` | JWT | Chat history |

#### WebSocket
| Endpoint | Description |
|----------|-------------|
| `WS /ws/alerts` | Live alert feed |
| `WS /ws/dashboard` | Dashboard metric updates |
| `WS /ws/chat` | Chatbot streaming |

---

## Real-Time Architecture

```
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│   Service    │─publish─▶│    Redis     │─subscribe▶│  WebSocket   │
│  (alert created)        │   Pub/Sub    │         │   Manager    │
└──────────────┘         └──────────────┘         └──────┬───────┘
                                                        │
                              ┌─────────────────────────┼─────────────────────────┐
                              ▼                         ▼                         ▼
                        Dashboard UI              Alert Feed Widget           Incident Page
```

**Event Types:**
- `alert.created`, `alert.updated`
- `incident.created`, `incident.updated`
- `dashboard.metrics`
- `chat.token`, `chat.complete`

---

## Security Architecture

### Authentication Flow
1. User submits credentials → bcrypt verify
2. Issue JWT access token (15 min) + refresh token (7 days)
3. All protected routes validate JWT via middleware
4. RBAC decorator checks role against endpoint permission matrix

### API Security
- HTTPS only in production
- CORS restricted to frontend origin
- Rate limiting: 100 req/min per IP (auth: 10/min)
- Input validation via Pydantic on all endpoints
- MongoDB injection prevention via ODM parameterized queries
- Helmet-equivalent security headers

### Secrets Management
- All secrets via environment variables (`.env`)
- Never commit `.env` — use `.env.example` template
- API keys for log ingestion separate from user JWT

---

## AI Layer Architecture

```
backend/app/ai/
├── providers/
│   ├── base.py          # LLMProvider ABC
│   └── openai_provider.py
├── prompts/
│   ├── investigation.py
│   └── chatbot.py
├── investigation_agent.py
├── chatbot.py
└── anomaly_detector.py
```

**Design Principles:**
- Provider abstraction allows swapping OpenAI → Ollama/local models
- Prompts externalized for versioning and A/B testing
- Structured output via JSON mode / function calling
- Token budget management with context window truncation
- Fallback to rule-based analysis if LLM unavailable

---

## Detection Engine

### Rule Evaluation Loop

```
Redis Queue (new_log)
    │
    ▼
Load sliding window logs for source_ip
    │
    ▼
For each rule in DetectionEngine.rules:
    result = rule.evaluate(window_logs)
    if result: create_alert(result)
    │
    ▼
Trigger AI Investigation (async)
```

### Anomaly Detection (ML Module)
- Baseline: rolling 7-day histogram per event_type + source_ip
- Z-score deviation > 3σ → anomaly alert
- Complements rule-based detection for unknown threats

### Risk Scoring Engine
```
risk_score = weighted_sum(
    severity_weight,      # 0.30
    log_volume_weight,    # 0.20
    threat_intel_weight,  # 0.25
    ai_confidence_weight, # 0.25
)
```

---

## Deployment Architecture

```
docker-compose.yml
├── sentinel-backend    (FastAPI, port 8000)
├── sentinel-frontend   (Next.js, port 3000)
├── sentinel-mongodb    (port 27017)
├── sentinel-redis      (port 6379)
└── sentinel-worker     (detection + AI jobs)
```

### Environment Profiles
| Profile | Use Case |
|---------|----------|
| `development` | Hot reload, debug logging |
| `staging` | Production-like, test data |
| `production` | Optimized, TLS, secrets from vault |

---

## Scalability & Resilience

| Concern | Strategy |
|---------|----------|
| Log volume | MongoDB sharding by timestamp; TTL indexes on raw logs |
| Detection latency | Redis queue + horizontal worker scaling |
| AI rate limits | Queue with backoff; batch investigations |
| WebSocket connections | Redis pub/sub for multi-instance fan-out |
| High availability | MongoDB replica set; Redis Sentinel |
| Data retention | Configurable TTL: logs 90d, alerts 1y, incidents permanent |

---

## Module Dependency Graph

```
main.py
 ├── core/
 │    ├── config.py
 │    ├── database.py
 │    ├── security.py
 │    └── dependencies.py
 ├── api/
 │    ├── auth.py          → services/auth_service.py
 │    ├── logs.py          → services/log_collector.py
 │    ├── alerts.py        → services/alert_service.py
 │    ├── incidents.py     → services/incident_service.py
 │    ├── dashboard.py     → services/dashboard_service.py
 │    ├── response.py      → services/response_engine.py
 │    ├── reports.py       → services/report_service.py
 │    ├── threat_intel.py  → services/threat_intel_service.py
 │    └── chat.py          → ai/chatbot.py
 ├── services/
 │    ├── log_collector.py     → detection_engine.py
 │    ├── detection_engine.py  → alert_service.py
 │    ├── alert_service.py     → ai/investigation_agent.py
 │    └── ...
 ├── ai/
 │    ├── investigation_agent.py → providers/openai_provider.py
 │    └── chatbot.py
 └── websocket/
      └── manager.py       → Redis pub/sub
```

---

## Next Steps (Implementation Order)

| Phase | Module | Status |
|-------|--------|--------|
| **1** | Architecture + Folder Structure | ✅ Done |
| **2** | Backend Core | ✅ Done |
| **3** | Detection + Alerts + Incidents | ✅ Done |
| **4** | AI Investigation | ✅ Done |
| **5** | Frontend Dashboard | 🔜 Next |
| 6 | Dashboard APIs + WebSocket | Pending |
| 7 | Response + Reports + Threat Intel | Pending |
| 8 | Frontend (auth, dashboard, pages) | Pending |
| 9 | Electron Desktop Wrapper | Pending |
| 10 | Docker + Sample Data + Setup Guide | Pending |

---

*Document Version: 1.0.0 | Last Updated: 2026-06-22*
