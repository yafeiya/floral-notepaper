import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("preview-image-size", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("preview-image-size", listener);
  };
}

function storedWidth(key: string) {
  const value = Number(localStorage.getItem(key));
  return Number.isInteger(value) && value >= 10 && value <= 100 ? value : 50;
}

export function PreviewFigure({
  documentId,
  src,
  caption,
  editable,
  children,
}: {
  documentId?: string;
  src?: string;
  caption?: string;
  editable: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const key = "preview-image-width:" + JSON.stringify([documentId, src]);
  const [temporaryWidth, setTemporaryWidth] = useState(50);
  const width = useSyncExternalStore(
    subscribe,
    () => (documentId ? storedWidth(key) : temporaryWidth),
    () => 50,
  );
  const change = (width: number) => {
    if (!documentId) {
      setTemporaryWidth(width);
      return;
    }
    localStorage.setItem(key, String(width));
    window.dispatchEvent(new Event("preview-image-size"));
  };
  return (
    <span className="preview-figure" style={{ width: width + "%" }}>
      {children}
      {caption && <span className="preview-figure-caption">{caption}</span>}
      {editable && (
        <label
          className="preview-figure-size"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={width}
            aria-valuetext={width + "%"}
            aria-label={t("imageFolder.width")}
            title={t("imageFolder.width")}
            onChange={(e) => change(Number(e.target.value))}
          />
          <span aria-hidden="true" data-width={width + "%"} />
        </label>
      )}
    </span>
  );
}
