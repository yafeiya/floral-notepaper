// @vitest-environment jsdom
import { createRoot } from "react-dom/client";
import { act } from "react";
import { expect, test } from "vitest";
import { MarkdownPreview } from "../markdown/MarkdownPreview";

test("image descriptions become captions and sizes persist per image and document in print", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = document.createElement("div");
  const root = createRoot(host);
  const content = "![图2-1 稳态球谐降阶与分页策略](one.png)\n\n![](two.png)";
  const render = (id: string, print = false) =>
    act(async () =>
      root.render(
        <MarkdownPreview content={content} documentImages={{ id }} eagerImages={print} />,
      ),
    );
  try {
    await render("A");
    expect(host.querySelectorAll(".preview-figure-caption")).toHaveLength(1);
    expect(host.querySelector(".preview-figure-caption")?.textContent).toBe(
      "图2-1 稳态球谐降阶与分页策略",
    );
    const widths = () =>
      [...host.querySelectorAll<HTMLElement>(".preview-figure")].map((el) => el.style.width);
    const input = host.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "85");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(widths()).toEqual(["85%", "50%"]);
    await render("B");
    expect(widths()).toEqual(["50%", "50%"]);
    await render("A", true);
    expect(widths()).toEqual(["85%", "50%"]);
    expect(host.querySelector(".preview-figure-size")).toBeNull();
  } finally {
    await act(async () => root.unmount());
    localStorage.clear();
  }
});
