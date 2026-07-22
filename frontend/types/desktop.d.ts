export interface SentinelDesktopAPI {
  platform: string;
  isDesktop: boolean;
  getConfig: () => Promise<{
    platform: string;
    version: string;
    isDev: boolean;
    frontendUrl: string;
    apiUrl: string;
    wsUrl: string;
    isDesktop: boolean;
  }>;
  getVersion: () => Promise<{ app: string; electron: string }>;
  checkHealth: () => Promise<{
    ok: boolean;
    status: number;
    data?: { status: string; service: string };
    error?: string;
  }>;
  setConfig: (key: string, value: unknown) => Promise<boolean>;
  openExternal: (url: string) => Promise<void>;
}

declare global {
  interface Window {
    sentinel?: SentinelDesktopAPI;
  }
}

export {};
