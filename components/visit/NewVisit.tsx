"use client";

import dynamic from "next/dynamic";
import { RequireClinic } from "@/components/ConnectPanel";
import messages from "@/messages/en.json";

const t = messages.visit;

// The screen uses the Stellar SDK, so it loads only once a clinic is signed in.
const VisitSteps = dynamic(() => import("@/components/visit/VisitSteps").then((module) => module.VisitSteps));

/** /visit/new: who the patient is, which service, then the receipt and the request. */
export function NewVisit() {
  return (
    <RequireClinic title={t.title}>
      <VisitSteps />
    </RequireClinic>
  );
}
