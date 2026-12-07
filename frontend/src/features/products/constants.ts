import type { MovementType } from "@/types/api";

export const MOVEMENT: Record<MovementType, { label: string; tone: "success" | "danger" | "info" | "warning" | "neutral" }> = {
  PURCHASE: { label: "Delivery", tone: "success" },
  SALE: { label: "Sale", tone: "info" },
  RETURN: { label: "Return", tone: "warning" },
  ADJUSTMENT: { label: "Correction", tone: "neutral" },
  DAMAGE: { label: "Damage", tone: "danger" },
};
