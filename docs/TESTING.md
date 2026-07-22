# SENTINEL AI — Testing Guide

## Test Suite Overview

| File | Coverage |
|------|----------|
| `test_detection.py` | Detection rules, risk scoring |
| `test_auth.py` | Register, login, JWT, RBAC |
| `test_e2e.py` | Log ingest → detection → alerts → incidents |
| `test_api.py` | Dashboard, alerts, reports, response, chat |

Tests use **in-memory MongoDB** (`mongomock-motor`) and **fakeredis** — no Docker required for unit/E2E tests.

---

## Run Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest -v
```

### Run by category

```bash
pytest -v -m e2e          # End-to-end pipeline tests only
pytest tests/test_auth.py # Auth tests only
pytest --cov=app          # With coverage (pip install pytest-cov)
```

---

## Sample Data

### Full reset + seed (recommended first run)

```bash
python scripts/seed_data.py --reset
```

### Extended dataset (all 5 attack types + Windows events)

```bash
python scripts/seed_data.py --full
```

### What gets seeded

| Attack Type | Source IP | Logs |
|-------------|-----------|------|
| Brute Force | 103.152.112.162 | 25 failed logins |
| Port Scan | 45.33.32.156 | 15 ports |
| DDoS | 198.51.100.77 | 520 requests |
| Suspicious Downloads | 203.0.113.45 | 55 downloads |
| Credential Stuffing | 185.220.101.45 | 15 unique usernames |

Plus: 4 IOC types (IP, domain, hash, URL), 3 users, auto-generated alerts + incidents.

---

## Live Log Generator

```bash
# All attack types (30 logs)
python scripts/generate_test_logs.py

# Specific scenario, rapid burst
python scripts/generate_test_logs.py --scenario brute_force --count 25 --burst
```

---

## Platform Verification

Verify all services are running (requires live stack):

```bash
# Start services first
docker-compose up -d
python scripts/seed_data.py --reset
cd frontend && npm run dev

# Then verify
python scripts/verify_platform.py
```

Expected output:
```
  [PASS] Backend health
  [PASS] API docs
  [PASS] Frontend
  [PASS] Auth login
  [PASS] Dashboard API
  [PASS] MongoDB (alerts)
Result: 6/6 checks passed
```

---

## Manual E2E Checklist

- [ ] Login as `admin@sentinel.ai`
- [ ] Dashboard shows stat cards with non-zero values
- [ ] Alerts page lists brute force + port scan alerts
- [ ] Incidents page shows AI investigation results
- [ ] Threat Intel page shows seeded IOCs
- [ ] Generate daily PDF report and download
- [ ] Block IP `103.152.112.162` (admin only)
- [ ] Chatbot responds to "Summarize current threats"
- [ ] WebSocket live feed updates on new alert

---

## CI Integration

```yaml
# Example GitHub Actions step
- name: Run tests
  run: |
    cd backend
    pip install -r requirements-dev.txt
    pytest -v --tb=short
```

---

*SENTINEL AI Test Suite v1.0.0*
