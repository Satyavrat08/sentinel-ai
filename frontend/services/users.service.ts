import { api } from "./api";
import { User, UserRole } from "@/types";

export const usersService = {
  list: () => api.get<User[]>("/users"),
  create: (data: { email: string; username: string; password: string; role: UserRole }) =>
    api.post<User>("/users", data),
  update: (id: string, data: Partial<{ username: string; role: UserRole; is_active: boolean }>) =>
    api.patch<User>(`/users/${id}`, data),
  changeRole: (id: string, role: UserRole) =>
    api.patch<User>(`/users/${id}/role`, { role }),
};
