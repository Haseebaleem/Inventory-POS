import { api } from "@/services/api-client";
import type { SessionUser } from "@/store/auth.store";
import type { DemoAccount } from "@/types/api";

export const authApi = {
  login: (email: string, password: string) => api.post<{ token: string; user: SessionUser }>("/auth/login", { email, password }),
  me: () => api.get<{ user: SessionUser }>("/auth/me"),
  updateMe: (name: string) => api.patch<{ user: SessionUser }>("/auth/me", { name }),
  changePassword: (currentPassword: string, newPassword: string) => api.post<{ ok: true }>("/auth/password", { currentPassword, newPassword }),
  demoAccounts: () => api.get<{ enabled: boolean; accounts: DemoAccount[] }>("/public/demo-accounts"),
};
