"use client";

import { useEffect } from "react";
import { useClinicSession, type Session } from "@/components/ClinicSession";
import messages from "@/messages/en.json";

const t = messages.session;

/** The "Connect clinic wallet" button with what went wrong last time, if anything. */
export function ConnectPanel() {
  const { session, connect } = useClinicSession();

  if (session.status === "unconfigured") {
    return <p className="text-chart">{t.unconfigured}</p>;
  }

  const busy = session.status === "connecting";
  return (
    <div>
      <button
        type="button"
        onClick={() => void connect()}
        disabled={busy}
        aria-describedby={session.status === "failed" ? "connect-error" : undefined}
        className="min-h-11 rounded-md bg-scrub px-6 font-semibold text-on-scrub disabled:opacity-60"
      >
        {busy ? t.connecting : t.connect}
      </button>
      {session.status === "failed" && (
        <p id="connect-error" role="alert" className="mt-3 text-pulse">
          {failureText(session)}
          {session.reason === "no-wallet" && (
            <>
              {" "}
              <a className="underline underline-offset-4" href="https://www.freighter.app/" rel="noopener noreferrer" target="_blank">
                {t.getFreighter}
              </a>
            </>
          )}
        </p>
      )}
    </div>
  );
}

function failureText(session: Extract<Session, { status: "failed" }>): string {
  switch (session.reason) {
    case "no-wallet":
      return t.noWallet;
    case "declined":
      return t.declined;
    case "wrong-network":
      return t.wrongNetwork;
    case "not-clinic":
      return t.notClinic;
    case "network":
      return t.network;
  }
}

/**
 * Renders `children` for a connected clinic, and the connect panel otherwise.
 * A clinic that already allowed this site is reconnected without a popup.
 */
export function RequireClinic({ title, children }: { title: string; children: React.ReactNode }) {
  const { session, reconnect } = useClinicSession();
  useEffect(reconnect, [reconnect]);
  if (session.status === "connected") return <>{children}</>;
  return (
    <section aria-labelledby="connect-first" className="max-w-xl">
      <h1 id="connect-first" className="text-[2rem]">
        {title}
      </h1>
      <p className="mt-4 text-chart">{t.connectFirst}</p>
      <div className="mt-6">
        <ConnectPanel />
      </div>
    </section>
  );
}
