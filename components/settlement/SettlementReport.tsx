"use client";

import dynamic from "next/dynamic";
import { RequireClinic } from "@/components/ConnectPanel";
import messages from "@/messages/en.json";

const t = messages.settlement;

// The screen uses the Stellar SDK, so it loads only once a clinic is signed in.
const Report = dynamic(() => import("@/components/settlement/SettlementDay").then((module) => module.Report));

/** Today's date in UTC, `YYYY-MM-DD`: settlement days are UTC days. */
export function utcToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** /settlement: what the clinic was paid on one UTC day. */
export function SettlementReport() {
  return (
    <RequireClinic title={t.title}>
      <Report />
    </RequireClinic>
  );
}
