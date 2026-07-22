# SENTINEL AI — Desktop Application

Native Electron wrapper for the SENTINEL AI SOC platform.

---

## Features

| Feature | Description |
|---------|-------------|
| **Native Window** | 1440×900 resizable SOC command center |
| **Splash Screen** | Branded startup animation |
| **System Tray** | Minimize to tray, quick navigation |
| **App Menu** | Keyboard shortcuts (Ctrl+1/2/3 for pages) |
| **Single Instance** | Prevents duplicate app windows |
| **Security** | Context isolation, sandbox, navigation lockdown |
| **Backend Health** | Menu + UI status for API connectivity |
| **Window State** | Remembers size, position, maximized state |
| **Production Build** | NSIS installer (Windows), DMG (macOS), AppImage (Linux) |

---

## Architecture

```
desktop/
├── main.js                 # Entry point → electron/main.js
├── electron/
│   ├── main.js             # Main process
│   ├── preload.js          # Context bridge (window.sentinel)
│   ├── config.js           # electron-store settings
│   ├── menu.js             # Application menu
│   ├── tray.js             # System tray
│   ├── window-state.js     # Window persistence
│   └── security.js         # Navigation + health checks
├── assets/
│   ├── icon.svg
│   ├── icon.png            # Generated (256×256)
│   └── tray-icon.png       # Generated (16×16)
└── scripts/
    └── generate-icons.js
```

### IPC Bridge (`window.sentinel`)

```typescript
window.sentinel.getConfig()    // App URLs, version, platform
window.sentinel.checkHealth()  // Backend /health check
window.sentinel.getVersion()   // App + Electron versions
window.sentinel.setConfig()    // Update stored settings
window.sentinel.openExternal() // Open URL in system browser
```

---

## Development

### Prerequisites

1. Backend running on `http://localhost:8000`
2. Frontend running on `http://localhost:3000`

### Start Desktop App

```bash
# Terminal 1 — Backend
cd backend && uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend && npm run dev

# Terminal 3 — Desktop
cd desktop
npm install
npm run dev
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SENTINEL_FRONTEND_URL` | `http://localhost:3000` | Next.js app URL |
| `SENTINEL_API_URL` | `http://localhost:8000` | FastAPI backend URL |
| `SENTINEL_WS_URL` | `ws://localhost:8000/ws` | WebSocket URL |

---

## Production Build

### Generate Icons

```bash
cd desktop
npm run icons
```

### Build Installers

```bash
cd desktop
npm install
npm run build        # Current platform
npm run build:win    # Windows NSIS installer
npm run build:mac    # macOS DMG
npm run build:linux  # Linux AppImage + deb
```

Output: `desktop/dist/`

### Production Deployment Model

The desktop app loads the web frontend from a configured URL:

```
┌─────────────────┐     HTTP/WS      ┌─────────────────┐
│  Electron App   │ ───────────────▶ │  Next.js Server │
│  (Desktop)      │                  │  (or CDN)       │
└────────┬────────┘                  └─────────────────┘
         │
         │  API calls via frontend
         ▼
┌─────────────────┐
│  FastAPI Backend│
│  MongoDB + Redis│
└─────────────────┘
```

Set production URLs before building:

```bash
set SENTINEL_FRONTEND_URL=https://soc.yourcompany.com
set SENTINEL_API_URL=https://api.yourcompany.com
cd desktop && npm run build:win
```

Or configure via `electron-store` after first launch (Settings page).

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+1` | Dashboard |
| `Ctrl+2` | Alerts |
| `Ctrl+3` | Incidents |
| `Ctrl+R` | Reload |
| `Ctrl+Shift+R` | Force reload |
| `F11` | Fullscreen |

---

## System Tray

- **Double-click** — Show window
- **Right-click** — Dashboard, Alerts, Quit
- Close button minimizes to tray (configurable)

---

## Security

- `contextIsolation: true` — Renderer cannot access Node.js
- `nodeIntegration: false` — No direct Node in renderer
- `sandbox: true` — Chromium sandbox enabled
- Navigation restricted to configured frontend origin
- External links open in system browser

---

*SENTINEL AI Desktop v1.0.0*
