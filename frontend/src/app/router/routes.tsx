import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, Navigate, type RouteObject } from "react-router";
import { PageLoader } from "@/components/common/PageLoader";
import { AppLayout } from "@/layouts/AppLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { PublicLayout } from "@/layouts/PublicLayout";
import { RouteError } from "./RouteError";
import { AppHome, RequireAuth, RequireRole } from "./guards";

/** Each page is its own chunk. */
const page = (load: () => Promise<{ default: ComponentType }>) => {
  const C = lazy(load);
  return (
    <Suspense fallback={<PageLoader />}>
      <C />
    </Suspense>
  );
};

const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: page(() => import("@/features/site/pages/HomePage")) },
          { path: "about", element: page(() => import("@/features/site/pages/AboutPage")) },
          { path: "contact", element: page(() => import("@/features/site/pages/ContactPage")) },
          { path: "privacy", element: page(() => import("@/features/site/pages/PrivacyPage")) },
          { path: "terms", element: page(() => import("@/features/site/pages/TermsPage")) },
        ],
      },
      { element: <AuthLayout />, children: [{ path: "login", element: page(() => import("@/features/auth/pages/LoginPage")) }] },
      {
        path: "app",
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <AppHome /> },
              { path: "pos", element: page(() => import("@/features/pos/pages/PosPage")) },
              { path: "sales", element: page(() => import("@/features/sales/pages/SalesPage")) },
              { path: "sales/:id", element: page(() => import("@/features/sales/pages/SaleDetailPage")) },
              { path: "account", element: page(() => import("@/features/auth/pages/AccountPage")) },
              {
                element: <RequireRole roles={["OWNER"]} />,
                children: [
                  { path: "dashboard", element: page(() => import("@/features/dashboard/pages/DashboardPage")) },
                  { path: "reports", element: page(() => import("@/features/reports/pages/ReportsPage")) },
                  { path: "products", element: page(() => import("@/features/products/pages/ProductsPage")) },
                  { path: "products/new", element: page(() => import("@/features/products/pages/ProductFormPage")) },
                  { path: "products/:id", element: page(() => import("@/features/products/pages/ProductDetailPage")) },
                  { path: "products/:id/edit", element: page(() => import("@/features/products/pages/ProductFormPage")) },
                  { path: "categories", element: page(() => import("@/features/products/pages/CategoriesPage")) },
                  { path: "stock", element: page(() => import("@/features/products/pages/StockHistoryPage")) },
                  { path: "staff", element: page(() => import("@/features/staff/pages/StaffPage")) },
                  { path: "inbox", element: page(() => import("@/features/inbox/pages/InboxPage")) },
                  { path: "audit", element: page(() => import("@/features/audit/pages/AuditLogPage")) },
                  { path: "settings", element: page(() => import("@/features/settings/pages/SettingsPage")) },
                ],
              },
              { path: "*", element: page(() => import("@/features/site/pages/NotFoundPage")) },
            ],
          },
        ],
      },
      // Addresses from the first version of the app.
      ...["dashboard", "pos", "sales", "products", "categories", "staff", "business", "audit-logs"].map((p) => ({
        path: p,
        element: <Navigate to={`/app/${{ business: "settings", "audit-logs": "audit" }[p] ?? p}`} replace />,
      })),
      { element: <PublicLayout />, children: [{ path: "*", element: page(() => import("@/features/site/pages/NotFoundPage")) }] },
    ],
  },
];

export const router = createBrowserRouter(routes);
