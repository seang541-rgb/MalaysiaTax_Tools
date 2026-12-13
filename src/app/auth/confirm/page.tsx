"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function safeNextPath(value: string | null): string {
  if (
    !value ||
    !/^\/(en|zh|ms)(?:[/?#]|$)/.test(value) ||
    value.includes("\\")
  ) {
    return "/en/account";
  }

  return value;
}

export default function AuthConfirmPage() {
  const [message, setMessage] = useState("Confirming your account…");
  useEffect(() => {
    async function confirmAuth() {
      const url = new URL(window.location.href);
      const next = safeNextPath(url.searchParams.get("next"));
      const locale = next.split("/")[1];
      setMessage(
        locale === "zh"
          ? "正在验证账户…"
          : locale === "ms"
            ? "Mengesahkan akaun…"
            : "Confirming your account…",
      );
      const code = url.searchParams.get("code");
      const hash = new URLSearchParams(url.hash.slice(1));
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      const recovery =
        hash.get("type") === "recovery" || next.includes("reset_password=1");
      const fallback = "/" + locale + "?auth=error";
      try {
        const auth = createSupabaseBrowserClient().auth;
        const result =
          access_token && refresh_token
            ? await auth.setSession({ access_token, refresh_token })
            : code
              ? await auth.exchangeCodeForSession(code)
              : null;
        if (result && !result.error) {
          window.location.replace(
            recovery ? "/" + locale + "/account?reset_password=1" : next,
          );
          return;
        }
      } catch {
        /* Invalid or expired links return to the local sign-in flow. */
      }
      window.location.replace(fallback);
    }
    void confirmAuth();
  }, []);
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <p role="status">{message}</p>
    </main>
  );
}
