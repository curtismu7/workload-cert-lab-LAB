// The Real-or-mock modal says MOCK and what is simulated. This lab is mock-only (the server answers 409 to Real), so the modal is fixed to MOCK.
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App, { MODE_LINES } from "./App.jsx";

// React Flow fits the view on a short timer; let it finish before the page is torn down.
afterEach(async () => { await act(async () => { await new Promise((r) => setTimeout(r, 120)); }); cleanup(); vi.restoreAllMocks(); });

const serve = (info) => {
  globalThis.fetch = vi.fn(async (url) => ({
    ok: true, status: 200,
    json: async () => (url === "/api/info" ? info : url === "/api/health" ? { status: "ok", catalogId: "x" } : url === "/api/root" ? { rootSubject: "CN=root", rootFingerprint: "ab".repeat(32) } : {}),
  }));
};

describe("Real-or-mock modal", () => {
  it("opens on MOCK with the lab's facts (mocks inside this container, real X.509 via the openssl command, no outbound calls) and Got it closes it", async () => {
    serve({ source: "mock", realAvailable: false });
    render(<App />);
    const modal = await screen.findByTestId("mode-modal");
    expect(modal).toHaveAttribute("data-mode", "mock");
    expect(modal.textContent).toMatch(/^MOCK/);
    expect(modal).toHaveTextContent(/mocks run inside this container/);
    expect(modal).toHaveTextContent(/real X\.509 built with the openssl command/);
    expect(modal).toHaveTextContent(/The server makes no outbound calls/);
    fireEvent.click(screen.getByTestId("mode-modal-ok"));
    expect(screen.queryByTestId("mode-modal")).not.toBeInTheDocument();
  });

  it("is MOCK from the first paint, before /api/info answers, and stays MOCK after (the lab has no Real)", async () => {
    let release;
    const gate = new Promise((r) => { release = r; });
    globalThis.fetch = vi.fn(async (url) => { if (url === "/api/info") await gate; return { ok: true, status: 200, json: async () => ({ source: "mock", realAvailable: false }) }; });
    render(<App />);
    expect(screen.getByTestId("mode-modal")).toHaveAttribute("data-mode", "mock");
    await act(async () => { release(); });
    expect(screen.getByTestId("mode-modal")).toHaveAttribute("data-mode", "mock");
  });

  it("the lines say what is true: mock keeps the lab's facts, and the unreachable real slot never claims a real mode", () => {
    expect(MODE_LINES.mock).toMatch(/mocks run inside this container/);
    expect(MODE_LINES.real).toMatch(/no real mode/);
  });

  it("no simulation banner is rendered: no .banner element and no 'Simulation:' paragraph", async () => {
    serve({ source: "mock", realAvailable: false });
    const { container } = render(<App />);
    await screen.findByTestId("mode-modal");
    expect(container.querySelector(".banner")).toBeNull();
    expect(document.body.textContent).not.toMatch(/Simulation: the CA/);
    expect(document.body.textContent).not.toMatch(/Mode: mock\./);
  });

  it("the footer still says mock only after the modal is dismissed", async () => {
    serve({ source: "mock", realAvailable: false });
    render(<App />);
    fireEvent.click(await screen.findByTestId("mode-modal-ok"));
    expect(document.querySelector("footer")).toHaveTextContent(/mock only/);
  });
});
