import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HomeToolGrid } from "@/components/home-tool-grid";

vi.mock("@/i18n/navigation", () => ({
  Link: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

describe("HomeToolGrid", () => {
  it("renders professional tool links with real accessible destinations", () => {
    render(<HomeToolGrid />);

    expect(screen.getByRole("link", { name: /Personal Tax/i })).toHaveAttribute("href", "/#estimate");
    expect(screen.getByRole("link", { name: /Corporate Tax/i })).toHaveAttribute("href", "/corporate");
    expect(
      screen
        .getAllByRole("link", { name: /AI Tax/i })
        .some((link) => link.getAttribute("href") === "/ai-tax")
    ).toBe(true);
    expect(screen.getByRole("link", { name: /Pricing/i })).toHaveAttribute("href", "/pricing");
  });

  it("quotes post-trial prices and never invents a balance", () => {
    render(<HomeToolGrid locale="zh" />);
    expect(screen.getByText(/共用 5 次/)).toBeInTheDocument();
    expect(screen.queryByText(/9,979/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", {name:/批量 PCB/})).toHaveTextContent("5 积分");
    expect(screen.getByRole("link", {name:/夫妻/})).toHaveTextContent("2 积分");
    expect(screen.getByRole("link", {name:/基础 PCB/})).toHaveTextContent("免费");
  });
});
