/**
 * The only module that knows about the Stellar network. Components never
 * build transactions or read network settings themselves.
 *
 * Network configuration, the generated contract clients in lib/contracts/,
 * contract reads, events and the claim transaction (docs/SCREENS.md).
 */
import { rpc } from "@stellar/stellar-sdk";
import { Buffer } from "buffer";
import {
  claimPaidFilter,
  clinicClaimFilters,
  ledgerWindows,
  parseClaimEvent,
  type ClaimEvent,
  type ClaimPaidEvent,
} from "@/lib/claims";
import { Client as RegistryClient } from "@/lib/contracts/registry";
import { contractErrorCode, walletErrorMessage } from "@/lib/errors";
import { WalletSignError, type ClinicSigner } from "@/lib/wallet";
import messages from "@/messages/en.json";
import { Client as WalletClient, type Claim as ContractClaim } from "@/lib/contracts/wallet";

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

export interface Contracts {
  config: NetworkConfig;
  registry: RegistryClient;
  wallet: WalletClient;
}

/** Contract clients for reads. Throws when no contract ids are configured. */
export function connectContracts(config: NetworkConfig): Contracts {
  if (!config.contracts) throw new Error("The CuraFund contract ids are not configured");
  const base = { rpcUrl: config.rpcUrl, networkPassphrase: config.passphrase };
  return {
    config,
    registry: new RegistryClient({ ...base, contractId: config.contracts.registry }),
    wallet: new WalletClient({ ...base, contractId: config.contracts.wallet }),
  };
}

export interface PlanService {
  code: string;
  /** Price in the asset's smallest unit. */
  price: bigint;
  maxPerYear: number;
}

export type ClaimStatus = "Pending" | "Paid" | "Rejected";

/** A claim as the screens use it: plain values, the receipt hash in hex. */
export interface ClaimView {
  id: bigint;
  patient: string;
  clinic: string;
  planId: string;
  service: string;
  amount: bigint;
  receiptHash: string;
  year: number;
  /** Ledger time the claim was requested, in seconds since the epoch. */
  requestedAt: bigint;
  status: ClaimStatus;
}

const toHex = (bytes: Uint8Array): string => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export function toClaimView(claim: ContractClaim): ClaimView {
  return {
    id: BigInt(claim.id),
    patient: claim.patient,
    clinic: claim.clinic,
    planId: claim.plan_id,
    service: claim.service,
    amount: BigInt(claim.amount),
    receiptHash: toHex(claim.receipt_hash),
    year: claim.year,
    requestedAt: BigInt(claim.requested_at),
    status: claim.status.tag,
  };
}

export async function isClinic(contracts: Contracts, address: string): Promise<boolean> {
  return (await contracts.registry.is_clinic({ clinic: address })).result;
}

/** The plan's price list, or `null` when the registry has no such plan. */
export async function getPlanServices(contracts: Contracts, planId: string): Promise<PlanService[] | null> {
  const plan = (await contracts.registry.get_plan({ plan_id: planId })).result;
  if (!plan) return null;
  return plan.services.map((service) => ({
    code: service.code,
    price: BigInt(service.price),
    maxPerYear: service.max_per_year,
  }));
}

/** The patient's plan id and balance, or `null` when they are not enrolled. */
export async function getAccount(contracts: Contracts, patient: string): Promise<{ planId: string; balance: bigint } | null> {
  const account = (await contracts.wallet.account({ patient })).result;
  return account ? { planId: account.plan_id, balance: BigInt(account.balance) } : null;
}

export async function getUsage(contracts: Contracts, patient: string, service: string, year: number): Promise<number> {
  return (await contracts.wallet.usage({ patient, service, year })).result;
}

export async function getClaim(contracts: Contracts, id: bigint): Promise<ClaimView | null> {
  const claim = (await contracts.wallet.claim({ claim_id: id })).result;
  return claim ? toClaimView(claim) : null;
}

export async function isWalletPaused(contracts: Contracts): Promise<boolean> {
  return (await contracts.wallet.is_paused()).result;
}

const EVENTS_PER_PAGE = 100;
const PARALLEL_REQUESTS = 4;
/**
 * The oldest retained ledger moves forward while we read, and RPC nodes
 * behind a load balancer disagree on it, so the scan starts this many
 * ledgers (about 1.5 hours) after the oldest one reported.
 */
const RETENTION_MARGIN_LEDGERS = 1_000;

/**
 * Every claim event matching `filters` that the RPC still holds (about 7
 * days on the public testnet RPC), in ledger order. The RPC scans at most
 * 10,000 ledgers per request, so the history is read in windows.
 */
async function scanClaimEvents(config: NetworkConfig, filters: rpc.Api.EventFilter[]): Promise<ClaimEvent[]> {
  const server = new rpc.Server(config.rpcUrl);
  const health = await server.getHealth();
  const windows = ledgerWindows(health.oldestLedger + RETENTION_MARGIN_LEDGERS, health.latestLedger + 1);

  const readWindow = async ([startLedger, endLedger]: [number, number]): Promise<ClaimEvent[]> => {
    const found: ClaimEvent[] = [];
    let page = await server.getEvents({ startLedger, endLedger, filters, limit: EVENTS_PER_PAGE });
    for (;;) {
      for (const event of page.events) {
        // A cursor page is not bounded by endLedger; the next window has the rest.
        if (event.ledger >= endLedger) return found;
        const parsed = parseClaimEvent(event);
        if (parsed) found.push(parsed);
      }
      if (page.events.length < EVENTS_PER_PAGE) return found;
      page = await server.getEvents({ cursor: page.cursor, filters, limit: EVENTS_PER_PAGE });
    }
  };

  const events: ClaimEvent[] = [];
  for (let index = 0; index < windows.length; index += PARALLEL_REQUESTS) {
    const batch = await Promise.all(windows.slice(index, index + PARALLEL_REQUESTS).map(readWindow));
    events.push(...batch.flat());
  }
  return events;
}

/** The claims `clinic` requested and was paid for, from recent events. */
export function clinicClaimEvents(contracts: Contracts, clinic: string): Promise<ClaimEvent[]> {
  return scanClaimEvents(contracts.config, clinicClaimFilters(contracts.wallet.options.contractId, clinic));
}

/** The payment of claim `id`, or `null` if it is not in recent events. */
export async function claimPayment(contracts: Contracts, id: bigint): Promise<ClaimPaidEvent | null> {
  const events = await scanClaimEvents(contracts.config, claimPaidFilter(contracts.wallet.options.contractId, id));
  return events.find((event): event is ClaimPaidEvent => event.kind === "paid") ?? null;
}

/** The states a claim transaction moves through, in order. */
export type TxState = "preparing" | "signing" | "submitted" | "confirmed";

/** A failed claim, with the sentence clinic staff see. */
export class ClaimFailure extends Error {
  constructor(
    message: string,
    /** The wallet contract error code, when the contract refused the claim. */
    readonly code: number | null,
  ) {
    super(message);
    this.name = "ClaimFailure";
  }
}

/** Translates anything a claim transaction throws into a `ClaimFailure`. */
export function toClaimFailure(error: unknown): ClaimFailure {
  if (error instanceof ClaimFailure) return error;
  if (error instanceof WalletSignError) return new ClaimFailure(messages.tx.declined, null);
  const text = error instanceof Error ? error.message : String(error);
  const code = contractErrorCode(text);
  return code === null ? new ClaimFailure(messages.tx.failed, null) : new ClaimFailure(walletErrorMessage(code), code);
}

export interface ClaimRequest {
  patient: string;
  service: string;
  /** SHA-256 of the receipt, 32 bytes. */
  receiptHash: Uint8Array;
}

/**
 * Requests a claim as the connected clinic and returns its id once the
 * transaction is confirmed. The simulation runs first, so a refused claim
 * fails with the contract's error before the clinic is asked to sign.
 */
export async function requestClaim(
  config: NetworkConfig,
  signer: ClinicSigner,
  request: ClaimRequest,
  onState: (state: TxState) => void,
): Promise<bigint> {
  if (!config.contracts) throw new Error("The CuraFund contract ids are not configured");
  if (request.receiptHash.length !== 32) throw new RangeError("The receipt hash must be 32 bytes");
  try {
    onState("preparing");
    const wallet = new WalletClient({
      rpcUrl: config.rpcUrl,
      networkPassphrase: config.passphrase,
      contractId: config.contracts.wallet,
      publicKey: signer.address,
      signTransaction: signer.signTransaction,
    });
    const tx = await wallet.request_claim({
      clinic: signer.address,
      patient: request.patient,
      service: request.service,
      receipt_hash: Buffer.from(request.receiptHash),
    });
    if (tx.simulation && rpc.Api.isSimulationError(tx.simulation)) throw new Error(tx.simulation.error);

    onState("signing");
    await tx.sign();
    onState("submitted");
    const sent = await tx.send();
    onState("confirmed");
    return BigInt(sent.result);
  } catch (error) {
    throw toClaimFailure(error);
  }
}
