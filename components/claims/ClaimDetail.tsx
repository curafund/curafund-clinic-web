"use client";

import { useCallback, useEffect, useState } from "react";
import { useClinicSession } from "@/components/ClinicSession";
import { RequireClinic } from "@/components/ConnectPanel";
import { StatusChip } from "@/components/claims/StatusChip";
import { usePoll } from "@/components/usePoll";
import type { ClaimPaidEvent } from "@/lib/claims";
import { formatAmount, formatUtcTime, shortAddress } from "@/lib/format";
import { claimPayment, getClaim, type ClaimView, type Contracts } from "@/lib/stellar";
import { serviceName } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.claim;

/** The claim id in the URL, or `null` when it is not a whole number from 1. */
export function parseClaimId(text: string): bigint | null {
  if (!/^[1-9]\d{0,19}$/.test(text)) return null;
  const id = BigInt(text);
  return id <= 18_446_744_073_709_551_615n ? id : null;
}

/** The testnet explorer page for a transaction. */
export function explorerTxUrl(hash: string): string {
  return `https://stellar.expert/explorer/testnet/tx/${hash}`;
}

type Loaded =
  | { state: "loading" }
  | { state: "failed" }
  | { state: "missing" }
  | { state: "ready"; claim: ClaimView; payment: ClaimPaidEvent | null };

async function loadClaim(contracts: Contracts, clinic: string, id: bigint): Promise<Loaded> {
  const claim = await getClaim(contracts, id);
  // Another clinic's claim is public on chain, but not this clinic's business.
  if (!claim || claim.clinic !== clinic) return { state: "missing" };
  const payment = claim.status === "Paid" ? await claimPayment(contracts, id) : null;
  return { state: "ready", claim, payment };
}

/** /claims/[id]: one claim, refreshed while it waits for the patient. */
export function ClaimDetail({ idText }: { idText: string }) {
  const id = parseClaimId(idText);
  const title = id === null ? t.title : `${t.title} ${id.toString()}`;
  return <RequireClinic title={title}>{id === null ? <p role="alert">{t.missing}</p> : <ClaimCard id={id} title={title} />}</RequireClinic>;
}

function ClaimCard({ id, title }: { id: bigint; title: string }) {
  const { session } = useClinicSession();
  const connected = session.status === "connected" ? session : null;
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });

  const load = useCallback(async () => {
    if (!connected) return;
    try {
      setLoaded(await loadClaim(connected.contracts, connected.signer.address, id));
    } catch {
      setLoaded((previous) => (previous.state === "ready" ? previous : { state: "failed" }));
    }
  }, [connected, id]);

  useEffect(() => {
    // Reading the claim is a call to the RPC, an external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);
  usePoll(load, loaded.state === "ready" && loaded.claim.status === "Pending");

  return (
    <section aria-labelledby="claim-title" className="max-w-2xl">
      <h1 id="claim-title" className="font-mono text-[2rem]">
        {title}
      </h1>
      <div className="mt-6" aria-live="polite">
        {loaded.state === "loading" && <p role="status">{t.loading}</p>}
        {loaded.state === "failed" && (
          <p role="alert" className="text-pulse">
            {messages.session.network}
          </p>
        )}
        {loaded.state === "missing" && <p role="alert">{t.missing}</p>}
        {loaded.state === "ready" && <ClaimFacts claim={loaded.claim} payment={loaded.payment} />}
      </div>
    </section>
  );
}

function ClaimFacts({ claim, payment }: { claim: ClaimView; payment: ClaimPaidEvent | null }) {
  const amount = formatAmount(claim.amount, messages.asset);
  const headline = claim.status === "Paid" ? t.paid : claim.status === "Rejected" ? t.declined : t.waiting;
  return (
    <>
      <p className="text-[1.5rem] font-semibold">
        <span className="font-mono tabular-nums">{amount}</span> <StatusChip status={claim.status} />
      </p>
      <p className="mt-2 text-chart">{headline}</p>
      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-md border border-line bg-card p-4">
        <dt className="text-chart">{t.service}</dt>
        <dd>{serviceName(claim.service)}</dd>
        <dt className="text-chart">{t.plan}</dt>
        <dd className="font-mono">{claim.planId}</dd>
        <dt className="text-chart">{t.patient}</dt>
        <dd className="font-mono">{shortAddress(claim.patient)}</dd>
        <dt className="text-chart">{t.requested}</dt>
        <dd>{formatUtcTime(claim.requestedAt)}</dd>
        <dt className="text-chart">{t.receipt}</dt>
        <dd className="break-all font-mono text-sm">{claim.receiptHash}</dd>
        {claim.status === "Paid" && (
          <>
            <dt className="text-chart">{t.payment}</dt>
            <dd>
              {payment ? (
                <a className="text-scrub underline underline-offset-4" href={explorerTxUrl(payment.txHash)} rel="noopener noreferrer" target="_blank">
                  {t.viewPayment}
                </a>
              ) : (
                t.paymentOlder
              )}
            </dd>
          </>
        )}
      </dl>
    </>
  );
}
