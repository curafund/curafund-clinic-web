"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useClinicSession } from "@/components/ClinicSession";
import { RequireClinic } from "@/components/ConnectPanel";
import { StatusChip } from "@/components/claims/StatusChip";
import { usePoll } from "@/components/usePoll";
import { claimRows, type ClaimRow } from "@/lib/claims";
import { formatAmount, formatEventTime, shortAddress } from "@/lib/format";
import { clinicClaimEvents, getClaim, type Contracts } from "@/lib/stellar";
import { serviceName } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.claims;

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; rows: ClaimRow[] };

/** Reads the status of every row the events left open (pending or rejected). */
async function withStatuses(contracts: Contracts, rows: ClaimRow[]): Promise<ClaimRow[]> {
  return Promise.all(
    rows.map(async (row) => {
      if (row.status === "Paid" || row.status === "Rejected") return row;
      const claim = await getClaim(contracts, row.id);
      return claim ? { ...row, status: claim.status } : row;
    }),
  );
}

async function loadRows(contracts: Contracts, clinic: string): Promise<ClaimRow[]> {
  return withStatuses(contracts, claimRows(await clinicClaimEvents(contracts, clinic)));
}

/** /claims: the clinic's recent claims, newest first; pending ones refresh. */
export function ClaimsList() {
  return (
    <RequireClinic title={t.title}>
      <ClaimsTable />
    </RequireClinic>
  );
}

function ClaimsTable() {
  const { session } = useClinicSession();
  const connected = session.status === "connected" ? session : null;
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });

  useEffect(() => {
    if (!connected) return;
    let current = true;
    loadRows(connected.contracts, connected.signer.address)
      .then((rows): Loaded => ({ state: "ready", rows }))
      .catch((): Loaded => ({ state: "failed" }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [connected]);

  const pending = loaded.state === "ready" && loaded.rows.some((row) => row.status === "Pending");
  const refresh = useCallback(async () => {
    if (!connected || loaded.state !== "ready") return;
    try {
      const rows = await withStatuses(
        connected.contracts,
        loaded.rows.map((row) => (row.status === "Pending" ? { ...row, status: null } : row)),
      );
      setLoaded({ state: "ready", rows });
    } catch {
      // Keep the last statuses; the next poll tries again.
    }
  }, [connected, loaded]);
  usePoll(refresh, pending);

  return (
    <section aria-labelledby="claims-title">
      <h1 id="claims-title" className="text-[2rem]">
        {t.title}
      </h1>
      <p className="mt-2 max-w-2xl text-chart">{t.lead}</p>
      <div className="mt-6">
        {loaded.state === "loading" && <p role="status">{t.loading}</p>}
        {loaded.state === "failed" && (
          <p role="alert" className="text-pulse">
            {messages.session.network}
          </p>
        )}
        {loaded.state === "ready" && loaded.rows.length === 0 && <p>{t.empty}</p>}
        {loaded.state === "ready" && loaded.rows.length > 0 && (
          <ol className="divide-y divide-line rounded-md border border-line bg-card" aria-live="polite">
            {loaded.rows.map((row) => (
              <li key={row.id.toString()} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 p-4 sm:grid-cols-[6rem_1fr_auto_auto] sm:items-center">
                <Link href={`/claims/${row.id}`} className="flex min-h-11 items-center font-mono text-scrub underline underline-offset-4">
                  {t.claimNumber} {row.id.toString()}
                </Link>
                <span className="text-right sm:order-last">
                  <StatusChip status={row.status} />
                </span>
                <span className="col-span-2 sm:col-span-1">
                  {serviceName(row.service)}
                  <span className="block text-sm text-chart">
                    {formatEventTime(row.requestedAt)} · <span className="font-mono">{shortAddress(row.patient)}</span>
                  </span>
                </span>
                <span className="col-span-2 font-mono tabular-nums sm:col-span-1 sm:text-right">{formatAmount(row.amount, messages.asset)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
