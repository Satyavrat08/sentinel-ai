import { api } from "./api";

export interface SearchResult {
  type: "alert" | "incident" | "log";
  id: string;
  title: string;
  subtitle: string;
  path: string;
}

export interface SearchResponse {
  query: string;
  results: SearchResult[];
  total: number;
}

export const searchService = {
  search: (q: string, limit = 15) =>
    api.get<SearchResponse>("/search", { params: { q, limit } }),
};
