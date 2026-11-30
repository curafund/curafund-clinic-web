"use client";

import dynamic from "next/dynamic";
import { RequireClinic } from "@/components/ConnectPanel";
import messages from "@/messages/en.json";

const t = messages.claim;

// The screen uses the Stellar SDK, so it loads only once a clinic is signed in.
const ClaimCard = dynamic(() => import("@/components/claims/ClaimCard").then((module) => module.ClaimCard));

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

/** /claims/[id]: one claim, refreshed while it waits for the patient. */
export function ClaimDetail({ idText }: { idText: string }) {
  const id = parseClaimId(idText);
  const title = id === null ? t.title : `${t.title} ${id.toString()}`;
  return <RequireClinic title={title}>{id === null ? <p role="alert">{t.missing}</p> : <ClaimCard id={id} title={title} />}</RequireClinic>;
}
