/**
 * SENTINEL AI Desktop — runtime configuration
 */
const Store = require("electron-store");
const path = require("path");

const schema = {
  frontendUrl: {
    type: "string",
    default: "http://localhost:3000",
  },
  apiUrl: {
    type: "string",
    default: "http://localhost:8000",
  },
  wsUrl: {
    type: "string",
    default: "ws://localhost:8000/ws",
  },
  minimizeToTray: {
    type: "boolean",
    default: true,
  },
  launchAtStartup: {
    type: "boolean",
    default: false,
  },
  windowBounds: {
    type: "object",
    default: { width: 1440, height: 900, x: undefined, y: undefined },
  },
  isMaximized: {
    type: "boolean",
    default: false,
  },
};

const store = new Store({ schema, name: "sentinel-config" });

function getConfig() {
  const isDev = !require("electron").app.isPackaged;

  return {
    isDev,
    frontendUrl: process.env.SENTINEL_FRONTEND_URL || store.get("frontendUrl"),
    apiUrl: process.env.SENTINEL_API_URL || store.get("apiUrl"),
    wsUrl: process.env.SENTINEL_WS_URL || store.get("wsUrl"),
    minimizeToTray: store.get("minimizeToTray"),
    launchAtStartup: store.get("launchAtStartup"),
    windowBounds: store.get("windowBounds"),
    isMaximized: store.get("isMaximized"),
    appVersion: require("../package.json").version,
    assetsPath: path.join(__dirname, "..", "assets"),
  };
}

module.exports = { store, getConfig, schema };
