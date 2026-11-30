import { describe, expect, it } from "vitest";
import { formatAmount, formatEventTime, formatUtcTime, shortAddress } from "@/lib/format";

describe("formatAmount", () => {
  it("shows plan prices with two decimals and the asset code", () => {
    expect(formatAmount(125_000_000n, "USDC")).toBe("12.50 USDC");
    expect(formatAmount(50_000_000n, "USDC")).toBe("5.00 USDC");
    expect(formatAmount(0n, "USDC")).toBe("0.00 USDC");
  });

  it("keeps every significant digit down to the smallest unit", () => {
    expect(formatAmount(1n, "USDC")).toBe("0.0000001 USDC");
    expect(formatAmount(12_345_678n)).toBe("1.2345678");
  });

  it("groups thousands and handles negative amounts", () => {
    expect(formatAmount(12_345_670_000_000n, "USDC")).toBe("1,234,567.00 USDC");
    expect(formatAmount(-25_000_000n)).toBe("-2.50");
  });

  it("is exact beyond the range of floating point numbers", () => {
    // i128::MAX, the largest amount the contracts can hold.
    expect(formatAmount(170_141_183_460_469_231_731_687_303_715_884_105_727n)).toBe(
      "17,014,118,346,046,923,173,168,730,371,588.4105727",
    );
  });
});

describe("shortAddress", () => {
  const address = "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H";

  it("keeps the first and last four characters", () => {
    expect(shortAddress(address)).toBe("GBRP…OX2H");
  });

  it("leaves anything that is not a Stellar address unchanged", () => {
    expect(shortAddress("not an address")).toBe("not an address");
    expect(shortAddress(address.slice(1))).toBe(address.slice(1));
  });
});

describe("formatUtcTime", () => {
  it("shows ledger time in UTC to the minute", () => {
    expect(formatUtcTime(1_767_225_600n)).toBe("2026-01-01 00:00 UTC");
    expect(formatUtcTime(1_767_225_599n)).toBe("2025-12-31 23:59 UTC");
  });

  it("refuses negative timestamps", () => {
    expect(() => formatUtcTime(-1n)).toThrow(RangeError);
  });
});

describe("formatEventTime", () => {
  it("shows an RPC event time in UTC to the minute", () => {
    expect(formatEventTime("2026-11-30T13:24:15Z")).toBe("2026-11-30 13:24 UTC");
    expect(formatEventTime("2026-11-30T23:59:59+00:00")).toBe("2026-11-30 23:59 UTC");
  });

  it("refuses text that is not a time", () => {
    expect(() => formatEventTime("yesterday")).toThrow(RangeError);
  });
});
