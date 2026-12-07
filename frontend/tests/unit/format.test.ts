import { describe, expect, it } from "vitest";
import { delta, formatMoney, isoDay, timeAgo } from "@/utils/format";
import { initials } from "@/utils/initials";

describe("format", () => {
  it("formats money with the currency code", () => {
    expect(formatMoney("1234.5", "PKR")).toBe("PKR 1,234.50");
    expect(formatMoney(null, "USD")).toBe("USD 0.00");
    expect(formatMoney("not a number", "PKR")).toBe("PKR 0.00");
  });
  it("compares with a previous value", () => {
    expect(delta(150, 100)).toBe(50);
    expect(delta(50, 100)).toBe(-50);
    expect(delta(10, 0)).toBeNull();
  });
  it("gives local calendar days", () => {
    expect(isoDay(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
  it("says how long ago", () => {
    expect(timeAgo(new Date())).toBe("just now");
    expect(timeAgo(new Date(Date.now() - 5 * 60_000))).toBe("5 min ago");
  });
  it("makes initials", () => {
    expect(initials("Ayesha Khan")).toBe("AK");
  });
});
