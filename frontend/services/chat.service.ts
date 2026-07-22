import axios from "axios";
import { api } from "./api";

export interface ChatResponse {
  response: string;
  session_id: string;
}

export const chatService = {
  sendMessage: (message: string, sessionId?: string) =>
    api.post<ChatResponse>("/chat/message", { message, session_id: sessionId }),

  getHistory: (sessionId: string) =>
    api.get("/chat/history", { params: { session_id: sessionId } }),
};

export function getChatErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (error.response?.status === 401) return "Session expired. Please log in again.";
    if (error.code === "ERR_NETWORK") return "Cannot reach the backend. Is it running on port 8000?";
  }
  return "Unable to reach AI service. Ensure the backend is running.";
}

