import { nativeToScVal, scValToNative, xdr, type rpc } from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import {
  claimPaidFilter,
  claimRows,
  clinicClaimFilters,
  ledgerWindows,
  parseClaimEvent,
  settlementDays,
  settlementForDay,
  type ClaimEvent,
} from "@/lib/claims";

const WALLET = "CB24MO77HLJ7CSOJ22BCDFU2HTKCEEUO7JPEIP6TZGEEIYIZGXC74IZ6";
const CLINIC = "GCR7Q7BA53GVZ767KY4UJ6XG4SAUB6YAQZUDT3IRPIKDWOBEIBHZWGG5";
const PATIENT = "GBKVRASEBCR4XREI2TMXF5V6SEYD6HKDOU2DN6VRNX2KL4UVBSTTGO4L";

const sym = (value: string) => nativeToScVal(value, { type: "symbol" });
const u64 = (value: bigint) => nativeToScVal(value, { type: "u64" });
const address = (value: string) => nativeToScVal(value, { type: "address" });
const i128 = (value: bigint) => nativeToScVal(value, { type: "i128" });
const map = (entries: Record<string, xdr.ScVal>) =>
  xdr.ScVal.scvMap(Object.entries(entries).map(([key, val]) => new xdr.ScMapEntry({ key: sym(key), val })));

function event(topic: xdr.ScVal[], value: xdr.ScVal, ledger = 100, closedAt = "2026-11-30T13:24:15Z"): rpc.Api.EventResponse {
  return {
    id: `${ledger}-1`,
    type: "contract",
    ledger,
    ledgerClosedAt: closedAt,
    transactionIndex: 1,
    operationIndex: 0,
    txHash: `tx${ledger}`,
    topic,
    value,
  };
}

const requested = (id: bigint, ledger: number, closedAt?: string) =>
  event([sym("claim_requested"), u64(id), address(PATIENT), address(CLINIC)], map({ amount: i128(50_000_000n), service: sym("consult") }), ledger, closedAt);
const paid = (id: bigint, ledger: number, closedAt?: string, amount = 50_000_000n) =>
  event([sym("claim_paid"), u64(id), address(CLINIC)], map({ amount: i128(amount) }), ledger, closedAt);

const parseAll = (events: rpc.Api.EventResponse[]): ClaimEvent[] =>
  events.map(parseClaimEvent).filter((parsed): parsed is ClaimEvent => parsed !== null);

describe("ledgerWindows", () => {
  it("splits a range into windows the RPC accepts", () => {
    expect(ledgerWindows(100, 25_100)).toEqual([
      [100, 10_100],
      [10_100, 20_100],
      [20_100, 25_100],
    ]);
  });

  it("returns nothing for an empty range and refuses a bad size", () => {
    expect(ledgerWindows(50, 50)).toEqual([]);
    expect(() => ledgerWindows(0, 10, 0)).toThrow(RangeError);
  });
});

describe("event filters", () => {
  const decode = (topic: string) => (topic === "*" ? "*" : scValToNative(xdr.ScVal.fromXDR(topic, "base64")));

  it("asks for this clinic's requested and paid claims only", () => {
    const filters = clinicClaimFilters(WALLET, CLINIC);
    expect(filters.map((filter) => filter.contractIds)).toEqual([[WALLET], [WALLET]]);
    expect(filters.map((filter) => filter.topics?.[0]?.map(decode))).toEqual([
      ["claim_requested", "*", "*", CLINIC],
      ["claim_paid", "*", CLINIC],
    ]);
  });

  it("asks for one claim's payment by id", () => {
    expect(claimPaidFilter(WALLET, 42n)[0]?.topics?.[0]?.map(decode)).toEqual(["claim_paid", 42n, "*"]);
  });
});

describe("parseClaimEvent", () => {
  it("decodes a claim request", () => {
    expect(parseClaimEvent(requested(1n, 100))).toEqual({
      kind: "requested",
      claimId: 1n,
      patient: PATIENT,
      clinic: CLINIC,
      service: "consult",
      amount: 50_000_000n,
      ledger: 100,
      closedAt: "2026-11-30T13:24:15Z",
      txHash: "tx100",
    });
  });

  it("decodes a payment", () => {
    expect(parseClaimEvent(paid(1n, 102))).toMatchObject({ kind: "paid", claimId: 1n, clinic: CLINIC, amount: 50_000_000n });
  });

  it("ignores other events and malformed ones", () => {
    expect(parseClaimEvent(event([sym("claim_rejected"), u64(1n)], xdr.ScVal.scvVoid()))).toBeNull();
    expect(parseClaimEvent(event([sym("funded"), address(PATIENT), address(CLINIC)], map({ amount: i128(5n) })))).toBeNull();
    expect(parseClaimEvent(event([sym("claim_paid"), u64(1n), address(CLINIC)], map({ amount: sym("five") })))).toBeNull();
    expect(parseClaimEvent(event([sym("claim_paid"), sym("one"), address(CLINIC)], map({ amount: i128(5n) })))).toBeNull();
  });
});

describe("claimRows", () => {
  it("lists claims newest first and marks the paid ones", () => {
    const rows = claimRows(parseAll([requested(1n, 100), paid(1n, 102), requested(2n, 110), requested(3n, 120)]));
    expect(rows.map((row) => [row.id, row.status, row.paymentTx])).toEqual([
      [3n, null, null],
      [2n, null, null],
      [1n, "Paid", "tx102"],
    ]);
    expect(rows[2]).toMatchObject({ patient: PATIENT, service: "consult", amount: 50_000_000n, requestedAt: "2026-11-30T13:24:15Z" });
  });

  it("ignores payments whose request is older than the event history", () => {
    expect(claimRows(parseAll([paid(9n, 100)]))).toEqual([]);
  });
});

describe("settlement", () => {
  const events = parseAll([
    requested(1n, 100, "2026-11-29T23:59:50Z"),
    paid(1n, 102, "2026-11-30T00:00:05Z", 50_000_000n),
    paid(2n, 200, "2026-11-30T15:00:00Z", 20_000_000n),
    paid(3n, 300, "2026-12-01T09:00:00Z", 50_000_000n),
  ]);

  it("totals the payments made during one UTC day", () => {
    const report = settlementForDay(events, "2026-11-30");
    expect(report.count).toBe(2);
    expect(report.total).toBe(70_000_000n);
    expect(report.payments.map((payment) => payment.claimId)).toEqual([1n, 2n]);
  });

  it("reports an empty day and refuses a malformed one", () => {
    expect(settlementForDay(events, "2026-11-28")).toEqual({ day: "2026-11-28", count: 0, total: 0n, payments: [] });
    expect(() => settlementForDay(events, "30/11/2026")).toThrow(RangeError);
  });

  it("lists the days with payments, newest first", () => {
    expect(settlementDays(events)).toEqual(["2026-12-01", "2026-11-30"]);
  });
});
