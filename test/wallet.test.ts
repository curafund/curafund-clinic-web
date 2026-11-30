import { describe, expect, it } from "vitest";
import { TESTNET_PASSPHRASE } from "@/lib/stellar";
import { WalletSignError, connectFreighter, type FreighterLike } from "@/lib/wallet";

const CLINIC = "GCR7Q7BA53GVZ767KY4UJ6XG4SAUB6YAQZUDT3IRPIKDWOBEIBHZWGG5";

function fakeFreighter(overrides: Partial<FreighterLike> = {}): FreighterLike & { signed: unknown[] } {
  const signed: unknown[] = [];
  return {
    signed,
    isConnected: async () => ({ isConnected: true }),
    isAllowed: async () => ({ isAllowed: true }),
    requestAccess: async () => ({ address: CLINIC }),
    getAddress: async () => ({ address: CLINIC }),
    getNetworkDetails: async () => ({ networkPassphrase: TESTNET_PASSPHRASE }),
    signTransaction: async (xdr, opts) => {
      signed.push([xdr, opts]);
      return { signedTxXdr: `signed:${xdr}`, signerAddress: CLINIC };
    },
    ...overrides,
  };
}

describe("connectFreighter", () => {
  it("connects on testnet and signs for the connected address", async () => {
    const api = fakeFreighter();
    const result = await connectFreighter(api, TESTNET_PASSPHRASE, true);
    if (!result.ok) throw new Error(result.reason);
    expect(result.signer.address).toBe(CLINIC);
    await expect(result.signer.signTransaction("AAAA")).resolves.toEqual({ signedTxXdr: "signed:AAAA", signerAddress: CLINIC });
    expect(api.signed).toEqual([["AAAA", { networkPassphrase: TESTNET_PASSPHRASE, address: CLINIC }]]);
  });

  it("reports a missing extension", async () => {
    const api = fakeFreighter({ isConnected: async () => ({ isConnected: false }) });
    await expect(connectFreighter(api, TESTNET_PASSPHRASE, true)).resolves.toEqual({ ok: false, reason: "no-wallet" });
  });

  it("reports a declined access request", async () => {
    const api = fakeFreighter({ requestAccess: async () => ({ address: "", error: { code: -4, message: "User declined access" } }) });
    await expect(connectFreighter(api, TESTNET_PASSPHRASE, true)).resolves.toEqual({ ok: false, reason: "declined" });
  });

  it("reconnects silently only when the site is already allowed", async () => {
    let prompted = false;
    const requestAccess = async () => {
      prompted = true;
      return { address: CLINIC };
    };
    const allowed = fakeFreighter({ requestAccess });
    await expect(connectFreighter(allowed, TESTNET_PASSPHRASE, false)).resolves.toMatchObject({ ok: true });

    const notAllowed = fakeFreighter({ requestAccess, isAllowed: async () => ({ isAllowed: false }) });
    await expect(connectFreighter(notAllowed, TESTNET_PASSPHRASE, false)).resolves.toEqual({ ok: false, reason: "declined" });
    expect(prompted).toBe(false);
  });

  it("refuses a wallet set to another network", async () => {
    const api = fakeFreighter({
      getNetworkDetails: async () => ({ networkPassphrase: "Public Global Stellar Network ; September 2015" }),
    });
    await expect(connectFreighter(api, TESTNET_PASSPHRASE, true)).resolves.toEqual({ ok: false, reason: "wrong-network" });
  });

  it("raises a sign error when the clinic rejects the signature", async () => {
    const api = fakeFreighter({
      signTransaction: async () => ({ signedTxXdr: "", signerAddress: "", error: { code: -4, message: "User declined" } }),
    });
    const result = await connectFreighter(api, TESTNET_PASSPHRASE, true);
    if (!result.ok) throw new Error(result.reason);
    await expect(result.signer.signTransaction("AAAA")).rejects.toThrow(WalletSignError);
  });
});
