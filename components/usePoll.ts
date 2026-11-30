"use client";

import { useEffect, useRef } from "react";

/** How often pending claims are re-read (docs/SCREENS.md). */
export const POLL_INTERVAL_MS = 10_000;

/**
 * Calls `poll` every `POLL_INTERVAL_MS` while `active` is true and the page
 * is visible, so a tab in the background does not keep calling the RPC.
 */
export function usePoll(poll: () => void | Promise<void>, active: boolean): void {
  const latest = useRef(poll);
  useEffect(() => {
    latest.current = poll;
  }, [poll]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void latest.current();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [active]);
}
