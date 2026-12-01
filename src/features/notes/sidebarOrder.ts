import { groupNotesByCategory } from "./noteUtils";
import type { NoteMetadata } from "./types";

export interface SidebarOrder {
  folders: string[];
  notes: string[];
  atRoot: string[];
}

export const defaultOrder: SidebarOrder = { folders: [], notes: [], atRoot: [] };

export function readSidebarOrder(key: string): SidebarOrder {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "null");
    const ids = (list: unknown): string[] =>
      Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : [];
    return { folders: ids(value?.folders), notes: ids(value?.notes), atRoot: ids(value?.atRoot) };
  } catch {
    return defaultOrder;
  }
}

export function sidebarGroups(notes: NoteMetadata[], folders: string[], order: SidebarOrder) {
  const atRoot = new Set(order.atRoot);
  // The root placement changes only the sidebar. The note keeps its stored category.
  const projected = notes.map((note) =>
    note.category && atRoot.has(note.id) ? { ...note, category: "" } : note,
  );
  const groups = groupNotesByCategory(projected, folders);
  const ranks = (ids: string[]) => new Map(ids.map((id, index) => [id, index]));
  const folderRank = ranks(order.folders);
  const noteRank = ranks(order.notes);
  const last = Number.MAX_SAFE_INTEGER;
  for (const group of groups) {
    group.notes.sort((a, b) => (noteRank.get(a.id) ?? last) - (noteRank.get(b.id) ?? last));
  }
  return groups.sort((a, b) => {
    if (!a.category || !b.category) return Number(!!b.category) - Number(!!a.category);
    return (folderRank.get(a.category) ?? last) - (folderRank.get(b.category) ?? last);
  });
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
