"use client";

import { useId, useState } from "react";
import { QrScanner } from "@/components/visit/QrScanner";
import { readPatientCode } from "@/lib/visit";
import messages from "@/messages/en.json";

const t = messages.visit.patient;

/** Step 1: the patient's code, scanned with the camera, pasted or typed. */
export function PatientStep({ onPatient }: { onPatient: (address: string) => void }) {
  const inputId = useId();
  const errorId = useId();
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [scanning, setScanning] = useState(false);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const address = readPatientCode(text);
    if (address) onPatient(address);
    else setInvalid(true);
  }

  return (
    <form onSubmit={submit} noValidate>
      {scanning ? (
        <QrScanner onPatient={onPatient} onClose={() => setScanning(false)} />
      ) : (
        <button type="button" onClick={() => setScanning(true)} className="min-h-11 rounded-md bg-scrub px-6 font-semibold text-on-scrub">
          {messages.visit.scan.start}
        </button>
      )}
      <label htmlFor={inputId} className="mt-8 block font-semibold">
        {t.label}
      </label>
      <p className="mt-1 text-sm text-chart">{t.hint}</p>
      <input
        id={inputId}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setInvalid(false);
        }}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        className="mt-3 min-h-11 w-full rounded-sm border border-line bg-card px-3 font-mono text-sm"
      />
      {invalid && (
        <p id={errorId} role="alert" className="mt-2 text-pulse">
          {t.invalid}
        </p>
      )}
      <button type="submit" className="mt-4 min-h-11 rounded-md border border-line px-6 font-semibold">
        {t.continue}
      </button>
    </form>
  );
}
