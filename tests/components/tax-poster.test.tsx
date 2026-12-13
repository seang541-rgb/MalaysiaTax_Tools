import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { TaxPoster } from "@/components/tax-poster";

vi.mock("next-intl", () => ({ useLocale: () => "en" }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("draws only opted-in amounts and forgets consent after closing", async () => {
  const drawn: string[] = [];
  // jsdom lacks the native modal API.
  HTMLDialogElement.prototype.showModal ??= function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.open = false;
  };
  vi.stubGlobal(
    "Image",
    class {
      async decode() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    fillText: (value: string) => drawn.push(value),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((cb) =>
    cb(new Blob(["png"])),
  );
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:local";
      }
      static revokeObjectURL() {}
    },
  );
  render(<TaxPoster year={2026} income={60000} tax={1299} />);
  const open = screen.getByRole("button", { name: "Create poster" });
  fireEvent.click(open);
  expect(await screen.findByRole("link", { name: "Download" })).toHaveAttribute(
    "href",
    "blob:local",
  );
  expect(drawn.join(" ")).not.toContain("RM ");
  fireEvent.click(screen.getByLabelText("Show estimated annual tax"));
  await waitFor(() => expect(drawn).toContain("RM 1,299.00"));
  expect(drawn).not.toContain("RM 60,000.00");
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  drawn.length = 0;
  fireEvent.click(open);
  await screen.findByRole("link", { name: "Download" });
  expect(drawn.join(" ")).not.toContain("RM ");
});
