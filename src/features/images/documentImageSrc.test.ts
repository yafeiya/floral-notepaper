// @vitest-environment jsdom
import { expect, test, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { documentImageRequest, exportImageSrc } from "./documentImageSrc";
import { documentImages, setDocumentImageFolder } from "./documentFolder";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
  convertFileSrc: (path: string) => "asset://" + path,
}));

test("two documents resolve the same link independently, including after reset", () => {
  const link = "figures/%E5%9B%BE%201.png";
  setDocumentImageFolder("a", "D:/paper-A/figures");
  expect(documentImageRequest(link, documentImages("a", "D:/old"))).toEqual({
    base: "D:/paper-A/figures",
    relative: "figures/图 1.png",
    directFolder: true,
  });
  expect(documentImageRequest(link, documentImages("b", "D:/paper-B"))?.base).toBe("D:/paper-B");
  setDocumentImageFolder("a", null);
  expect(documentImageRequest(link, documentImages("a", "D:/old"))?.base).toBe("D:/old");
});

test("preserves managed uploads and remote URLs when a custom folder is configured", async () => {
  const doc = { id: "a", folder: "D:/figures" };
  expect(await exportImageSrc("images/a/uuid.png", "C:/notes", doc)).toBe(
    "asset://C:/notes/images/a/uuid.png",
  );
  expect(await exportImageSrc("https://example.org/a.png", "C:/notes", doc)).toBe(
    "https://example.org/a.png",
  );
  expect(invoke).not.toHaveBeenCalled();
});

test("prefers project images and falls back to the library for legacy links", async () => {
  vi.mocked(invoke)
    .mockResolvedValueOnce("D:/paper/images/a.png")
    .mockRejectedValueOnce("not found");
  const doc = { id: "a", sourceDir: "D:/paper" };
  expect(await exportImageSrc("images/a.png", "C:/notes", doc)).toBe(
    "asset://D:/paper/images/a.png",
  );
  expect(await exportImageSrc("images/a.png", "C:/notes", doc)).toBe(
    "asset://C:/notes/images/a.png",
  );
});
