const { Menu, shell, dialog, app } = require("electron");

function buildMenu({ mainWindow, config, onCheckConnection, onOpenSettings }) {
  const isMac = process.platform === "darwin";

  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "File",
      submenu: [
        {
          label: "Reload Dashboard",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow?.webContents.reload(),
        },
        {
          label: "Force Reload",
          accelerator: "CmdOrCtrl+Shift+R",
          click: () => mainWindow?.webContents.reloadIgnoringCache(),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
        ...(config.isDev
          ? [{ role: "toggleDevTools" }]
          : []),
      ],
    },
    {
      label: "SOC",
      submenu: [
        {
          label: "Dashboard",
          accelerator: "CmdOrCtrl+1",
          click: () => mainWindow?.loadURL(`${config.frontendUrl}/dashboard`),
        },
        {
          label: "Alerts",
          accelerator: "CmdOrCtrl+2",
          click: () => mainWindow?.loadURL(`${config.frontendUrl}/alerts`),
        },
        {
          label: "Incidents",
          accelerator: "CmdOrCtrl+3",
          click: () => mainWindow?.loadURL(`${config.frontendUrl}/incidents`),
        },
        { type: "separator" },
        {
          label: "Check Backend Connection",
          click: onCheckConnection,
        },
        {
          label: "API Documentation",
          click: () => shell.openExternal(`${config.apiUrl}/docs`),
        },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "SENTINEL AI Documentation",
          click: () => shell.openExternal("https://github.com"),
        },
        {
          label: "Report Issue",
          click: () => shell.openExternal("https://github.com/issues"),
        },
        { type: "separator" },
        {
          label: "About SENTINEL AI",
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "About SENTINEL AI",
              message: "SENTINEL AI — Autonomous Security Agent",
              detail: `Version ${config.appVersion}\nEnterprise SOC Automation Platform\n\nFrontend: ${config.frontendUrl}\nAPI: ${config.apiUrl}`,
            });
          },
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

module.exports = { buildMenu };
