// @vitest-environment jsdom
import { expect, test } from "vitest";
import {
  defaultOrder,
  placeItem,
  readSidebarOrder,
  sidebarGroups,
  toggleNotePin,
} from "./sidebarOrder";
import type { NoteMetadata } from "./types";

function note(id: string, day: number, category = "", edited = day): NoteMetadata {
  const date = (d: number) => new Date(Date.UTC(2026, 11, d)).toISOString();
  return {
    id,
    title: id,
    fileName: id + ".md",
    category,
    createdAt: date(day),
    updatedAt: date(edited),
    wordCount: 0,
    preview: "",
  };
}

test("new notes lead the ordinary list after manual ordering and edits, including on reload", () => {
  const old = [note("one", 1, "", 12), note("two", 2), note("three", 3)];
  const manual = placeItem([], ["three", "two", "one"], "one", "three");
  const order = toggleNotePin({ ...defaultOrder, regular: manual }, "two");
  localStorage.setItem("library", JSON.stringify(order));
  const groups = sidebarGroups(
    [...old, note("new", 6), note("newest", 7)],
    ["Work"],
    readSidebarOrder("library"),
  );
  expect(groups.map((g) => g.key)).toEqual(["folder/Work", "pinned", ""]);
  expect(groups[1].notes.map((n) => n.id)).toEqual(["two"]);
  expect(groups[2].notes.map((n) => n.id)).toEqual(["newest", "new", "one", "three"]);
});

test("pins are unique, independently ordered and return to their category on unpin", () => {
  const notes = [note("a", 3), note("b", 1, "pinned"), note("c", 2)];
  let order = toggleNotePin(toggleNotePin(defaultOrder, "a"), "b");
  expect(sidebarGroups(notes, [], order).map((g) => g.key)).toEqual([
    "folder/pinned",
    "pinned",
    "",
  ]);
  order = { ...order, pinned: placeItem(order.pinned, order.pinned, "a", "b") };
  expect(order.pinned).toEqual(["a", "b"]);
  order = toggleNotePin(order, "b");
  expect(sidebarGroups(notes, [], order)[0].notes.map((n) => n.id)).toEqual(["b"]);
  order = toggleNotePin(order, "a");
  expect(sidebarGroups(notes, [], order).map((g) => g.key)).toEqual(["folder/pinned", ""]);
});

test("migrates only identifiable legacy pins and sorts ordinary notes by creation", () => {
  localStorage.setItem(
    "legacy",
    JSON.stringify({
      folders: ["Work"],
      notes: ["old", "pin2", "new", "pin1"],
      atRoot: ["pin1", "pin2"],
    }),
  );
  const order = readSidebarOrder("legacy");
  expect(order.pinned).toEqual(["pin2", "pin1"]);
  const notes = [
    note("old", 1, "", 10),
    note("new", 7),
    note("pin1", 2, "Work"),
    note("pin2", 3, "Work"),
  ];
  const groups = sidebarGroups(notes, ["Work"], order);
  expect(groups[2].notes.map((n) => n.id)).toEqual(["new", "old"]);
  expect(readSidebarOrder("absent")).toEqual(defaultOrder);
  localStorage.setItem("bad", "{");
  expect(readSidebarOrder("bad")).toEqual(defaultOrder);
});
