import { describe, expect, it } from "vitest";
import { explorerTxUrl, parseClaimId } from "@/components/claims/ClaimDetail";

describe("parseClaimId", () => {
  it("reads a claim number from the URL", () => {
    expect(parseClaimId("1")).toBe(1n);
    expect(parseClaimId("18446744073709551615")).toBe(18_446_744_073_709_551_615n);
  });

  it("refuses zero, signs, decimals, padding and numbers beyond u64", () => {
    for (const text of ["0", "-1", "+1", "1.5", "01", " 1", "abc", "", "18446744073709551616"]) {
      expect(parseClaimId(text)).toBeNull();
    }
  });
});

describe("explorerTxUrl", () => {
  it("links to the testnet explorer", () => {
    expect(explorerTxUrl("54e3b1b7")).toBe("https://stellar.expert/explorer/testnet/tx/54e3b1b7");
  });
});
