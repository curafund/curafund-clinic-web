import { describe, expect, it } from "vitest";
import { utcToday } from "@/components/settlement/SettlementReport";

describe("utcToday", () => {
  it("is the UTC date, not the local one", () => {
    expect(utcToday(new Date("2026-11-30T23:30:00-05:00"))).toBe("2026-12-01");
    expect(utcToday(new Date("2026-12-01T00:30:00+01:00"))).toBe("2026-11-30");
  });
});
