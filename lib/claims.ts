/**
 * Turns the wallet's claim events into the rows of the claims list and the
 * daily settlement report (docs/SCREENS.md, `/claims` and `/settlement`).
 * No network access here: lib/stellar.ts fetches the events.
 *
 * Event layouts are fixed by curafund-contracts/SPEC.md ("Events"):
 * - `claim_requested`: topics claim_id, patient, clinic; data { service, amount }
 * - `claim_paid`: topics claim_id, clinic; data { amount }
 */
import { nativeToScVal, scValToNative, type rpc } from "@stellar/stellar-sdk";
import type { ClaimStatus } from "@/lib/stellar";

/** The most ledgers one `getEvents` request scans on the public RPC. */
export const MAX_LEDGERS_PER_REQUEST = 10_000;

/** Splits ledgers `[start, end)` into ranges one `getEvents` call accepts. */
export function ledgerWindows(start: number, end: number, size = MAX_LEDGERS_PER_REQUEST): Array<[number, number]> {
  if (!Number.isInteger(size) || size <= 0) throw new RangeError(`invalid window size ${size}`);
  const windows: Array<[number, number]> = [];
  for (let from = start; from < end; from += size) windows.push([from, Math.min(from + size, end)]);
  return windows;
}

const topic = (value: string, type: "symbol" | "address" | "u64"): string =>
  nativeToScVal(type === "u64" ? BigInt(value) : value, { type }).toXDR("base64");

/** `getEvents` filters for the claims one clinic requested and was paid. */
export function clinicClaimFilters(walletId: string, clinic: string): rpc.Api.EventFilter[] {
  const clinicTopic = topic(clinic, "address");
  return [
    { type: "contract", contractIds: [walletId], topics: [[topic("claim_requested", "symbol"), "*", "*", clinicTopic]] },
    { type: "contract", contractIds: [walletId], topics: [[topic("claim_paid", "symbol"), "*", clinicTopic]] },
  ];
}

/** The `getEvents` filter for the payment of one claim. */
export function claimPaidFilter(walletId: string, claimId: bigint): rpc.Api.EventFilter[] {
  return [
    {
      type: "contract",
      contractIds: [walletId],
      topics: [[topic("claim_paid", "symbol"), topic(claimId.toString(), "u64"), "*"]],
    },
  ];
}

interface EventBase {
  claimId: bigint;
  clinic: string;
  amount: bigint;
  ledger: number;
  /** ISO time the event's ledger closed. */
  closedAt: string;
  txHash: string;
}

export interface ClaimRequestedEvent extends EventBase {
  kind: "requested";
  patient: string;
  service: string;
}

export interface ClaimPaidEvent extends EventBase {
  kind: "paid";
}

export type ClaimEvent = ClaimRequestedEvent | ClaimPaidEvent;

/** Decodes a `claim_requested` or `claim_paid` event; `null` for any other. */
export function parseClaimEvent(event: rpc.Api.EventResponse): ClaimEvent | null {
  const topics = event.topic.map((value) => scValToNative(value) as unknown);
  const data = scValToNative(event.value) as Record<string, unknown> | undefined;
  const base = { ledger: event.ledger, closedAt: event.ledgerClosedAt, txHash: event.txHash };
  const amount = data?.amount;
  if (typeof amount !== "bigint") return null;

  if (topics[0] === "claim_requested" && topics.length === 4) {
    const [, claimId, patient, clinic] = topics;
    const service = data?.service;
    if (typeof claimId !== "bigint" || typeof patient !== "string" || typeof clinic !== "string") return null;
    if (typeof service !== "string") return null;
    return { kind: "requested", claimId, patient, clinic, service, amount, ...base };
  }
  if (topics[0] === "claim_paid" && topics.length === 3) {
    const [, claimId, clinic] = topics;
    if (typeof claimId !== "bigint" || typeof clinic !== "string") return null;
    return { kind: "paid", claimId, clinic, amount, ...base };
  }
  return null;
}

export interface ClaimRow {
  id: bigint;
  patient: string;
  service: string;
  amount: bigint;
  requestedAt: string;
  /** `null` until the claim's status is read: it may be pending or rejected. */
  status: ClaimStatus | null;
  paymentTx: string | null;
}

/**
 * One row per requested claim, newest first. Claims with a payment event
 * are Paid; the others are left for the caller to read with `wallet.claim`,
 * because a rejection event does not name the clinic.
 */
export function claimRows(events: readonly ClaimEvent[]): ClaimRow[] {
  const payments = new Map<bigint, string>();
  for (const event of events) if (event.kind === "paid") payments.set(event.claimId, event.txHash);

  return events
    .filter((event): event is ClaimRequestedEvent => event.kind === "requested")
    .sort((a, b) => (a.claimId === b.claimId ? 0 : a.claimId > b.claimId ? -1 : 1))
    .map((event) => {
      const paymentTx = payments.get(event.claimId) ?? null;
      return {
        id: event.claimId,
        patient: event.patient,
        service: event.service,
        amount: event.amount,
        requestedAt: event.closedAt,
        status: paymentTx ? "Paid" : null,
        paymentTx,
      };
    });
}

export interface Settlement {
  /** The UTC day, `YYYY-MM-DD`. */
  day: string;
  count: number;
  total: bigint;
  payments: ClaimPaidEvent[];
}

/** The claims paid to the clinic during one UTC day, oldest first. */
export function settlementForDay(events: readonly ClaimEvent[], day: string): Settlement {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new RangeError(`invalid day "${day}"`);
  const payments = events
    .filter((event): event is ClaimPaidEvent => event.kind === "paid" && event.closedAt.slice(0, 10) === day)
    .sort((a, b) => a.ledger - b.ledger);
  return {
    day,
    count: payments.length,
    total: payments.reduce((sum, payment) => sum + payment.amount, 0n),
    payments,
  };
}

/** The UTC days that have at least one payment, newest first. */
export function settlementDays(events: readonly ClaimEvent[]): string[] {
  const days = new Set(events.filter((event) => event.kind === "paid").map((event) => event.closedAt.slice(0, 10)));
  return [...days].sort().reverse();
}
