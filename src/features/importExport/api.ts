import { t, type TFunction } from "i18next";
import { invoke } from "@tauri-apps/api/core";
import { documentImages } from "../images/documentFolder";
import { open, save } from "@tauri-apps/plugin-dialog";
import type { Note } from "../notes/types";

const markdownFilters = [{ name: "Markdown", extensions: ["md"] }];

interface ExportableNote {
  id: string;
  title: string;
}

export async function importMarkdownNote(category = ""): Promise<Note | null> {
  const path = await open({
    multiple: false,
    directory: false,
    filters: markdownFilters,
  });

  if (typeof path !== "string") {
    return null;
  }

  return invoke("notes_import_markdown", { path, category });
}

export async function exportMarkdownNote(note: ExportableNote): Promise<boolean> {
  const path = await save({
    defaultPath: markdownFileName(note.title),
    filters: markdownFilters,
  });

  if (typeof path !== "string") {
    return false;
  }

  await invoke("notes_export_markdown", { id: note.id, path });
  return true;
}

export async function exportMarkdownPDF(
  note: ExportableNote,
  renderPdf?: (path: string) => Promise<void>,
): Promise<boolean> {
  const path = await save({
    defaultPath: pdfFileName(note.title),
    filters: [{ name: "PDF", extensions: ["pdf"] }],
  });

  if (typeof path !== "string") {
    return false;
  }

  const admonitionLabels = {
    note: t("markdown.alert.note"),
    tip: t("markdown.alert.tip"),
    important: t("markdown.alert.important"),
    warning: t("markdown.alert.warning"),
    caution: t("markdown.alert.caution"),
  };

  if (renderPdf) {
    await renderPdf(path);
  } else {
    await invoke("notes_export_pdf", { id: note.id, path, admonitionLabels });
  }

  return true;
}

export async function exportDocxNote(
  note: ExportableNote,
  imageBaseDir?: string,
): Promise<boolean> {
  const path = await save({
    defaultPath: markdownFileName(note.title).replace(/\.md$/, ".docx"),
    filters: [{ name: "Word Document", extensions: ["docx"] }],
  });
  if (typeof path !== "string") return false;

  const [{ markdownToDocx }, savedNote] = await Promise.all([
    import("./docx"),
    invoke<Note>("notes_get", { id: note.id }),
  ]);
  const bytes = await markdownToDocx(savedNote.content, savedNote.title, imageBaseDir, documentImages(note.id, savedNote.imageSourceDir));
  await invoke("notes_export_docx", bytes, {
    headers: { "x-export-path": encodeURIComponent(path) },
  });
  return true;
}

function markdownFileName(title: string, translate: TFunction = t): string {
  const safeTitle =
    safeFileStem(title) || translate("common.untitledNote", { defaultValue: "无标题笔记" });
  return `${safeTitle}.md`;
}

function pdfFileName(title: string, translate: TFunction = t): string {
  const safeTitle =
    safeFileStem(title) || translate("common.untitledNote", { defaultValue: "无标题笔记" });
  return `${safeTitle}.pdf`;
}

function safeFileStem(value: string): string {
  const sanitized = Array.from(value.trim(), (char) => {
    const code = char.codePointAt(0) ?? 0;

    if ('<>:"/\\|?*'.includes(char) || code < 0x20) {
      return "_";
    }

    return char;
  }).join("");

  const normalized = sanitized
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return Array.from(normalized).slice(0, 80).join("");
}
