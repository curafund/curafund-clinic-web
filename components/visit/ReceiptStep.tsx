"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { formatAmount, shortAddress } from "@/lib/format";
import { ClaimFailure, requestClaim, toClaimFailure, type Contracts, type TxState } from "@/lib/stellar";
import { hashReceipt, toHex, type ServiceChoice } from "@/lib/visit";
import type { ClinicSigner } from "@/lib/wallet";
import messages from "@/messages/en.json";

const t = messages.visit.receipt;

interface ReceiptStepProps {
  contracts: Contracts;
  signer: ClinicSigner;
  patient: string;
  planId: string;
  service: ServiceChoice;
  paused: boolean;
  onBack: () => void;
  onNewVisit: () => void;
}

type Sending = { state: "idle" } | { state: "sending"; tx: TxState } | { state: "failed"; failure: ClaimFailure } | { state: "done"; claimId: bigint };

/** Step 3: the receipt is hashed in the browser, staff review and send the request. */
export function ReceiptStep({ contracts, signer, patient, planId, service, paused, onBack, onNewVisit }: ReceiptStepProps) {
  const fileId = useId();
  const [receipt, setReceipt] = useState<{ name: string; hash: Uint8Array } | null>(null);
  const [reading, setReading] = useState(false);
  const [sending, setSending] = useState<Sending>({ state: "idle" });
  const price = formatAmount(service.price, messages.asset);

  async function pickFile(file: File | undefined) {
    setReceipt(null);
    setSending({ state: "idle" });
    if (!file) return;
    setReading(true);
    try {
      setReceipt({ name: file.name, hash: await hashReceipt(await file.arrayBuffer()) });
    } finally {
      setReading(false);
    }
  }

  async function send() {
    if (!receipt) return;
    try {
      const claimId = await requestClaim(
        contracts.config,
        signer,
        { patient, service: service.code, receiptHash: receipt.hash },
        (tx) => setSending({ state: "sending", tx }),
      );
      setSending({ state: "done", claimId });
    } catch (error) {
      setSending({ state: "failed", failure: toClaimFailure(error) });
    }
  }

  if (sending.state === "done") {
    return (
      <div role="status">
        <p className="text-[1.125rem] font-semibold text-scrub">{messages.tx.confirmed}</p>
        <p className="mt-2">
          {t.claimNumber} <span className="font-mono">{sending.claimId.toString()}</span> · {price}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/claims/${sending.claimId}`} className="inline-flex min-h-11 items-center rounded-md bg-scrub px-6 font-semibold text-on-scrub">
            {t.followClaim}
          </Link>
          <button type="button" onClick={onNewVisit} className="min-h-11 rounded-md border border-line px-6">
            {t.newVisit}
          </button>
        </div>
      </div>
    );
  }

  const busy = sending.state === "sending";
  return (
    <div>
      <label htmlFor={fileId} className="block font-semibold">
        {t.label}
      </label>
      <p className="mt-1 text-sm text-chart">{t.hint}</p>
      <input
        id={fileId}
        type="file"
        disabled={busy}
        onChange={(event) => void pickFile(event.target.files?.[0])}
        className="mt-3 block min-h-11 w-full text-sm file:mr-3 file:min-h-11 file:rounded-md file:border file:border-line file:bg-card file:px-4 file:text-ink"
      />
      {reading && (
        <p role="status" className="mt-2 text-sm text-chart">
          {t.hashing}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-md border border-line bg-card p-4">
        <dt className="text-chart">{t.patient}</dt>
        <dd className="font-mono">{shortAddress(patient)}</dd>
        <dt className="text-chart">{t.plan}</dt>
        <dd className="font-mono">{planId}</dd>
        <dt className="text-chart">{t.service}</dt>
        <dd>{service.name}</dd>
        <dt className="text-chart">{t.price}</dt>
        <dd className="font-mono tabular-nums">{price}</dd>
        <dt className="text-chart">{t.receipt}</dt>
        <dd className="break-all font-mono text-sm">{receipt ? toHex(receipt.hash) : t.noReceipt}</dd>
      </dl>

      {sending.state === "sending" && (
        <p role="status" className="mt-4 text-iodine">
          {messages.tx[sending.tx]}
        </p>
      )}
      {sending.state === "failed" && (
        <p role="alert" className="mt-4 text-pulse">
          {sending.failure.message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void send()}
          disabled={!receipt || busy || paused}
          className="min-h-11 rounded-md bg-scrub px-6 font-semibold text-on-scrub disabled:opacity-60"
        >
          {t.submit.replace("{amount}", price)}
        </button>
        <button type="button" onClick={onBack} disabled={busy} className="min-h-11 rounded-md border border-line px-6 disabled:opacity-60">
          {t.back}
        </button>
      </div>
    </div>
  );
}
