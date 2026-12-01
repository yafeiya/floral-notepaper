import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { restoreEditorPosition } from "../markdown/scrollSync";

export function literalHits(text: string, query: string) {
  if (!query) return [];
  const pattern = new RegExp(query.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&"), "giu");
  return Array.from(text.matchAll(pattern), (m) => ({
    start: m.index!,
    end: m.index! + m[0].length,
  }));
}

export function highlightText(text: string, query: string) {
  let end = 0;
  const parts = literalHits(text, query).flatMap((hit) => {
    const prefix = text.slice(end, hit.start);
    end = hit.end;
    return [
      prefix,
      <mark className="search-snippet-hit" key={hit.start}>
        {text.slice(hit.start, end)}
      </mark>,
    ];
  });
  return [...parts, text.slice(end)];
}

function previewMatches(container: HTMLElement, query: string) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const groups: Text[][] = [];
  let lastBlock: Element | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent || parent.closest("button,.katex-mathml,script,style")) continue;
    const block = parent.closest("p,li,pre,h1,h2,h3,h4,h5,h6,th,td,div,blockquote");
    if (!groups.length || block !== lastBlock) groups.push([]);
    groups[groups.length - 1].push(node);
    lastBlock = block;
  }
  return groups.flatMap((nodes) => {
    let index = 0,
      offset = 0;
    return literalHits(nodes.map((n) => n.data).join(""), query).map((hit) => {
      while (index < nodes.length - 1 && offset + nodes[index].length <= hit.start) {
        offset += nodes[index++].length;
      }
      const range = document.createRange();
      range.setStart(nodes[index], hit.start - offset);
      while (offset + nodes[index].length < hit.end) offset += nodes[index++].length;
      range.setEnd(nodes[index], hit.end - offset);
      return range;
    });
  });
}

interface Props {
  query: string;
  content: string;
  editorMode: boolean;
  editor: RefObject<HTMLTextAreaElement | null>;
  preview: RefObject<HTMLDivElement | null>;
  nextButton: RefObject<HTMLButtonElement | null>;
}

export function SearchMatches({ query, content, editorMode, preview, editor, nextButton }: Props) {
  const { t } = useTranslation();
  const [ranges, setRanges] = useState<Range[]>([]);
  const [index, setIndex] = useState(0);
  const explicit = useRef(false);
  const hits = useMemo(
    () => (editorMode ? literalHits(content, query) : []),
    [editorMode, content, query],
  );
  const count = editorMode ? hits.length : ranges.length;
  const active = count ? index % count : 0;

  useEffect(() => {
    const container = preview.current;
    if (editorMode || !container) return;
    const refresh = () => {
      const matches = previewMatches(container, query);
      setRanges(matches);
      if (typeof Highlight !== "undefined") {
        const all = new Highlight();
        for (const range of matches) all.add(range);
        CSS.highlights.set("note-search", all);
      }
    };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (typeof Highlight !== "undefined") CSS.highlights.delete("note-search");
    };
  }, [editorMode, query, preview]);

  useEffect(() => {
    if (editorMode) {
      const field = editor.current;
      const hit = hits[active];
      if (field && hit && (explicit.current || document.activeElement !== field)) {
        field.setSelectionRange(hit.start, hit.end);
        restoreEditorPosition(field, hit.start);
        if (explicit.current && !(document.activeElement instanceof HTMLInputElement)) {
          field.focus({ preventScroll: true });
        }
      }
    } else {
      const range = ranges[active];
      const container = preview.current;
      if (range && container) {
        if (typeof Highlight !== "undefined")
          CSS.highlights.set("note-search-current", new Highlight(range));
        else if (explicit.current) {
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
        const top = range.getBoundingClientRect().top - container.getBoundingClientRect().top;
        container.scrollTop += top - container.clientHeight / 3;
      }
    }
    explicit.current = false;
    return () => {
      if (typeof Highlight !== "undefined") CSS.highlights.delete("note-search-current");
    };
  }, [active, index, editorMode, editor, preview, hits, ranges]);

  return (
    <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-ink-faint">
      <span aria-live="polite">
        {t("main.sidebar.matchCount", { current: count ? active + 1 : 0, total: count })}
      </span>
      <button
        ref={nextButton}
        disabled={!count}
        onClick={() => {
          explicit.current = true;
          setIndex((i) => i + 1);
        }}
        className="rounded px-1.5 text-bamboo hover:bg-bamboo-mist disabled:opacity-40"
      >
        {t("main.sidebar.nextMatch")}
      </button>
    </div>
  );
}
