const {
  app,
  BrowserWindow,
  shell,
  dialog,
  ipcMain,
  nativeImage,
  Menu,
} = require("electron");
const path = require("path");
const fs = require("fs");

const { getConfig, store } = require("./config");
const { saveWindowState, restoreWindowState } = require("./window-state");
const { buildMenu } = require("./menu");
const { createTray, destroyTray } = require("./tray");
const { checkBackendHealth, isAllowedNavigation } = require("./security");

let mainWindow = null;
let splashWindow = null;
let config = null;

app.isQuitting = false;

// Single instance lock
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function getAppIcon() {
  const iconPath = path.join(config.assetsPath, "icon.png");
  if (fs.existsSync(iconPath)) {
    return nativeImage.createFromPath(iconPath);
  }
  return undefined;
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 420,
    height: 280,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    center: true,
    skipTaskbar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });

  const splashHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: 'Segoe UI', system-ui, sans-serif;
          background: rgba(10, 14, 23, 0.95);
          border: 1px solid rgba(0, 255, 200, 0.2);
          border-radius: 16px;
          height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #f1f5f9;
          -webkit-app-region: drag;
        }
        .logo {
          width: 56px; height: 56px;
          border-radius: 14px;
          background: rgba(0, 255, 200, 0.1);
          border: 1px solid rgba(0, 255, 200, 0.3);
          display: flex; align-items: center; justify-content: center;
          font-size: 28px; margin-bottom: 16px;
        }
        h1 { font-size: 18px; color: #00ffc8; letter-spacing: 2px; }
        p { font-size: 12px; color: #94a3b8; margin-top: 6px; }
        .loader {
          width: 120px; height: 3px;
          background: rgba(255,255,255,0.1);
          border-radius: 2px;
          margin-top: 24px;
          overflow: hidden;
        }
        .loader::after {
          content: '';
          display: block;
          width: 40%;
          height: 100%;
          background: #00ffc8;
          border-radius: 2px;
          animation: load 1.2s ease-in-out infinite;
        }
        @keyframes load {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
      </style>
    </head>
    <body>
      <div class="logo">🛡</div>
      <h1>SENTINEL AI</h1>
      <p>Initializing SOC Command Center...</p>
      <div class="loader"></div>
    </body>
    </html>
  `;

  splashWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml)}`);
}

function createMainWindow() {
  config = getConfig();

  mainWindow = new BrowserWindow({
    width: config.windowBounds.width || 1440,
    height: config.windowBounds.height || 900,
    minWidth: 1024,
    minHeight: 768,
    show: false,
    title: "SENTINEL AI",
    backgroundColor: "#0a0e17",
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
    autoHideMenuBar: !config.isDev,
  });

  restoreWindowState(mainWindow);

  // Navigation security
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedNavigation(url, config)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("did-finish-load", () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on("close", (event) => {
    saveWindowState(mainWindow);
    if (config.minimizeToTray && !app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.on("resize", () => saveWindowState(mainWindow));
  mainWindow.on("move", () => saveWindowState(mainWindow));

  const onCheckConnection = async () => {
    const result = await checkBackendHealth(config.apiUrl);
    dialog.showMessageBox(mainWindow, {
      type: result.ok ? "info" : "warning",
      title: "Backend Connection",
      message: result.ok ? "Backend is online" : "Backend is unreachable",
      detail: result.ok
        ? `API: ${config.apiUrl}\nStatus: ${result.data?.status || "healthy"}`
        : `Could not connect to ${config.apiUrl}\n${result.error || `HTTP ${result.status}`}\n\nEnsure the backend is running.`,
    });
  };

  const menu = buildMenu({
    mainWindow,
    config,
    onCheckConnection,
  });
  Menu.setApplicationMenu(menu);

  createTray({ assetsPath: config.assetsPath, mainWindow, config });

  mainWindow.loadURL(config.frontendUrl).catch(() => {
    dialog.showErrorBox(
      "Connection Failed",
      `Could not load ${config.frontendUrl}\n\nStart the frontend with: cd frontend && npm run dev`
    );
    if (splashWindow) splashWindow.close();
    mainWindow.show();
  });
}

// IPC handlers
function registerIpcHandlers() {
  ipcMain.handle("sentinel:get-config", () => {
    const c = getConfig();
    return {
      platform: process.platform,
      version: c.appVersion,
      isDev: c.isDev,
      frontendUrl: c.frontendUrl,
      apiUrl: c.apiUrl,
      wsUrl: c.wsUrl,
      isDesktop: true,
    };
  });

  ipcMain.handle("sentinel:check-health", async () => {
    const c = getConfig();
    return checkBackendHealth(c.apiUrl);
  });

  ipcMain.handle("sentinel:get-version", () => {
    return { app: getConfig().appVersion, electron: process.versions.electron };
  });

  ipcMain.handle("sentinel:set-config", (_, key, value) => {
    const allowed = ["frontendUrl", "apiUrl", "wsUrl", "minimizeToTray", "launchAtStartup"];
    if (allowed.includes(key)) {
      store.set(key, value);
      return true;
    }
    return false;
  });

  ipcMain.handle("sentinel:open-external", (_, url) => {
    shell.openExternal(url);
  });
}

app.whenReady().then(() => {
  config = getConfig();
  registerIpcHandlers();
  createSplashWindow();
  createMainWindow();
});

app.on("before-quit", () => {
  app.isQuitting = true;
  destroyTray();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (mainWindow) {
    mainWindow.show();
  } else {
    createMainWindow();
  }
});
