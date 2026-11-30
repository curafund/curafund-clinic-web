"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { appConfig } from "@/lib/config";
import type { Contracts } from "@/lib/stellar";
import { connectFreighter, loadFreighter, type ClinicSigner, type ConnectFailure } from "@/lib/wallet";

export type SessionFailure = ConnectFailure | "not-clinic" | "network";

export type Session =
  | { status: "unconfigured" }
  | { status: "disconnected" }
  | { status: "connecting" }
  | { status: "failed"; reason: SessionFailure }
  /** `prompted` is false after a silent reconnect. */
  | { status: "connected"; signer: ClinicSigner; contracts: Contracts; prompted: boolean };

interface SessionContext {
  session: Session;
  /** Asks the wallet for access (a popup the first time) and checks the registry. */
  connect: () => Promise<void>;
  /** Reconnects without a popup if the clinic already allowed this site; once per page load. */
  reconnect: () => void;
  disconnect: () => void;
}

const Context = createContext<SessionContext | null>(null);

/**
 * The connected clinic for every page. The address lives in memory only.
 * The Stellar SDK (the largest part of the app) loads only when a clinic
 * connects, so pages that do not need it, like the home page, stay light.
 */
export function ClinicSessionProvider({ children }: { children: React.ReactNode }) {
  const configured = useMemo(() => appConfig().contracts !== null, []);
  const [session, setSession] = useState<Session>(configured ? { status: "disconnected" } : { status: "unconfigured" });
  const triedSilently = useRef(false);

  const open = useCallback(
    async (prompt: boolean) => {
      if (!configured) return;
      setSession({ status: "connecting" });
      try {
        const config = appConfig();
        const result = await connectFreighter(await loadFreighter(), config.passphrase, prompt);
        if (!result.ok) {
          setSession(prompt ? { status: "failed", reason: result.reason } : { status: "disconnected" });
          return;
        }
        const stellar = await import("@/lib/stellar");
        const contracts = stellar.connectContracts(config);
        if (!(await stellar.isClinic(contracts, result.signer.address))) {
          setSession({ status: "failed", reason: "not-clinic" });
          return;
        }
        setSession({ status: "connected", signer: result.signer, contracts, prompted: prompt });
      } catch {
        setSession(prompt ? { status: "failed", reason: "network" } : { status: "disconnected" });
      }
    },
    [configured],
  );

  const value = useMemo<SessionContext>(
    () => ({
      session,
      connect: () => open(true),
      reconnect: () => {
        if (triedSilently.current || session.status !== "disconnected") return;
        triedSilently.current = true;
        void open(false);
      },
      disconnect: () => setSession(configured ? { status: "disconnected" } : { status: "unconfigured" }),
    }),
    [session, open, configured],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useClinicSession(): SessionContext {
  const context = useContext(Context);
  if (!context) throw new Error("useClinicSession must be used inside ClinicSessionProvider");
  return context;
}
