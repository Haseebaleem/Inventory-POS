/** Shapes returned by the Inventory-POS API. Money fields are decimal strings. */
import type { Role } from "@/store/auth.store";

export type Money = string;

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface Business {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  currency: string;
  taxRate: Money;
  logoUrl: string | null;
  receiptFooter: string | null;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  _count: { products: number };
}

export interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  price: Money;
  costPrice: Money;
  stock: number;
  lowStockThreshold: number;
  categoryId: string;
  category?: { id: string; name: string };
  imageUrl: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MovementType = "PURCHASE" | "SALE" | "RETURN" | "ADJUSTMENT" | "DAMAGE";

export interface StockMovement {
  id: string;
  productId: string;
  type: MovementType;
  quantity: number;
  reason: string;
  notes: string | null;
  createdAt: string;
  actor: { id: string; name: string };
  product?: { id: string; name: string; sku: string };
}

export interface ProductDetail extends Product {
  stockMovements: StockMovement[];
  sold30d: number;
  revenue30d: Money;
}

export interface ProductCounts {
  all: number;
  active: number;
  inactive: number;
  low: number;
  out: number;
}

export interface PosProduct {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  price: Money;
  stock: number;
  imageUrl: string | null;
  lowStockThreshold: number;
  categoryId: string;
}

export type PaymentMethod = "CASH" | "CARD";
export type SaleStatus = "COMPLETED" | "REFUNDED";

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  productPrice: Money;
  productCost: Money;
  quantity: number;
  lineTotal: Money;
  product?: { id: string; imageUrl: string | null; sku: string };
}

export interface Sale {
  id: string;
  saleNumber: string;
  subtotal: Money;
  discountAmount: Money;
  taxAmount: Money;
  total: Money;
  paymentMethod: PaymentMethod;
  amountTendered: Money | null;
  changeDue: Money | null;
  status: SaleStatus;
  refundedAt: string | null;
  refundReason: string | null;
  createdAt: string;
  cashier: { id: string; name: string; email?: string };
  items?: SaleItem[];
  _count?: { items: number };
}

export interface SalesPage extends Paged<Sale> {
  completedTotal: Money;
}

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: Role;
  suspended: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  demo: boolean;
  sales30d: number;
  revenue30d: Money;
}

export interface Summary {
  sales: number;
  unitsSold: number;
  grossSales: number;
  discounts: number;
  revenue: number;
  tax: number;
  collected: number;
  costOfGoods: number;
  profit: number;
  margin: number;
  averageSale: number;
  refunds: number;
  refunded: number;
}

export interface DayPoint {
  date: string;
  sales: number;
  revenue: number;
  profit: number;
}

export interface TopProduct {
  id: string;
  name: string;
  sku: string;
  units: number;
  revenue: number;
  profit: number;
}

export interface Breakdowns {
  byPayment: { method: PaymentMethod; sales: number; total: number }[];
  byCashier: { id: string; name: string; sales: number; total: number }[];
  byCategory: { name: string; units: number; revenue: number; profit: number }[];
  topProducts: TopProduct[];
  byHour: { hour: number; sales: number }[];
}

export interface SalesReport extends Breakdowns {
  from: string;
  to: string;
  summary: Summary;
  previous: Summary;
  daily: DayPoint[];
}

export interface Dashboard {
  today: Summary;
  yesterday: Summary;
  last14Days: DayPoint[];
  topProducts: TopProduct[];
  byPayment: Breakdowns["byPayment"];
  byHour: Breakdowns["byHour"];
  stock: { costValue: number; retailValue: number; outOfStock: number; lowStock: number; products: number };
  lowStock: Pick<Product, "id" | "name" | "sku" | "stock" | "lowStockThreshold" | "imageUrl">[];
  recentSales: Sale[];
}

export interface MyDay {
  sales: number;
  total: number;
  cash: number;
  card: number;
  refunds: number;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string } | null;
}

export type InquiryStatus = "NEW" | "READ" | "ARCHIVED";
export interface Inquiry {
  id: string;
  name: string;
  email: string;
  company: string | null;
  topic: string;
  message: string;
  status: InquiryStatus;
  createdAt: string;
}

export interface DemoAccount {
  email: string;
  password: string;
  name: string;
  role: Role;
}
