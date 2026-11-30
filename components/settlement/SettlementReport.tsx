"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useClinicSession } from "@/components/ClinicSession";
import { RequireClinic } from "@/components/ConnectPanel";
import { settlementDays, settlementForDay, type ClaimEvent } from "@/lib/claims";
import { formatAmount, formatEventTime } from "@/lib/format";
import { clinicClaimEvents } from "@/lib/stellar";
import messages from "@/messages/en.json";

const t = messages.settlement;

/** Today's date in UTC, `YYYY-MM-DD`: settlement days are UTC days. */
export function utcToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

type Loaded = { state: "loading" } | { state: "failed" } | { state: "ready"; events: ClaimEvent[] };

/** /settlement: what the clinic was paid on one UTC day. */
export function SettlementReport() {
  return (
    <RequireClinic title={t.title}>
      <Report />
    </RequireClinic>
  );
}

function Report() {
  const { session } = useClinicSession();
  const connected = session.status === "connected" ? session : null;
  const dayId = useId();
  const [day, setDay] = useState(() => utcToday());
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });

  useEffect(() => {
    if (!connected) return;
    let current = true;
    clinicClaimEvents(connected.contracts, connected.signer.address)
      .then((events): Loaded => ({ state: "ready", events }))
      .catch((): Loaded => ({ state: "failed" }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [connected]);

  const valid = /^\d{4}-\d{2}-\d{2}$/.test(day);
  const report = loaded.state === "ready" && valid ? settlementForDay(loaded.events, day) : null;
  const days = loaded.state === "ready" ? settlementDays(loaded.events) : [];

  return (
    <section aria-labelledby="settlement-title" className="max-w-2xl">
      <h1 id="settlement-title" className="text-[2rem]">
        {t.title}
      </h1>
      <p className="mt-2 text-chart">{t.lead}</p>

      <div className="mt-6 flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor={dayId} className="block font-semibold">
            {t.day}
          </label>
          <input
            id={dayId}
            type="date"
            value={day}
            max={utcToday()}
            onChange={(event) => setDay(event.target.value)}
            className="mt-2 min-h-11 rounded-sm border border-line bg-card px-3 font-mono"
          />
        </div>
        {days.length > 0 && (
          <div>
            <p className="text-sm text-chart">{t.daysWithPayments}</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {days.map((paidDay) => (
                <li key={paidDay}>
                  <button
                    type="button"
                    onClick={() => setDay(paidDay)}
                    aria-pressed={paidDay === day}
                    className={`min-h-11 rounded-md border px-3 font-mono text-sm ${paidDay === day ? "border-scrub text-scrub" : "border-line"}`}
                  >
                    {paidDay}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-8" aria-live="polite">
        {loaded.state === "loading" && <p role="status">{t.loading}</p>}
        {loaded.state === "failed" && (
          <p role="alert" className="text-pulse">
            {messages.session.network}
          </p>
        )}
        {report && (
          <>
            <dl className="grid grid-cols-2 gap-4">
              <div className="rounded-md border border-line bg-card p-4">
                <dt className="text-sm text-chart">{t.paidClaims}</dt>
                <dd className="mt-1 whitespace-nowrap font-mono text-[1.25rem] tabular-nums md:text-[1.5rem]">{report.count}</dd>
              </div>
              <div className="rounded-md border border-line bg-card p-4">
                <dt className="text-sm text-chart">{t.total}</dt>
                <dd className="mt-1 whitespace-nowrap font-mono text-[1.25rem] tabular-nums md:text-[1.5rem]">{formatAmount(report.total, messages.asset)}</dd>
              </div>
            </dl>
            {report.count === 0 ? (
              <p className="mt-6">{t.none}</p>
            ) : (
              <table className="mt-6 w-full border-collapse text-left">
                <caption className="pb-3 text-left text-sm text-chart">{t.caption.replace("{day}", report.day)}</caption>
                <thead>
                  <tr className="border-b border-line text-sm text-chart">
                    <th scope="col" className="py-2 pr-4 font-normal">
                      {t.claim}
                    </th>
                    <th scope="col" className="py-2 pr-4 font-normal">
                      {t.time}
                    </th>
                    <th scope="col" className="py-2 text-right font-normal">
                      {t.amount}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {report.payments.map((payment) => (
                    <tr key={payment.claimId.toString()} className="border-b border-line last:border-b-0">
                      <th scope="row" className="py-1 pr-4 font-normal">
                        <Link href={`/claims/${payment.claimId}`} className="inline-flex min-h-11 min-w-11 items-center font-mono text-scrub underline underline-offset-4">
                          {payment.claimId.toString()}
                        </Link>
                      </th>
                      <td className="py-3 pr-4 font-mono text-sm">{formatEventTime(payment.closedAt).slice(11)}</td>
                      <td className="whitespace-nowrap py-3 text-right font-mono tabular-nums">{formatAmount(payment.amount, messages.asset)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="mt-6 text-sm text-chart">{t.history}</p>
          </>
        )}
      </div>
    </section>
  );
}
