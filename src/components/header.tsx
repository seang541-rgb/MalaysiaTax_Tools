"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { AuthButton } from "./auth-button";
import { CreditBalance } from "./credit-balance";
import { ThemeToggle } from "./theme-toggle";
import {
  House,
  MessageCircleMore,
  LayoutGrid,
  Gift,
  Menu,
  X,
} from "lucide-react";

export function Header() {
  const t = useTranslations("nav2");
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [toolsVisible, setToolsVisible] = useState(false);
  useEffect(() => {
    if (path !== "/") return;
    const update = () => {
      const tools = document.getElementById("tools");
      setToolsVisible(
        !!tools &&
          tools.getBoundingClientRect().top < window.innerHeight / 2 &&
          tools.getBoundingClientRect().bottom > 0,
      );
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [path]);
  const active = path === "/" && toolsVisible ? "/#tools" : path;
  const links = [
    ["/", t("start"), t("start"), House],
    ["/ai-tax", t("aiTax"), t("assistantShort"), MessageCircleMore],
    ["/#tools", t("allTools"), t("tools"), LayoutGrid],
    ["/pricing", t("pricing"), t("wallet"), Gift],
  ] as const;
  const extra = [
    ["/#estimate", t("personalTax")],
    ["/corporate", t("corporateTax")],
    ["/batch-pcb", t("batchPcb")],
    ["/employer", t("employer")],
    ["/sst", t("sst")],
    ["/property", t("property")],
    ["/e-invoice", t("einvoice")],
    ["/corporate-tools", t("corpTools")],
    ["/blog", t("blog")],
  ];
  const close = () => setOpen(false);
  function nav(mobile: boolean) {
    return (
      <nav
        className={mobile ? "dock" : "desktop-links"}
        aria-label={mobile ? "Mobile workflow" : "MYTax"}
      >
        {links.map(([href, label, short, Icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={active === href ? "page" : undefined}
            onClick={close}
          >
            {mobile && <Icon aria-hidden size={22} />}
            {mobile ? short : label}
          </Link>
        ))}
      </nav>
    );
  }
  return (
    <>
      <header
        className="brand-bar"
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        <div className="brand-row">
          <Link className="wordmark" href="/" onClick={close}>
            <svg viewBox="0 0 54 32" aria-hidden="true" width="48" height="32">
              <path
                fill="white"
                d="M0 32 9 5 16 1 27 11 39 1 46 5 54 32 41 25 38 14 27 24 15 14 13 26Z"
              />
              <path
                fill="#c5d1e6"
                d="M9 5 15 14 13 26ZM27 11 39 1 38 14 27 24Z"
              />
            </svg>
            MYTax
          </Link>
          {nav(false)}
          <div className="brand-controls">
            <CreditBalance />
            <LocaleSwitcher />
            <div className="login-control">
              <AuthButton />
            </div>
            <button
              className="menu-button"
              type="button"
              onClick={() => setOpen(!open)}
              aria-expanded={open}
              aria-label={t("allTools")}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open && (
          <>
            <button
              type="button"
              className="menu-backdrop"
              aria-label="Close"
              onClick={close}
            />
            <nav className="extra-menu">
              {extra.map(([href, label]) => (
                <Link key={href} href={href} onClick={close}>
                  {label}
                </Link>
              ))}
              <div className="flex items-center justify-between">
                <ThemeToggle />
                <AuthButton />
              </div>
            </nav>
          </>
        )}
      </header>
      {nav(true)}
    </>
  );
}
