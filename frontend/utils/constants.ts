export const SEVERITY_COLORS = {
  low: "text-sentinel-green",
  medium: "text-sentinel-yellow",
  high: "text-sentinel-orange",
  critical: "text-sentinel-red",
} as const;

export { getApiBaseUrl as API_URL } from "@/lib/api-config";
