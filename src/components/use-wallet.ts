"use client";
import { useState, useEffect, useCallback, useRef } from "react";

type State =
  | { status: "loading" | "error" | "auth" }
  | { status: "ready"; balance: number; trialsRemaining: number };
export function useWallet() {
  const [state, set] = useState<State>({ status: "loading" });
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++version.current;
    const commit = (value: State) => {
      if (version.current === id) set(value);
    };
    commit({ status: "loading" });
    try {
      const res = await fetch("/api/billing/balance", {
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (res.status === 401) return commit({ status: "auth" });
      if (!res.ok) return commit({ status: "error" });
      const { balance, trialsRemaining } = await res.json();
      if (
        !Number.isSafeInteger(balance) ||
        balance < 0 ||
        !Number.isInteger(trialsRemaining) ||
        trialsRemaining < 0 ||
        trialsRemaining > 5
      )
        return commit({ status: "error" });
      commit({ status: "ready", balance, trialsRemaining });
    } catch {
      commit({ status: "error" });
    }
  }, []);
  useEffect(() => {
    const counter = version;
    void refresh();
    window.addEventListener("mytax:credits-updated", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      counter.current++;
      window.removeEventListener("mytax:credits-updated", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  return { state, refresh };
}
