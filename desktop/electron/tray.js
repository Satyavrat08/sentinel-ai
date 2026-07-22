const { Tray, Menu, nativeImage, app } = require("electron");
const path = require("path");
const fs = require("fs");

let tray = null;

function getTrayIcon(assetsPath) {
  const iconPath = path.join(assetsPath, "tray-icon.png");
  if (fs.existsSync(iconPath)) {
    const img = nativeImage.createFromPath(iconPath);
    return img.resize({ width: 16, height: 16 });
  }
  // Fallback: 16x16 cyan dot
  const fallback = nativeImage.createFromDataURL(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAHklEQVQ4T2NkYGD4z0ABYBw1gGE0DBhGwwAGBgYAAGQAAV7h6nQAAAAASUVORK5CYII="
  );
  return fallback;
}

function createTray({ assetsPath, mainWindow, config }) {
  tray = new Tray(getTrayIcon(assetsPath));
  tray.setToolTip("SENTINEL AI — SOC Command Center");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Show SENTINEL AI",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: "Dashboard",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.loadURL(`${config.frontendUrl}/dashboard`);
        }
      },
    },
    {
      label: "Alerts",
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.loadURL(`${config.frontendUrl}/alerts`);
        }
      },
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on("double-click", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  return tray;
}

function destroyTray() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

module.exports = { createTray, destroyTray };
