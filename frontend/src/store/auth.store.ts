import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { STORAGE } from "@/constants/storage";

export type Role = "OWNER" | "CASHIER";
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  lastLoginAt?: string | null;
  createdAt?: string;
}

interface AuthState {
  token: string | null;
  user: SessionUser | null;
  /** Why the last sign-out happened, shown once on the login page. */
  signOutReason: "expired" | null;
  setSession: (token: string, user: SessionUser) => void;
  setUser: (user: SessionUser) => void;
  signOut: (reason?: "expired") => void;
  clearReason: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signOutReason: null,
      setSession: (token, user) => set({ token, user, signOutReason: null }),
      setUser: (user) => set({ user }),
      signOut: (reason) => set({ token: null, user: null, signOutReason: reason ?? null }),
      clearReason: () => set({ signOutReason: null }),
    }),
    { name: STORAGE.auth, storage: createJSONStorage(() => localStorage), partialize: (s) => ({ token: s.token, user: s.user }) },
  ),
);

/** Where each role lands after signing in. */
export const homeFor = (role: Role) => (role === "OWNER" ? "/app/dashboard" : "/app/pos");
