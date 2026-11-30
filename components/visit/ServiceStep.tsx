"use client";

import { useEffect, useState } from "react";
import { walletErrorMessage } from "@/lib/errors";
import { formatAmount, shortAddress } from "@/lib/format";
import { getAccount, getPlanServices, getUsage, type Contracts } from "@/lib/stellar";
import { currentUtcYear, serviceChoices, type ServiceChoice } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.visit.service;

/** Wallet error codes for a patient without a usable plan (docs/SCREENS.md). */
const PLAN_NOT_FOUND = 1;
const NOT_ENROLLED = 3;

type Loaded =
  | { state: "loading" }
  | { state: "failed"; message: string }
  | { state: "ready"; planId: string; choices: ServiceChoice[] };

async function loadChoices(contracts: Contracts, patient: string): Promise<Loaded> {
  const account = await getAccount(contracts, patient);
  if (!account) return { state: "failed", message: walletErrorMessage(NOT_ENROLLED) };
  const services = await getPlanServices(contracts, account.planId);
  if (!services) return { state: "failed", message: walletErrorMessage(PLAN_NOT_FOUND) };
  const year = currentUtcYear();
  const used = await Promise.all(services.map((service) => getUsage(contracts, patient, service.code, year)));
  const usage = new Map(services.map((service, index) => [service.code, used[index] ?? 0]));
  return { state: "ready", planId: account.planId, choices: serviceChoices(services, usage) };
}

interface ServiceStepProps {
  contracts: Contracts;
  patient: string;
  onService: (choice: ServiceChoice, planId: string) => void;
  onChangePatient: () => void;
}

/** Step 2: the patient's plan with this year's uses left; staff choose one service. */
export function ServiceStep({ contracts, patient, onService, onChangePatient }: ServiceStepProps) {
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    loadChoices(contracts, patient)
      .catch((): Loaded => ({ state: "failed", message: messages.session.network }))
      .then((result) => {
        if (current) setLoaded(result);
      });
    return () => {
      current = false;
    };
  }, [contracts, patient]);

  const patientLine = (
    <p className="text-chart">
      {t.patient} <span className="font-mono text-ink">{shortAddress(patient)}</span>{" "}
      <button type="button" onClick={onChangePatient} className="min-h-11 px-1 text-scrub underline underline-offset-4">
        {t.changePatient}
      </button>
    </p>
  );

  if (loaded.state !== "ready") {
    return (
      <div>
        {patientLine}
        {loaded.state === "loading" ? (
          <p role="status" className="mt-4">
            {t.loading}
          </p>
        ) : (
          <p role="alert" className="mt-4 text-pulse">
            {loaded.message}
          </p>
        )}
      </div>
    );
  }

  const choice = loaded.choices.find((item) => item.code === selected);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (choice) onService(choice, loaded.planId);
      }}
    >
      {patientLine}
      <fieldset className="mt-4">
        <legend className="font-semibold">
          {t.legend} <span className="font-mono font-normal text-chart">{loaded.planId}</span>
        </legend>
        <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-card">
          {loaded.choices.map((item) => {
            const none = item.remaining === 0;
            return (
              <li key={item.code}>
                <label className={`flex min-h-11 items-center gap-3 px-4 py-3 ${none ? "text-chart" : "cursor-pointer"}`}>
                  <input
                    type="radio"
                    name="service"
                    value={item.code}
                    disabled={none}
                    checked={selected === item.code}
                    onChange={() => setSelected(item.code)}
                    className="size-5 accent-scrub"
                  />
                  <span className="flex-1">
                    {item.name}
                    <span className="block text-sm text-chart">
                      {none ? t.noneLeft : t.left.replace("{remaining}", String(item.remaining)).replace("{max}", String(item.maxPerYear))}
                    </span>
                  </span>
                  <span className="whitespace-nowrap font-mono tabular-nums">{formatAmount(item.price, messages.asset)}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <button type="submit" disabled={!choice} className="mt-4 min-h-11 rounded-md bg-scrub px-6 font-semibold text-on-scrub disabled:opacity-60">
        {t.continue}
      </button>
    </form>
  );
}
