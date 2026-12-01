// @vitest-environment jsdom
import { expect, test } from "vitest";
import { defaultOrder, placeItem, readSidebarOrder, sidebarGroups } from "./sidebarOrder";

const notes = ["a", "b", "c", "d"].map((id, i) => ({
  id,
  title: id,
  fileName: id + ".md",
  category: i === 3 ? "Work" : "",
  updatedAt: String(i),
  createdAt: "",
  wordCount: 0,
  preview: "",
}));

test("pin moves a categorized note below the folders just once and it can then move down", () => {
  const order = {
    folders: ["Work", "Empty"],
    notes: placeItem([], ["c", "b", "a"], "d"),
    atRoot: ["d"],
  };
  const groups = sidebarGroups(notes, ["Empty", "Work"], order);
  expect(groups.map((g) => g.category)).toEqual(["Work", "Empty", ""]);
  expect(groups[0].notes).toHaveLength(0);
  expect(groups[2].notes.map((n) => n.id)).toEqual(["d", "c", "b", "a"]);
  expect(notes[3].category).toBe("Work");
  expect(placeItem(order.notes, order.notes, "d", "b", true)).toEqual(["c", "b", "d", "a"]);
});

test("reorders only the affected group, retaining hidden siblings and other group ranks", () => {
  expect(placeItem(["outside", "c", "b", "a"], ["c", "b", "a"], "a", "c")).toEqual([
    "outside",
    "a",
    "c",
    "b",
  ]);
  expect(
    sidebarGroups(notes, [], defaultOrder)
      .find((group) => !group.category)
      ?.notes.map((n) => n.id),
  ).toEqual(["c", "b", "a"]);
});

test("loads the library's order after restart and accepts missing or malformed settings", () => {
  const data = { folders: ["Work"], notes: ["b", "a"], atRoot: [] };
  localStorage.setItem("library-a", JSON.stringify(data));
  expect(readSidebarOrder("library-a")).toEqual(data);
  expect(readSidebarOrder("library-b")).toEqual(defaultOrder);
  localStorage.setItem("library-b", "{");
  expect(readSidebarOrder("library-b")).toEqual(defaultOrder);
});
