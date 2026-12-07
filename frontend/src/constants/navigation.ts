import { Archive, BarChart3, ClipboardList, Inbox, LayoutDashboard, Package, Receipt, Settings, ShoppingCart, Tags, UserCircle, Users, type LucideIcon } from "lucide-react";
import type { Role } from "@/store/auth.store";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  /** data-tour name, so tours can point at the link. */
  tour?: string;
}
export interface NavSection {
  heading: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  {
    heading: "Overview",
    items: [
      { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["OWNER"] },
      { to: "/app/reports", label: "Reports", icon: BarChart3, roles: ["OWNER"], tour: "nav-reports" },
    ],
  },
  {
    heading: "Selling",
    items: [
      { to: "/app/pos", label: "Till", icon: ShoppingCart, roles: ["OWNER", "CASHIER"], tour: "nav-pos" },
      { to: "/app/sales", label: "Sales", icon: Receipt, roles: ["OWNER", "CASHIER"] },
    ],
  },
  {
    heading: "Stock room",
    items: [
      { to: "/app/products", label: "Products", icon: Package, roles: ["OWNER"], tour: "nav-products" },
      { to: "/app/categories", label: "Categories", icon: Tags, roles: ["OWNER"] },
      { to: "/app/stock", label: "Stock history", icon: Archive, roles: ["OWNER"] },
    ],
  },
  {
    heading: "Shop",
    items: [
      { to: "/app/staff", label: "Staff", icon: Users, roles: ["OWNER"] },
      { to: "/app/inbox", label: "Inbox", icon: Inbox, roles: ["OWNER"] },
      { to: "/app/audit", label: "Audit log", icon: ClipboardList, roles: ["OWNER"] },
      { to: "/app/settings", label: "Settings", icon: Settings, roles: ["OWNER"] },
      { to: "/app/account", label: "My account", icon: UserCircle, roles: ["OWNER", "CASHIER"] },
    ],
  },
];

export const navFor = (role: Role) =>
  NAV.map((s) => ({ ...s, items: s.items.filter((i) => i.roles.includes(role)) })).filter((s) => s.items.length > 0);
