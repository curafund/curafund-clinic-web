/**
 * Signing in with the clinic's wallet. M2 supports the Freighter browser
 * extension; screens only see `ClinicSigner`, so another wallet can be added
 * here without touching them (docs/SCREENS.md, "How M2 fills in the routes").
 */

/** What a screen needs to sign the clinic's transactions. */
export interface ClinicSigner {
  address: string;
  /** Signs a transaction envelope (base64 XDR) and returns the signed one. */
  signTransaction: (xdr: string, opts?: { networkPassphrase?: string; address?: string }) => Promise<{ signedTxXdr: string; signerAddress?: string }>;
}

export type ConnectFailure = "no-wallet" | "declined" | "wrong-network";

export type ConnectResult = { ok: true; signer: ClinicSigner } | { ok: false; reason: ConnectFailure };

interface FreighterError {
  code?: number;
  message?: string;
}

/** The part of `@stellar/freighter-api` used here; tests pass a fake. */
export interface FreighterLike {
  isConnected: () => Promise<{ isConnected: boolean; error?: FreighterError }>;
  isAllowed: () => Promise<{ isAllowed: boolean; error?: FreighterError }>;
  requestAccess: () => Promise<{ address: string; error?: FreighterError }>;
  getAddress: () => Promise<{ address: string; error?: FreighterError }>;
  getNetworkDetails: () => Promise<{ networkPassphrase: string; error?: FreighterError }>;
  signTransaction: (
    xdr: string,
    opts?: { networkPassphrase?: string; address?: string },
  ) => Promise<{ signedTxXdr: string; signerAddress: string; error?: FreighterError }>;
}

/** Raised when the wallet refuses or fails to sign. */
export class WalletSignError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WalletSignError";
  }
}

/**
 * Connects to Freighter on `passphrase`'s network. With `prompt` false it
 * only reconnects a site the clinic already allowed, without a popup.
 */
export async function connectFreighter(api: FreighterLike, passphrase: string, prompt: boolean): Promise<ConnectResult> {
  const connected = await api.isConnected();
  if (connected.error || !connected.isConnected) return { ok: false, reason: "no-wallet" };

  let address: string;
  if (prompt) {
    const access = await api.requestAccess();
    if (access.error || !access.address) return { ok: false, reason: "declined" };
    address = access.address;
  } else {
    const allowed = await api.isAllowed();
    if (allowed.error || !allowed.isAllowed) return { ok: false, reason: "declined" };
    const current = await api.getAddress();
    if (current.error || !current.address) return { ok: false, reason: "declined" };
    address = current.address;
  }

  const network = await api.getNetworkDetails();
  if (network.error || network.networkPassphrase !== passphrase) return { ok: false, reason: "wrong-network" };

  return {
    ok: true,
    signer: {
      address,
      async signTransaction(xdr) {
        const signed = await api.signTransaction(xdr, { networkPassphrase: passphrase, address });
        if (signed.error || !signed.signedTxXdr) {
          throw new WalletSignError(signed.error?.message ?? "The wallet did not sign the transaction");
        }
        return { signedTxXdr: signed.signedTxXdr, signerAddress: signed.signerAddress };
      },
    },
  };
}

/** Loads Freighter's API only when a clinic connects, keeping it out of the first page load. */
export async function loadFreighter(): Promise<FreighterLike> {
  const freighter = await import("@stellar/freighter-api");
  return freighter.default;
}
