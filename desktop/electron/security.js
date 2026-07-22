const { net } = require("electron");

async function checkBackendHealth(apiUrl) {
  return new Promise((resolve) => {
    const healthUrl = `${apiUrl.replace(/\/$/, "")}/health`;
    const request = net.request({ method: "GET", url: healthUrl });

    request.on("response", (response) => {
      let body = "";
      response.on("data", (chunk) => { body += chunk; });
      response.on("end", () => {
        try {
          const data = JSON.parse(body);
          resolve({ ok: response.statusCode === 200, status: response.statusCode, data });
        } catch {
          resolve({ ok: response.statusCode === 200, status: response.statusCode, data: null });
        }
      });
    });

    request.on("error", (err) => {
      resolve({ ok: false, status: 0, error: err.message });
    });

    request.end();
  });
}

function isAllowedNavigation(url, config) {
  try {
    const parsed = new URL(url);
    const allowed = new URL(config.frontendUrl);
    if (parsed.origin === allowed.origin) return true;
    if (config.isDev && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

module.exports = { checkBackendHealth, isAllowedNavigation };
