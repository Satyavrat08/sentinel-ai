/**
 * Resolves API and WebSocket URLs from environment variables.
 *
 * Production: set NEXT_PUBLIC_API_URL and NEXT_PUBLIC_WS_URL at build time.
 * Local Docker: env may say localhost — still works when opened on localhost.
 * LAN access: when opened via 192.168.x.x, ignores localhost env and uses same host + port 8000.
 */

const DEFAULT_API_PATH = "/api/v1";
const DEFAULT_WS_PATH = "/ws";
const DEFAULT_API_PORT = process.env.NEXT_PUBLIC_API_PORT?.trim() || "8000";

function trimUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function readEnvApiUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_API_URL?.trim();
  return url ? trimUrl(url) : undefined;
}

function readEnvWsUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_WS_URL?.trim();
  return url ? trimUrl(url) : undefined;
}

function isLocalHostHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function isLocalHostUrl(url: string): boolean {
  try {
    return isLocalHostHostname(new URL(url).hostname);
  } catch {
    return url.includes("localhost") || url.includes("127.0.0.1");
  }
}

/** Use env URL in browser unless it points to localhost while the page is opened on a LAN IP */
function shouldUseEnvInBrowser(envUrl: string | undefined): boolean {
  if (!envUrl) return false;
  if (typeof window === "undefined") return true;
  if (!isLocalHostUrl(envUrl)) return true;
  return isLocalHostHostname(window.location.hostname);
}

function deriveApiFromWindow(): string {
  const { hostname, protocol } = window.location;
  return `${protocol}//${hostname}:${DEFAULT_API_PORT}${DEFAULT_API_PATH}`;
}

function deriveWsFromWindow(): string {
  const { hostname, protocol } = window.location;
  const wsProtocol = protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${hostname}:${DEFAULT_API_PORT}${DEFAULT_WS_PATH}`;
}

export function getApiBaseUrl(): string {
  const envUrl = readEnvApiUrl();
  if (envUrl && shouldUseEnvInBrowser(envUrl)) return envUrl;
  if (typeof window !== "undefined") return deriveApiFromWindow();
  return envUrl || `http://127.0.0.1:${DEFAULT_API_PORT}${DEFAULT_API_PATH}`;
}

export function getWsBaseUrl(): string {
  const envUrl = readEnvWsUrl();
  if (envUrl && shouldUseEnvInBrowser(envUrl)) return envUrl;
  if (typeof window !== "undefined") return deriveWsFromWindow();
  return envUrl || `ws://127.0.0.1:${DEFAULT_API_PORT}${DEFAULT_WS_PATH}`;
}

export function getFrontendUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
}

export function isEnvConfigured(): boolean {
  const api = readEnvApiUrl();
  const ws = readEnvWsUrl();
  if (!api || !ws) return false;
  if (typeof window === "undefined") return true;
  return shouldUseEnvInBrowser(api) && shouldUseEnvInBrowser(ws);
}

export function getNetworkAccessInfo(): {
  frontendUrl: string;
  apiUrl: string;
  wsUrl: string;
  hostname: string;
  isLocalhost: boolean;
  envConfigured: boolean;
} {
  const frontendUrl = getFrontendUrl();
  const apiUrl = getApiBaseUrl();
  const wsUrl = getWsBaseUrl();
  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const isLocalhost = isLocalHostHostname(hostname);
  return { frontendUrl, apiUrl, wsUrl, hostname, isLocalhost, envConfigured: isEnvConfigured() };
}
