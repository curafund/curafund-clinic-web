import { describe, expect, it } from "vitest";
import { Buffer } from "buffer";
import { ClaimFailure, TESTNET_PASSPHRASE, readNetworkConfig, toClaimFailure, toClaimView } from "@/lib/stellar";
import { WalletSignError } from "@/lib/wallet";
import messages from "@/messages/en.json";

const REGISTRY = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const WALLET = "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA";

describe("readNetworkConfig", () => {
  it("defaults to the public testnet with no contracts configured", () => {
    expect(readNetworkConfig({})).toEqual({
      network: "testnet",
      rpcUrl: "https://soroban-testnet.stellar.org",
      passphrase: TESTNET_PASSPHRASE,
      contracts: null,
    });
  });

  it("accepts a custom https RPC URL", () => {
    const config = readNetworkConfig({ NEXT_PUBLIC_STELLAR_RPC_URL: "https://rpc.example.org" });
    expect(config.rpcUrl).toBe("https://rpc.example.org");
  });

  it("refuses mainnet and unknown networks", () => {
    expect(() => readNetworkConfig({ NEXT_PUBLIC_STELLAR_NETWORK: "mainnet" })).toThrow(/testnet/);
    expect(() => readNetworkConfig({ NEXT_PUBLIC_STELLAR_NETWORK: "futurenet" })).toThrow(/testnet/);
  });

  it("refuses an RPC URL that is not https", () => {
    expect(() => readNetworkConfig({ NEXT_PUBLIC_STELLAR_RPC_URL: "http://rpc.example.org" })).toThrow(/https/);
    expect(() => readNetworkConfig({ NEXT_PUBLIC_STELLAR_RPC_URL: "not a url" })).toThrow(/not a URL/);
  });

  it("refuses a passphrase from another network", () => {
    expect(() =>
      readNetworkConfig({ NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE: "Public Global Stellar Network ; September 2015" }),
    ).toThrow(/passphrase/);
  });

  it("reads both contract ids", () => {
    const config = readNetworkConfig({
      NEXT_PUBLIC_REGISTRY_CONTRACT_ID: REGISTRY,
      NEXT_PUBLIC_WALLET_CONTRACT_ID: ` ${WALLET} `,
    });
    expect(config.contracts).toEqual({ registry: REGISTRY, wallet: WALLET });
  });

  it("treats empty contract ids as not configured", () => {
    const config = readNetworkConfig({ NEXT_PUBLIC_REGISTRY_CONTRACT_ID: "", NEXT_PUBLIC_WALLET_CONTRACT_ID: "" });
    expect(config.contracts).toBeNull();
  });

  it("refuses one contract id without the other", () => {
    expect(() => readNetworkConfig({ NEXT_PUBLIC_WALLET_CONTRACT_ID: WALLET })).toThrow(/both/);
  });

  it("refuses an account address or malformed id as a contract id", () => {
    expect(() =>
      readNetworkConfig({
        NEXT_PUBLIC_REGISTRY_CONTRACT_ID: "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H",
        NEXT_PUBLIC_WALLET_CONTRACT_ID: WALLET,
      }),
    ).toThrow(/REGISTRY_CONTRACT_ID is not a contract id/);
    expect(() =>
      readNetworkConfig({ NEXT_PUBLIC_REGISTRY_CONTRACT_ID: REGISTRY, NEXT_PUBLIC_WALLET_CONTRACT_ID: "C123" }),
    ).toThrow(/WALLET_CONTRACT_ID is not a contract id/);
  });
});

describe("toClaimView", () => {
  it("turns a contract claim into plain values with a hex receipt hash", () => {
    const hash = Buffer.alloc(32, 0xab);
    expect(
      toClaimView({
        id: 7n,
        patient: "GPATIENT",
        clinic: "GCLINIC",
        plan_id: "basic",
        service: "consult",
        amount: 50_000_000n,
        receipt_hash: hash,
        year: 2026,
        requested_at: 1_772_442_000n,
        status: { tag: "Paid", values: undefined },
      }),
    ).toEqual({
      id: 7n,
      patient: "GPATIENT",
      clinic: "GCLINIC",
      planId: "basic",
      service: "consult",
      amount: 50_000_000n,
      receiptHash: "ab".repeat(32),
      year: 2026,
      requestedAt: 1_772_442_000n,
      status: "Paid",
    });
  });
});

describe("toClaimFailure", () => {
  it("translates a contract error from a failed simulation", () => {
    const failure = toClaimFailure(new Error("HostError: Error(Contract, #7)\n\nEvent log (newest first): ..."));
    expect(failure.code).toBe(7);
    expect(failure.message).toBe(messages.errors.wallet["7"]);
  });

  it("explains a declined signature and a network failure without a code", () => {
    expect(toClaimFailure(new WalletSignError("User declined"))).toMatchObject({ code: null, message: messages.tx.declined });
    expect(toClaimFailure(new TypeError("fetch failed"))).toMatchObject({ code: null, message: messages.tx.failed });
  });

  it("keeps an existing failure as it is", () => {
    const failure = new ClaimFailure("already translated", 5);
    expect(toClaimFailure(failure)).toBe(failure);
  });
});
