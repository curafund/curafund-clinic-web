import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/csp";

const NONCE = "ZDNmMmQ2YjMtM2I1Yy00ZjBiLWI0ZWMtNmM5YjQzMjY4YmE0";
const directives = (policy: string) => new Map(policy.split("; ").map((part) => [part.split(" ")[0], part]));

describe("contentSecurityPolicy", () => {
  it("allows scripts and styles only with the nonce, and connections only to the RPC", () => {
    const policy = directives(contentSecurityPolicy(NONCE, "https://soroban-testnet.stellar.org/rpc", false));
    expect(policy.get("script-src")).toBe(`script-src 'self' 'nonce-${NONCE}' 'strict-dynamic'`);
    expect(policy.get("style-src")).toBe(`style-src 'self' 'nonce-${NONCE}'`);
    expect(policy.get("connect-src")).toBe("connect-src 'self' https://soroban-testnet.stellar.org");
    expect(policy.get("frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(policy.get("object-src")).toBe("object-src 'none'");
    expect(policy.has("upgrade-insecure-requests")).toBe(true);
  });

  it("adds eval only in development", () => {
    expect(contentSecurityPolicy(NONCE, "https://rpc.example.org", false)).not.toContain("unsafe-eval");
    const development = contentSecurityPolicy(NONCE, "https://rpc.example.org", true);
    expect(development).toContain("'unsafe-eval'");
    expect(development).not.toContain("upgrade-insecure-requests");
  });

  it("never allows inline code without the nonce", () => {
    expect(contentSecurityPolicy(NONCE, "https://rpc.example.org", true)).not.toContain("unsafe-inline");
  });

  it("refuses a short or malformed nonce", () => {
    expect(() => contentSecurityPolicy("abc", "https://rpc.example.org", false)).toThrow(/nonce/);
    expect(() => contentSecurityPolicy(`${NONCE}'; script-src *`, "https://rpc.example.org", false)).toThrow(/nonce/);
  });
});
