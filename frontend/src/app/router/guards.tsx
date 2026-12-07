import { Navigate, Outlet, useLocation } from "react-router";
import { homeFor, useAuthStore, type Role } from "@/store/auth.store";

/** Signed-in users only; others go to the login page and come back afterwards. */
export function RequireAuth() {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <Outlet />;
}

/** Pages for some roles only: anyone else goes to their own home page. */
export function RequireRole({ roles }: { roles: Role[] }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  if (!roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

/** /app goes to the role's home page. */
export function AppHome() {
  const user = useAuthStore((s) => s.user);
  return <Navigate to={user ? homeFor(user.role) : "/login"} replace />;
}
