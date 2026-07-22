const { store } = require("./config");

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;

  if (win.isMaximized()) {
    store.set("isMaximized", true);
  } else {
    store.set("isMaximized", false);
    store.set("windowBounds", win.getBounds());
  }
}

function restoreWindowState(win) {
  const bounds = store.get("windowBounds");
  const isMaximized = store.get("isMaximized");

  if (bounds.width && bounds.height) {
    win.setBounds(bounds);
  }

  if (isMaximized) {
    win.maximize();
  }
}

module.exports = { saveWindowState, restoreWindowState };
