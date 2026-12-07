import { Apple, Croissant, CupSoda, Milk, Package, PenLine, Popcorn, SprayCan } from "lucide-react";
import { useState } from "react";
import { assetUrl } from "@/config/env";
import { cn } from "@/utils/cn";

/** Products without a photo get a tile in a colour picked from their name, with a category icon. */
const ICONS: [RegExp, typeof Package][] = [
  [/juice|cola|water|tea|coffee|drink|nectar/i, CupSoda],
  [/milk|yogurt|cheese|butter|cream|egg/i, Milk],
  [/bread|croissant|muffin|bagel|rusk|cake/i, Croissant],
  [/chips|chocolate|nuts|cookie|popcorn|nimko|biscuit/i, Popcorn],
  [/soap|tissue|dish|laundry|garbage|clean/i, SprayCan],
  [/pen|pencil|notebook|stapler|highlighter/i, PenLine],
  [/apple|fruit|banana|vegetable/i, Apple],
];
const HUES = [162, 75, 250, 15, 300, 200, 40, 120];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function ProductThumb({ name, imageUrl, className }: { name: string; imageUrl?: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  const src = assetUrl(imageUrl);
  if (src && !broken) {
    return <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className={cn("size-10 shrink-0 rounded-lg bg-muted object-cover", className)} />;
  }
  const Icon = ICONS.find(([re]) => re.test(name))?.[1] ?? Package;
  const hue = HUES[hash(name) % HUES.length];
  return (
    <span
      aria-hidden
      className={cn("grid size-10 shrink-0 place-items-center rounded-lg", className)}
      style={{ background: `oklch(0.93 0.05 ${hue} / 0.9)`, color: `oklch(0.45 0.12 ${hue})` }}
    >
      <Icon className="size-[45%]" />
    </span>
  );
}
