// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { waitForDiagrams } from "./printPreviewPdf";

afterEach(() => vi.useRealTimers());

test("printing waits for every diagram to settle and releases its timeout", async () => {
  vi.useFakeTimers();
  const host = document.createElement("div");
  host.innerHTML = "<div data-mermaid-pending></div><div data-mermaid-pending></div>";
  const ready = vi.fn();
  const waiting = waitForDiagrams(host).then(ready);
  host.firstElementChild!.remove();
  await Promise.resolve();
  expect(ready).not.toHaveBeenCalled();
  host.lastElementChild!.removeAttribute("data-mermaid-pending");
  await waiting;
  expect(vi.getTimerCount()).toBe(0);
});

test("a stuck diagram fails the export and releases the timeout", async () => {
  vi.useFakeTimers();
  const host = document.createElement("div");
  host.innerHTML = "<div data-mermaid-pending></div>";
  const result = expect(waitForDiagrams(host)).rejects.toThrow("Mermaid");
  await vi.advanceTimersByTimeAsync(60000);
  await result;
  expect(vi.getTimerCount()).toBe(0);
});
