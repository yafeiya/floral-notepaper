import { groupNotesByCategory } from "./noteUtils";
import type { NoteMetadata } from "./types";

export interface SidebarOrder {
  folders: string[];
  notes: string[];
  regular: string[];
  pinned: string[];
}

export const defaultOrder: SidebarOrder = { folders: [], notes: [], regular: [], pinned: [] };

const ids = (list: unknown): string[] =>
  Array.isArray(list)
    ? [...new Set(list.filter((id): id is string => typeof id === "string"))]
    : [];

export function readSidebarOrder(key: string): SidebarOrder {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    const notes = ids(value?.notes);
    // V1 tracked promoted folder notes explicitly. Its root ranks also included ordinary
    // siblings, so using those ranks as pins would promote unrelated notes on upgrade.
    const oldPins = new Set(ids(value?.atRoot));
    const pinned = Array.isArray(value?.pinned)
      ? ids(value.pinned)
      : [...new Set([...notes.filter((id) => oldPins.has(id)), ...oldPins])];
    return { folders: ids(value?.folders), notes, regular: ids(value?.regular), pinned };
  } catch {
    return defaultOrder;
  }
}

export function toggleNotePin(order: SidebarOrder, id: string): SidebarOrder {
  return {
    ...order,
    pinned: order.pinned.includes(id)
      ? order.pinned.filter((pin) => pin !== id)
      : [id, ...order.pinned],
    regular: order.regular.filter((item) => item !== id),
  };
}

function byCreation(a: NoteMetadata, b: NoteMetadata) {
  const time = (note: NoteMetadata) => Date.parse(note.createdAt || note.updatedAt) || 0;
  return time(b) - time(a) || a.id.localeCompare(b.id);
}

// Keep newly created notes in their chronological slots even when older siblings
// were manually reordered. Only the explicitly ordered siblings exchange slots.
function orderedNotes(notes: NoteMetadata[], ranks: Map<string, number>) {
  const chronological = [...notes].sort(byCreation);
  const manual = chronological
    .filter((n) => ranks.has(n.id))
    .sort((a, b) => ranks.get(a.id)! - ranks.get(b.id)!);
  let i = 0;
  return chronological.map((note) => (ranks.has(note.id) ? manual[i++] : note));
}

export function sidebarGroups(notes: NoteMetadata[], folders: string[], order: SidebarOrder) {
  const rank = (ids: string[]) => new Map(ids.map((id, i) => [id, i]));
  const pins = rank(order.pinned);
  const folderRank = rank(order.folders);
  const noteRank = rank(order.notes);
  // Group before extracting pins so folders containing only pinned notes still exist.
  const groups = groupNotesByCategory(notes, folders);
  const foldersOnly = groups
    .filter((g) => g.category)
    .sort(
      (a, b) => (folderRank.get(a.category) ?? Infinity) - (folderRank.get(b.category) ?? Infinity),
    );
  const result = foldersOnly.map((g) => ({
    key: "folder/" + g.category,
    category: g.category,
    notes: orderedNotes(
      g.notes.filter((n) => !pins.has(n.id)),
      noteRank,
    ),
  }));
  const pinned = notes
    .filter((n) => pins.has(n.id))
    .sort((a, b) => pins.get(a.id)! - pins.get(b.id)!);
  if (pinned.length) result.push({ key: "pinned", category: "", notes: pinned });
  const regular = notes.filter((n) => !n.category && !pins.has(n.id));
  if (regular.length)
    result.push({ key: "", category: "", notes: orderedNotes(regular, rank(order.regular)) });
  return result;
}

// Replace only the order of the affected group. Keep the saved order in other folders.
export function placeItem(
  saved: string[],
  siblings: string[],
  id: string,
  target?: string,
  after = false,
) {
  if (id === target) return saved;
  const group = siblings.filter((item) => item !== id);
  const index = target === undefined ? 0 : group.indexOf(target);
  if (index < 0) return saved;
  group.splice(index + Number(after), 0, id);
  const inGroup = new Set(group);
  return [...saved.filter((item) => !inGroup.has(item)), ...group];
}
