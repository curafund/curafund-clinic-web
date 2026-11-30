"use client";

import dynamic from "next/dynamic";
import { RequireClinic } from "@/components/ConnectPanel";
import messages from "@/messages/en.json";

const t = messages.claims;

// The screen uses the Stellar SDK, so it loads only once a clinic is signed in.
const ClaimsTable = dynamic(() => import("@/components/claims/ClaimsTable").then((module) => module.ClaimsTable));

/** /claims: the clinic's recent claims, newest first; pending ones refresh. */
export function ClaimsList() {
  return (
    <RequireClinic title={t.title}>
      <ClaimsTable />
    </RequireClinic>
  );
}
