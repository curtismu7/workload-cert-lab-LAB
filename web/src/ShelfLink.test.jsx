// The header's Shelf link (owner, 2026-12-03): <ShelfLink/> inside TopMenu asks this lab's GET /api/shelf, which answers from SHELF_URL.
// The lab had neither the link nor the route, so the header had no way back to the Demo Shelf.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import App from "./App.jsx";

// React Flow fits the view on a short timer; let it finish before the page is torn down.
afterEach(async () => { await act(async () => { await new Promise((r) => setTimeout(r, 120)); }); cleanup(); vi.restoreAllMocks(); sessionStorage.clear(); });

function stubFetch(shelf) {
  const fn = vi.fn(async (url) => ({
    ok: true, status: 200,
    json: async () => (url === "/api/shelf" ? shelf : url === "/api/info" ? { source: "mock", realAvailable: false } : url === "/api/health" ? { status: "ok", catalogId: "x" } : url === "/api/root" ? { rootSubject: "CN=root", rootFingerprint: "ab".repeat(32) } : {}),
  }));
  globalThis.fetch = fn;
  return fn;
}

describe("Shelf link in the header", () => {
  it("shows exactly one Shelf link in the header, opening the Demo Shelf from /api/shelf in a new tab", async () => {
    stubFetch({ shelfUrl: "https://shelf.example:8443/demo-shelf" });
    render(<App />);
    const header = document.querySelector("header.shell-bar");
    const link = await within(header).findByRole("link", { name: "Shelf" });
    expect(link).toHaveAttribute("href", "https://shelf.example:8443/demo-shelf");
    expect(link).toHaveAttribute("target", "_blank");
    expect(within(header).getAllByRole("link", { name: "Shelf" })).toHaveLength(1);
  });

  it("without a shelf URL there is no link, never a broken one", async () => {
    const fn = stubFetch({ shelfUrl: null });
    render(<App />);
    await vi.waitFor(() => expect(fn.mock.calls.some(([u]) => u === "/api/shelf")).toBe(true));
    await act(async () => { await new Promise((r) => setTimeout(r, 30)); });
    expect(screen.queryByRole("link", { name: "Shelf" })).toBeNull();
  });
});
