import { api } from "./api";
import { User } from "@/types";

export interface LoginResult {
  mfa_required?: boolean;
  temp_token?: string;
  access_token?: string;
  refresh_token?: string;
  user?: User;
}

export const authService = {
  login: (email: string, password: string) =>
    api.post<LoginResult>("/auth/login", { email, password }),

  loginMfa: (temp_token: string, mfa_code: string) =>
    api.post("/auth/login/mfa", { temp_token, mfa_code }),

  register: (data: { email: string; username: string; password: string }) =>
    api.post<User>("/auth/register", data),

  getMe: () => api.get<User>("/auth/me"),

  refresh: (refresh_token: string) =>
    api.post("/auth/refresh", { refresh_token }),

  logout: () => api.post("/auth/logout"),

  setupMfa: () => api.post<{ secret: string; qr_code_base64: string; provisioning_uri: string }>("/auth/mfa/setup"),

  enableMfa: (code: string) => api.post("/auth/mfa/enable", { code }),
};
