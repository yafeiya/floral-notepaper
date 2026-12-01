import { useEffect, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";

export function NoteOutline({ preview }: { preview: RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation();
  const [headings, setHeadings] = useState<
    { element: HTMLElement; label: string; level: number }[]
  >([]);
  useEffect(() => {
    const container = preview.current;
    if (!container) return;
    function refresh() {
      const items = Array.from(
        container!.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"),
        (element) => {
          const copy = element.cloneNode(true) as HTMLElement;
          copy.querySelectorAll(".katex-html, annotation").forEach((node) => node.remove());
          for (const img of copy.querySelectorAll("img")) img.replaceWith(img.alt);
          return {
            element,
            label: copy.textContent?.trim() ?? "",
            level: Number(element.tagName.slice(1)),
          };
        },
      );
      setHeadings(items.filter((item) => item.label));
    }
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [preview]);

  return (
    <nav
      aria-label={t("noteMenu.outline")}
      className="absolute right-0 top-full z-40 mt-1 w-56 max-h-[50vh] overflow-y-auto rounded-lg border border-paper-deep/40 bg-cloud p-2 shadow-lg"
    >
      {headings.length === 0 && (
        <p className="p-2 text-xs text-ink-faint">{t("noteMenu.noHeadings")}</p>
      )}
      {headings.map(({ element, label, level }, index) => (
        <button
          key={index}
          className="block w-full rounded px-2 py-1 text-left text-xs text-ink-soft hover:bg-bamboo-mist"
          style={{ paddingInlineStart: 8 + (level - 1) * 12 }}
          onClick={() => element.scrollIntoView({ block: "start" })}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
