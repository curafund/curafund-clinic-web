"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { appConfig, connectContracts, isClinic, type Contracts } from "@/lib/stellar";
import { connectFreighter, loadFreighter, type ClinicSigner, type ConnectFailure } from "@/lib/wallet";

export type SessionFailure = ConnectFailure | "not-clinic" | "network";

export type Session =
  | { status: "unconfigured" }
  | { status: "disconnected" }
  | { status: "connecting" }
  | { status: "failed"; reason: SessionFailure }
  /** `prompted` is false after a silent reconnect on page load. */
  | { status: "connected"; signer: ClinicSigner; contracts: Contracts; prompted: boolean };

interface SessionContext {
  session: Session;
  /** Asks the wallet for access (a popup the first time) and checks the registry. */
  connect: () => Promise<void>;
  disconnect: () => void;
}

const Context = createContext<SessionContext | null>(null);

function contractsOrNull(): Contracts | null {
  const config = appConfig();
  return config.contracts ? connectContracts(config) : null;
}

/**
 * The connected clinic for every page. The address lives in memory only;
 * on load the session reconnects without a popup if the site is allowed.
 */
export function ClinicSessionProvider({ children }: { children: React.ReactNode }) {
  const contracts = useMemo(() => contractsOrNull(), []);
  const [session, setSession] = useState<Session>(contracts ? { status: "disconnected" } : { status: "unconfigured" });

  const open = useCallback(
    async (prompt: boolean) => {
      if (!contracts) return;
      setSession({ status: "connecting" });
      try {
        const result = await connectFreighter(await loadFreighter(), contracts.config.passphrase, prompt);
        if (!result.ok) {
          setSession(prompt ? { status: "failed", reason: result.reason } : { status: "disconnected" });
          return;
        }
        if (!(await isClinic(contracts, result.signer.address))) {
          setSession({ status: "failed", reason: "not-clinic" });
          return;
        }
        setSession({ status: "connected", signer: result.signer, contracts, prompted: prompt });
      } catch {
        setSession(prompt ? { status: "failed", reason: "network" } : { status: "disconnected" });
      }
    },
    [contracts],
  );

  useEffect(() => {
    // Reconnecting talks to the wallet extension, an external system.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void open(false);
  }, [open]);

  const value = useMemo<SessionContext>(
    () => ({
      session,
      connect: () => open(true),
      disconnect: () => setSession(contracts ? { status: "disconnected" } : { status: "unconfigured" }),
    }),
    [session, open, contracts],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useClinicSession(): SessionContext {
  const context = useContext(Context);
  if (!context) throw new Error("useClinicSession must be used inside ClinicSessionProvider");
  return context;
}
