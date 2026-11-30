import { describe, expect, it } from "vitest";
import { contractErrorCode, walletErrorMessage } from "@/lib/errors";

describe("walletErrorMessage", () => {
  it("explains each error a clinic action can cause", () => {
    expect(walletErrorMessage(5)).toMatch(/not a registered CuraFund clinic/);
    expect(walletErrorMessage(6)).toMatch(/does not cover this service/);
    expect(walletErrorMessage(7)).toMatch(/as many times as their plan allows this year/);
    expect(walletErrorMessage(10)).toMatch(/balance is too low/);
    expect(walletErrorMessage(12)).toMatch(/paused/);
  });

  it("covers every code in the SCREENS.md table", () => {
    for (const code of [1, 3, 5, 6, 7, 10, 12, 13]) {
      expect(walletErrorMessage(code)).not.toMatch(/Something went wrong/);
    }
  });

  it("falls back with the code for errors a clinic cannot cause", () => {
    expect(walletErrorMessage(9)).toBe(
      "Something went wrong with the claim (error 9). Try again; if it keeps happening, contact CuraFund.",
    );
    expect(walletErrorMessage(99)).toMatch(/error 99/);
    expect(walletErrorMessage(0)).toMatch(/error 0/);
  });
});

describe("contractErrorCode", () => {
  it("reads the code from a Soroban contract error", () => {
    expect(contractErrorCode("HostError: Error(Contract, #7)\nEvent log: ...")).toBe(7);
  });

  it("returns null for other failures", () => {
    expect(contractErrorCode("HostError: Error(Auth, InvalidAction)")).toBeNull();
    expect(contractErrorCode("network timeout")).toBeNull();
  });
});
