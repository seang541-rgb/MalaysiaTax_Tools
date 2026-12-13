"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Coins } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function CreditBalance() {
  const t = useTranslations("account");
  const [trials, setTrials] = useState(0);
  const [balance, setBalance] = useState<number | null>(null);
  const supabase = useMemo(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      return null;
    }

    return createSupabaseBrowserClient();
  }, []);

  const refreshBalance = useCallback(async () => {
    try {
      const res = await fetch("/api/billing/balance");
      if (!res.ok) {
        setBalance(null);
        return;
      }

      const data = (await res.json().catch(() => null)) as {
        balance?: unknown; trialsRemaining?: number;
      } | null;
      setTrials(data?.trialsRemaining ?? 0);
      setBalance(typeof data?.balance === "number" ? data.balance : null);
    } catch {
      setBalance(null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        void refreshBalance();
      } else {
        setBalance(null);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          void refreshBalance();
        } else {
          setBalance(null);
        }
      }
    );

    function handleCreditsUpdated(event: Event) {
      const balance = (event as CustomEvent<{ balance?: unknown }>).detail
        ?.balance;
      if (typeof balance === "number") setBalance(balance);
      const remaining = (event as CustomEvent).detail?.trialsRemaining;
      if (typeof remaining === "number") setTrials(remaining);
      else if (typeof balance !== "number") void refreshBalance();
    }

    window.addEventListener("mytax:credits-updated", handleCreditsUpdated);
    return () => {
      window.removeEventListener("mytax:credits-updated", handleCreditsUpdated);
      listener.subscription.unsubscribe();
    };
  }, [refreshBalance, supabase]);

  if (balance === null) return null;

  return (
    <Link
      href="/account"
      className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
      title={`Credits: ${balance}`}
      aria-label={t("trials", {count: trials}) + " · " + balance + " credits"}
    >
      <span className="text-xs">{t("trials", {count: trials})}</span>
      <Coins className="h-4 w-4" />
      <span className="hidden 2xl:inline">Credits</span>
      <span>{balance}</span>
    </Link>
  );
}
