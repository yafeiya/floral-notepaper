import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { open } from "@tauri-apps/plugin-dialog";
import { getErrorMessage } from "../notes/api";
import { setDocumentImageFolder, type DocumentImages } from "./documentFolder";

export function ImageFolderMenu({
  doc,
  onError,
}: {
  doc: DocumentImages;
  onError: (message: string) => void;
}) {
  const { t } = useTranslation();
  const menu = useRef<HTMLDetailsElement>(null);
  async function change(reset: boolean) {
    if (menu.current) menu.current.open = false;
    try {
      if (reset) return setDocumentImageFolder(doc.id, null);
      const folder = await open({
        directory: true,
        multiple: false,
        defaultPath: doc.folder || doc.sourceDir,
        title: t("imageFolder.choose"),
      });
      if (typeof folder === "string") setDocumentImageFolder(doc.id, folder);
    } catch (error) {
      onError(getErrorMessage(error));
    }
  }
  return (
    <details
      ref={menu}
      className="relative text-xs text-ink-soft"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) e.currentTarget.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary className="cursor-pointer select-none rounded px-2 py-1 hover:bg-paper-warm">
        {t("imageFolder.label")}
      </summary>
      <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-paper-deep bg-paper p-2 shadow-lg">
        <p className="break-all px-2 py-1">
          {doc.folder || doc.sourceDir || t("imageFolder.default")}
        </p>
        <button
          type="button"
          className="block w-full rounded px-2 py-1 text-left hover:bg-paper-warm"
          onClick={() => void change(false)}
        >
          {t("imageFolder.choose")}
        </button>
        {doc.folder && (
          <button
            type="button"
            className="block w-full rounded px-2 py-1 text-left hover:bg-paper-warm"
            onClick={() => void change(true)}
          >
            {t("imageFolder.reset")}
          </button>
        )}
      </div>
    </details>
  );
}
