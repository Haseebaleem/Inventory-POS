import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { qk } from "@/constants/query-keys";
import { errorMessage } from "@/services/api-client";
import { homeFor, useAuthStore } from "@/store/auth.store";
import { authApi } from "../services/auth.api";

export function useLogin(redirectTo?: string | null) {
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => authApi.login(email, password),
    onSuccess: ({ token, user }) => {
      qc.clear(); // nothing from a previous user may show
      setSession(token, user);
      toast.success(`Welcome, ${user.name.split(" ")[0]}`);
      // Only follow same-app paths the role may open.
      const safe = redirectTo && redirectTo.startsWith("/app/") && (user.role === "OWNER" || /^\/app\/(pos|sales|account)/.test(redirectTo));
      navigate(safe ? redirectTo : homeFor(user.role), { replace: true });
    },
  });
}

export function useSignOut() {
  const signOut = useAuthStore((s) => s.signOut);
  const qc = useQueryClient();
  const navigate = useNavigate();
  return () => {
    signOut();
    qc.clear();
    navigate("/login", { replace: true });
    toast("Signed out");
  };
}

/** Refreshes the signed-in user once per visit (name or role may have changed). */
export function useMe() {
  const token = useAuthStore((s) => s.token);
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: qk.me,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { user } = await authApi.me();
      setUser(user);
      return user;
    },
  });
}

export function useUpdateName() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (name: string) => authApi.updateMe(name),
    onSuccess: ({ user }) => {
      setUser(user);
      toast.success("Name saved");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (v: { currentPassword: string; newPassword: string }) => authApi.changePassword(v.currentPassword, v.newPassword),
    onSuccess: () => toast.success("Password changed"),
  });
}

export const useDemoAccounts = () =>
  useQuery({ queryKey: qk.demoAccounts, queryFn: authApi.demoAccounts, staleTime: Infinity, retry: 1 });
