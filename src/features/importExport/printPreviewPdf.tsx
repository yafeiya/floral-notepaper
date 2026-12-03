import { invoke } from "@tauri-apps/api/core";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import type { DocumentImages } from "../images/documentFolder";

interface PrintPreviewOptions {
  content: string;
  pageSize: string;
  fontFamily: string;
  fontSize: number;
  renderHtml: boolean;
  imageBaseDir?: string;
  documentImages?: DocumentImages;
}

async function waitForImages(host: HTMLElement): Promise<void> {
  await Promise.all(
    Array.from(host.querySelectorAll("img")).map(
      (image) =>
        new Promise<void>((resolve) => {
          if (image.complete) {
            resolve();
            return;
          }
          const done = () => {
            window.clearTimeout(timeout);
            image.removeEventListener("load", done);
            image.removeEventListener("error", done);
            resolve();
          };
          image.addEventListener("load", done, { once: true });
          image.addEventListener("error", done, { once: true });
          const timeout = window.setTimeout(done, 15000);
        }),
    ),
  );
}

export function waitForDiagrams(host: HTMLElement): Promise<void> {
  const pending = () => host.querySelector("[data-mermaid-pending],[data-image-pending]");
  if (!pending()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const observer = new MutationObserver(() => {
      if (pending()) return;
      window.clearTimeout(timeout);
      observer.disconnect();
      resolve();
    });
    observer.observe(host, {
      attributes: true, attributeFilter: ["data-mermaid-pending","data-image-pending"], childList: true, subtree: true,
    });
    const timeout = window.setTimeout(() => {
      observer.disconnect();
      reject(new Error("Timed out waiting for images or Mermaid diagrams"));
    }, 60000);
  });
}

function fitDisplayMathToPage(host: HTMLElement): void {
  const availableWidth = host.clientWidth;
  if (availableWidth <= 0) return;

  for (const formula of host.querySelectorAll<HTMLElement>(".katex-display > .katex")) {
    const renderedWidth = formula.scrollWidth;
    if (renderedWidth <= availableWidth) continue;
    const fontSize = Number.parseFloat(window.getComputedStyle(formula).fontSize);
    if (Number.isFinite(fontSize)) {
      formula.style.fontSize = `${fontSize * (availableWidth / renderedWidth) * 0.98}px`;
    }
  }
}

export async function printPreviewPdf(path: string, options: PrintPreviewOptions): Promise<void> {
  const { MarkdownPreview } = await import("../markdown/MarkdownPreview");
  const host = document.createElement("div");
  host.id = "pdf-print-root";
  host.style.fontFamily = options.fontFamily;
  document.body.append(host);
  const root = createRoot(host);

  try {
    flushSync(() => {
      root.render(
        <MarkdownPreview
          content={options.content}
          fontSize={options.fontSize}
          renderHtml={options.renderHtml}
          imageBaseDir={options.imageBaseDir}
          documentImages={options.documentImages}
          eagerImages
        />,
      );
    });
    await waitForDiagrams(host);
    await waitForImages(host);
    const missing = Array.from(host.querySelectorAll<HTMLImageElement>("img[data-document-image]")).find(img => !img.naturalWidth);
    if (missing) throw new Error("Image unavailable: " + missing.dataset.documentImage);
    await document.fonts.ready;
    fitDisplayMathToPage(host);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await invoke("webview_export_pdf", { path, pageSize: options.pageSize });
  } finally {
    root.unmount();
    host.remove();
  }
}
