import { useEffect, useRef } from "react";

export type SidebarItem = { kind: "note" | "folder"; id: string; group: string };
type Row = { item: SidebarItem; element: HTMLElement };

function findRow(list: HTMLElement, element: Element | null): Row | undefined {
  const row = element?.closest<HTMLElement>("[data-sidebar-kind]");
  if (!row || !list.contains(row)) return;
  const { sidebarKind, sidebarId, sidebarGroup } = row.dataset;
  if (!sidebarId || (sidebarKind !== "note" && sidebarKind !== "folder")) return;
  return { item: { kind: sidebarKind, id: sidebarId, group: sidebarGroup ?? "" }, element: row };
}

export function useSidebarDrag(
  onDrop: (source: SidebarItem, target: SidebarItem, after: boolean) => void,
) {
  const ref = useRef<HTMLDivElement>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  }, [onDrop]);

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    let source: Row | undefined, target: Row | undefined;
    let pointerId = -1,
      x = 0,
      y = 0,
      after = false,
      active = false,
      suppressClick = false;
    let timer = 0,
      frame = 0,
      restoreDraggable = false;
    const clear = () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      source?.element.removeAttribute("data-sidebar-dragging");
      if (source && restoreDraggable) source.element.draggable = true;
      restoreDraggable = false;
      target?.element.removeAttribute("data-sidebar-drop");
      source = target = undefined;
      active = false;
      if (list.hasPointerCapture(pointerId)) list.releasePointerCapture(pointerId);
      pointerId = -1;
    };
    const locate = () => {
      target?.element.removeAttribute("data-sidebar-drop");
      target = findRow(list, document.elementFromPoint(x, y));
      if (
        !source ||
        !target ||
        source.element === target.element ||
        (source.item.kind === "folder" && target.item.kind !== "folder") ||
        (source.item.kind === "note" &&
          target.item.kind === "note" &&
          source.item.group !== target.item.group)
      ) {
        target = undefined;
        return;
      }
      const rect = target.element.getBoundingClientRect();
      after = y > rect.top + rect.height / 2;
      target.element.dataset.sidebarDrop =
        source.item.kind !== target.item.kind ? "inside" : after ? "after" : "before";
    };
    const scroll = () => {
      const rect = list.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        const edge = Math.min(36, rect.height / 4);
        const step = Math.max(0, y - rect.bottom + edge) - Math.max(0, rect.top + edge - y);
        if (step) {
          list.scrollTop += step / 3;
          locate();
        }
      }
      frame = requestAnimationFrame(scroll);
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || !(e.target instanceof Element)) return;
      suppressClick = false;
      clear();
      if (e.target.closest("input,button,textarea")) return;
      source = findRow(list, e.target);
      if (!source) return;
      pointerId = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      timer = window.setTimeout(() => {
        if (!source?.element.isConnected) {
          clear();
          return;
        }
        active = suppressClick = true;
        restoreDraggable = source.element.draggable;
        if (restoreDraggable) source.element.draggable = false;
        source.element.dataset.sidebarDragging = "";
        list.setPointerCapture(pointerId);
        frame = requestAnimationFrame(scroll);
      }, 300);
    };
    const move = (e: PointerEvent) => {
      if (!source || pointerId !== e.pointerId) return;
      if (!active) {
        if (Math.hypot(e.clientX - x, e.clientY - y) > 6) clear();
        return;
      }
      e.preventDefault();
      x = e.clientX;
      y = e.clientY;
      locate();
    };
    const up = (e: PointerEvent) => {
      if (!source || pointerId !== e.pointerId) return;
      if (active) {
        x = e.clientX;
        y = e.clientY;
        locate();
        if (target) drop.current(source.item, target.item, after);
      }
      clear();
    };
    const dragStart = (e: DragEvent) => {
      if (active) e.preventDefault();
      else clear();
    };
    const click = (e: MouseEvent) => {
      if (suppressClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
      suppressClick = false;
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") clear();
    };
    const controller = new AbortController();
    const options = { signal: controller.signal };
    list.addEventListener("pointerdown", down, options);
    // A quick swipe should still scroll. Once the hold activates, keep the touch
    // sequence in the list instead of letting the WebView pan or open its menu.
    list.addEventListener(
      "touchmove",
      (e) => {
        if (active && e.cancelable) e.preventDefault();
      },
      { ...options, passive: false },
    );
    list.addEventListener(
      "contextmenu",
      (e) => {
        if (active) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { ...options, capture: true },
    );
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", up, options);
    window.addEventListener("pointercancel", clear, options);
    list.addEventListener(
      "lostpointercapture",
      (e) => {
        if (e.target === list && e.pointerId === pointerId) clear();
      },
      options,
    );
    list.addEventListener("dragstart", dragStart, options);
    list.addEventListener("click", click, { ...options, capture: true });
    window.addEventListener("blur", clear, options);
    window.addEventListener("keydown", key, options);
    return () => {
      controller.abort();
      clear();
    };
  }, []);
  return ref;
}
