import { useMemo, useSyncExternalStore } from "react";

export interface DocumentImages {
  id: string;
  sourceDir?: string;
  folder?: string;
}

const keyFor = (id: string) => "document-image-folder:" + id;
export function documentImages(id: string, sourceDir?: string): DocumentImages {
  return {
    id,
    sourceDir,
    folder:
      typeof localStorage !== "undefined"
        ? localStorage.getItem(keyFor(id)) || undefined
        : undefined,
  };
}

export function setDocumentImageFolder(id: string, folder: string | null) {
  if (folder) localStorage.setItem(keyFor(id), folder);
  else localStorage.removeItem(keyFor(id));
  window.dispatchEvent(new Event("document-image-folder-changed"));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("document-image-folder-changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("document-image-folder-changed", callback);
  };
}

export function useDocumentImages(id?: string | null, sourceDir?: string) {
  const folder = useSyncExternalStore(
    subscribe,
    () => (id ? localStorage.getItem(keyFor(id)) : null),
    () => null,
  );
  return useMemo(
    () => (id ? { id, sourceDir, folder: folder ?? undefined } : undefined),
    [id, sourceDir, folder],
  );
}
