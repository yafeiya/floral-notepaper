export interface ScrollSyncMap {
  source: number[];
  target: number[];
}

const MIRROR_STYLE_PROPERTIES = [
  "font",
  "fontSize",
  "fontFamily",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "wordSpacing",
  "wordBreak",
  "overflowWrap",
  "wordWrap",
  "tabSize",
  "padding",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "border",
  "borderTop",
  "borderRight",
  "borderBottom",
  "borderLeft",
] as const;

const MIRROR_BUILD_YIELD_INTERVAL = 500;
const MARKER_MEASURE_YIELD_INTERVAL = 64;

function yieldToPendingWork(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createTextareaMirror(sourceTextarea: HTMLTextAreaElement) {
  const style = getComputedStyle(sourceTextarea);
  const paddingTop = parseFloat(style.paddingTop) || 0;
  const measure = document.createElement("div");
  const width =
    style.width && style.width !== "auto" ? style.width : `${sourceTextarea.clientWidth}px`;

  measure.style.cssText = `
    position: fixed; top: -9999px; left: -9999px; visibility: hidden;
    width: ${width};
    height: auto;
    margin: 0;
    box-sizing: ${style.boxSizing};
    white-space: pre-wrap;
    overflow: hidden;
    pointer-events: none;
    contain: layout style;
    ${MIRROR_STYLE_PROPERTIES.map((property) => {
      const cssName = property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      return `${cssName}: ${style[property]};`;
    }).join("\n    ")}
  `;
  return { measure, paddingTop, style };
}

function createLineMarker() {
  const marker = document.createElement("span");
  marker.style.cssText =
    "display: inline-block; width: 0; height: 0; overflow: hidden; line-height: 0; font-size: 0; vertical-align: top;";
  return marker;
}

function createPreciseTextareaMirror(textarea: HTMLTextAreaElement) {
  const { measure, paddingTop, style } = createTextareaMirror(textarea);
  const borderBox = style.boxSizing === "border-box";
  const left = borderBox ? style.borderLeftWidth : style.paddingLeft;
  const right = borderBox ? style.borderRightWidth : style.paddingRight;
  const inlineEdges = (parseFloat(left) || 0) + (parseFloat(right) || 0);
  measure.style.width = `${textarea.clientWidth + (borderBox ? inlineEdges : -inlineEdges)}px`;
  return { measure, paddingTop };
}

export function measureTextareaLine(textarea: HTMLTextAreaElement, offset: number): number {
  const { measure, paddingTop } = createPreciseTextareaMirror(textarea);
  const source = textarea.value;
  const lineStart = offset > 0 ? source.lastIndexOf("\n", offset - 1) + 1 : 0;
  const marker = createLineMarker();
  measure.append(source.slice(0, lineStart), marker);
  document.body.appendChild(measure);
  const top = Math.max(0, marker.offsetTop - paddingTop);
  measure.remove();
  return top;
}

function withTextareaPosition<T>(
  textarea: HTMLTextAreaElement,
  read: (length: number, topAt: (offset: number) => number) => T,
): T {
  const { measure } = createPreciseTextareaMirror(textarea);
  const text = document.createTextNode(textarea.value + "\u200b");
  measure.appendChild(text);
  document.body.appendChild(measure);
  const range = document.createRange();
  const topAt = (offset: number) => {
    range.setStart(text, offset);
    range.setEnd(text, offset + 1);
    return range.getBoundingClientRect().top;
  };
  try {
    const top = topAt(0);
    return read(text.length - 1, (offset) => topAt(offset) - top);
  } finally {
    measure.remove();
  }
}

export function readEditorPosition(textarea: HTMLTextAreaElement): number {
  if (textarea.scrollTop < 1) return 0;
  return withTextareaPosition(textarea, (length, topAt) => {
    let low = 0;
    let high = length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (topAt(middle) < textarea.scrollTop - 1) low = middle + 1;
      else high = middle;
    }
    return low;
  });
}

export function restoreEditorPosition(textarea: HTMLTextAreaElement, offset: number) {
  if (offset === 0) {
    textarea.scrollTop = 0;
    return;
  }
  textarea.scrollTop = withTextareaPosition(textarea, (length, topAt) =>
    topAt(Math.min(offset, length)),
  );
}

/** 测量每个块在 textarea 中的 scrollTop 偏移量，支持 AbortSignal 取消。 */
export async function measureBlockOffsets(
  content: string,
  sourceTextarea: HTMLTextAreaElement,
  positions: readonly number[],
  signal?: AbortSignal,
): Promise<number[]> {
  if (!positions.length || signal?.aborted) return [];
  const { measure, paddingTop } = createPreciseTextareaMirror(sourceTextarea);
  const markers: HTMLElement[] = [];
  let previous = 0;
  for (const position of positions) {
    measure.appendChild(document.createTextNode(content.slice(previous, position)));
    const marker = createLineMarker();
    measure.appendChild(marker);
    markers.push(marker);
    previous = position;
    if (markers.length % MIRROR_BUILD_YIELD_INTERVAL === 0) {
      await yieldToPendingWork();
      if (signal?.aborted) return [];
    }
  }
  measure.appendChild(document.createTextNode(content.slice(previous)));
  if (signal?.aborted) return [];

  document.body.appendChild(measure);

  const offsets: number[] = [];
  try {
    for (let index = 0; index < markers.length; index++) {
      const marker = markers[index];
      if (signal?.aborted) break;
      offsets.push(Math.max(0, marker.offsetTop - paddingTop));
      if (signal?.aborted) break;

      if ((index + 1) % MARKER_MEASURE_YIELD_INTERVAL === 0) {
        await yieldToPendingWork();
      }
    }
  } finally {
    document.body.removeChild(measure);
  }

  return offsets;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Build a compact, monotonic mapping between two scrollable surfaces.
 * The first and last scroll positions are always paired so both panes
 * remain aligned at the document boundaries.
 */
export function createScrollSyncMap(
  sourceOffsets: number[],
  targetOffsets: number[],
  sourceMaxScroll: number,
  targetMaxScroll: number,
): ScrollSyncMap {
  const sourceMax = Math.max(0, sourceMaxScroll);
  const targetMax = Math.max(0, targetMaxScroll);
  const source = [0];
  const target = [0];
  const count = Math.min(sourceOffsets.length, targetOffsets.length);

  for (let index = 0; index < count; index++) {
    const rawSource = sourceOffsets[index];
    const rawTarget = targetOffsets[index];
    if (!Number.isFinite(rawSource) || !Number.isFinite(rawTarget)) continue;

    const nextSource = clamp(rawSource, 0, sourceMax);
    if (nextSource <= 0 || nextSource >= sourceMax) continue;

    const previousSource = source[source.length - 1];
    const nextTarget = Math.max(target[target.length - 1], clamp(rawTarget, 0, targetMax));
    if (nextSource <= previousSource) {
      if (nextSource === previousSource) target[target.length - 1] = nextTarget;
      continue;
    }

    source.push(nextSource);
    target.push(nextTarget);
  }

  if (sourceMax > 0) {
    source.push(sourceMax);
    target.push(targetMax);
  }

  return { source, target };
}

/** Map a scroll position through precomputed anchors using linear interpolation. */
export function interpolateScrollOffset(map: ScrollSyncMap, scrollTop: number): number {
  const { source, target } = map;
  if (source.length < 2) return 0;

  const maxSource = source[source.length - 1];
  const position = clamp(scrollTop, 0, maxSource);
  if (position <= 0) return 0;
  if (position >= maxSource) return target[target.length - 1];

  let low = 0;
  let high = source.length - 1;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (source[middle] <= position) low = middle;
    else high = middle;
  }

  const sourceRange = source[high] - source[low];
  if (sourceRange <= 0) return target[high];
  const progress = (position - source[low]) / sourceRange;
  return target[low] + (target[high] - target[low]) * progress;
}
