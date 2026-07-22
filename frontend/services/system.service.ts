import { api } from "./api";

export interface NetworkInfo {
  lan_ip: string | null;
  frontend_url: string | null;
  api_url: string | null;
  ws_url: string | null;
  instructions: string;
}

export const systemService = {
  getNetworkInfo: () => api.get<NetworkInfo>("/system/network-info"),
};
