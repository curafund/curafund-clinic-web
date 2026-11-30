"use client";

import { useEffect, useState } from "react";
import { useClinicSession } from "@/components/ClinicSession";
import { RequireClinic } from "@/components/ConnectPanel";
import { PatientStep } from "@/components/visit/PatientStep";
import { ReceiptStep } from "@/components/visit/ReceiptStep";
import { ServiceStep } from "@/components/visit/ServiceStep";
import { isWalletPaused, type Contracts } from "@/lib/stellar";
import type { ServiceChoice } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.visit;

type Step =
  | { step: 1 }
  | { step: 2; patient: string }
  | { step: 3; patient: string; planId: string; service: ServiceChoice };

/** /visit/new: who the patient is, which service, then the receipt and the request. */
export function NewVisit() {
  return (
    <RequireClinic title={t.title}>
      <VisitSteps />
    </RequireClinic>
  );
}

/** Whether the wallet is paused; `false` until known, so a slow read never blocks the steps. */
function usePaused(contracts: Contracts | null): boolean {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!contracts) return;
    let current = true;
    isWalletPaused(contracts)
      .then((value) => {
        if (current) setPaused(value);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [contracts]);
  return paused;
}

function VisitSteps() {
  const { session } = useClinicSession();
  const [step, setStep] = useState<Step>({ step: 1 });
  const paused = usePaused(session.status === "connected" ? session.contracts : null);
  if (session.status !== "connected") return null;

  return (
    <section aria-labelledby="visit-title" className="max-w-2xl">
      <h1 id="visit-title" className="text-[2rem]">
        {t.title}
      </h1>
      <p className="mt-2 text-sm text-chart">{t.stepOf.replace("{step}", String(step.step)).replace("{total}", "3")}</p>
      {paused && (
        <p role="alert" className="mt-4 rounded-md border border-iodine p-4 text-iodine">
          {t.paused}
        </p>
      )}
      <div className="mt-6">
        {step.step === 1 && <PatientStep onPatient={(patient) => setStep({ step: 2, patient })} />}
        {step.step === 2 && (
          <ServiceStep
            contracts={session.contracts}
            patient={step.patient}
            onChangePatient={() => setStep({ step: 1 })}
            onService={(service, planId) => setStep({ step: 3, patient: step.patient, planId, service })}
          />
        )}
        {step.step === 3 && (
          <ReceiptStep
            contracts={session.contracts}
            signer={session.signer}
            patient={step.patient}
            planId={step.planId}
            service={step.service}
            paused={paused}
            onBack={() => setStep({ step: 2, patient: step.patient })}
            onNewVisit={() => setStep({ step: 1 })}
          />
        )}
      </div>
    </section>
  );
}
