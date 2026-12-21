"use client";

import { useSyncExternalStore } from "react";
import { getClockTime } from "../utils";

function subscribe(listener: () => void) {
  // Polling self-corrects after a tablet sleeps. React ignores ticks where the
  // snapshot hasn't changed, so checking each second is cheap.
  const timer = setInterval(listener, 1000);
  document.addEventListener("visibilitychange", listener);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** Local time as "HH:MM", updated each minute. null during SSR. */
export function useClockTime(): string | null {
  return useSyncExternalStore(subscribe, getClockTime, () => null);
}

const getSeconds = () => Math.floor(Date.now() / 1000);

/** Whole seconds since the epoch, updated each second. 0 during SSR. */
export function useClockSeconds(): number {
  return useSyncExternalStore(subscribe, getSeconds, () => 0);
}
