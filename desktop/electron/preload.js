const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("sentinel", {
  platform: process.platform,
  isDesktop: true,

  getConfig: () => ipcRenderer.invoke("sentinel:get-config"),
  getVersion: () => ipcRenderer.invoke("sentinel:get-version"),
  checkHealth: () => ipcRenderer.invoke("sentinel:check-health"),
  setConfig: (key, value) => ipcRenderer.invoke("sentinel:set-config", key, value),
  openExternal: (url) => ipcRenderer.invoke("sentinel:open-external", url),
});
