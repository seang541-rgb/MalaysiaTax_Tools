import "@testing-library/jest-dom/vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Header } from "@/components/header";

const navLabels: Record<string, string> = {
  assistantShort: "AI",
  allTools: "Tax tools",
  start: "Home",
  tools: "Tools",
  wallet: "Credits",
  personalTax: "Personal Tax",
  corporateTax: "Corporate Tax",
  batchPcb: "Employer / PCB",
  employer: "Employer",
  sst: "SST & WHT",
  property: "Property",
  einvoice: "e-Invoice",
  corpTools: "Corporate Tools",
  aiTax: "AI Assistant",
  blog: "Guides",
  pricing: "Credits",
};

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => navLabels[key] ?? key,
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
    onClick,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
    onClick?: () => void;
  }) => (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        onClick?.();
      }}
    >
      {children}
    </a>
  ),
  usePathname: () => "/",
}));

vi.mock("@/components/credit-balance", () => ({
  CreditBalance: () => <span>Credits 9,979</span>,
}));

vi.mock("@/components/auth-button", () => ({
  AuthButton: () => <button type="button">Sign in</button>,
}));

vi.mock("@/components/theme-toggle", () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock("@/components/locale-switcher", () => ({
  LocaleSwitcher: () => <div>EN 中文 BM</div>,
}));

describe("Header", () => {
  it("opens the additional tools from the header", () => {
    render(<Header />);
    const desktop = within(screen.getByRole("navigation", { name: "MYTax" }));
    expect(desktop.getByRole("link", { name: "AI Assistant" })).toHaveAttribute(
      "href",
      "/ai-tax",
    );
    expect(screen.getByText("EN 中文 BM")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Tax tools" }));
    const link = screen.getByRole("link", { name: "Corporate Tax" });
    expect(link).toHaveAttribute("href", "/corporate");
    fireEvent.click(link);
    expect(screen.queryByText("Corporate Tax")).not.toBeInTheDocument();
  });
  it("keeps mobile navigation available", () => {
    render(<Header />);
    const mobile = within(
      screen.getByRole("navigation", { name: "Mobile workflow" }),
    );
    for (const [name, href] of Object.entries({
      Home: "/",
      AI: "/ai-tax",
      Tools: "/#tools",
      Credits: "/pricing",
    })) {
      expect(mobile.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });
});
