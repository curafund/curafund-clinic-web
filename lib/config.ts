/**
 * Network and contract configuration from the public NEXT_PUBLIC_ variables.
 * Kept apart from lib/stellar.ts so pages can read it without loading the
 * Stellar SDK, which only loads once a clinic signs in.
 */
export interface NetworkConfig {
  network: "testnet";
  rpcUrl: string;
  passphrase: string;
  /** `null` until the contracts are deployed and their ids configured. */
  contracts: { registry: string; wallet: string } | null;
}

export const TESTNET_PASSPHRASE = "Test SDF Network ; September 2015";

type PublicEnv = Record<string, string | undefined>;

const CONTRACT_ID = /^C[A-Z2-7]{55}$/;

function readContractIds(env: PublicEnv): NetworkConfig["contracts"] {
  const registry = env.NEXT_PUBLIC_REGISTRY_CONTRACT_ID?.trim() ?? "";
  const wallet = env.NEXT_PUBLIC_WALLET_CONTRACT_ID?.trim() ?? "";
  if (!registry && !wallet) return null;
  if (!registry || !wallet) {
    throw new Error("Set both NEXT_PUBLIC_REGISTRY_CONTRACT_ID and NEXT_PUBLIC_WALLET_CONTRACT_ID, or neither");
  }
  for (const [name, id] of [
    ["NEXT_PUBLIC_REGISTRY_CONTRACT_ID", registry],
    ["NEXT_PUBLIC_WALLET_CONTRACT_ID", wallet],
  ] as const) {
    if (!CONTRACT_ID.test(id)) throw new Error(`${name} is not a contract id (C followed by 55 characters)`);
  }
  return { registry, wallet };
}

/**
 * Reads the public network settings. The app is testnet-only until the
 * mainnet milestone, so any other network is refused rather than ignored.
 */
export function readNetworkConfig(env: PublicEnv): NetworkConfig {
  const network = env.NEXT_PUBLIC_STELLAR_NETWORK ?? "testnet";
  if (network !== "testnet") {
    throw new Error(`NEXT_PUBLIC_STELLAR_NETWORK must be "testnet" until the mainnet milestone, got "${network}"`);
  }

  const rpcUrl = env.NEXT_PUBLIC_STELLAR_RPC_URL ?? "https://soroban-testnet.stellar.org";
  let parsed: URL;
  try {
    parsed = new URL(rpcUrl);
  } catch {
    throw new Error(`NEXT_PUBLIC_STELLAR_RPC_URL is not a URL: "${rpcUrl}"`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_STELLAR_RPC_URL must use https");
  }

  const passphrase = env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE ?? TESTNET_PASSPHRASE;
  if (passphrase !== TESTNET_PASSPHRASE) {
    throw new Error("NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE does not match the testnet passphrase");
  }

  return { network, rpcUrl, passphrase, contracts: readContractIds(env) };
}

/**
 * The public settings built into this bundle. Each variable is read by its
 * full name so that Next.js can inline it at build time.
 */
export function appConfig(): NetworkConfig {
  return readNetworkConfig({
    NEXT_PUBLIC_STELLAR_NETWORK: process.env.NEXT_PUBLIC_STELLAR_NETWORK,
    NEXT_PUBLIC_STELLAR_RPC_URL: process.env.NEXT_PUBLIC_STELLAR_RPC_URL,
    NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE: process.env.NEXT_PUBLIC_STELLAR_NETWORK_PASSPHRASE,
    NEXT_PUBLIC_REGISTRY_CONTRACT_ID: process.env.NEXT_PUBLIC_REGISTRY_CONTRACT_ID,
    NEXT_PUBLIC_WALLET_CONTRACT_ID: process.env.NEXT_PUBLIC_WALLET_CONTRACT_ID,
  });
}
