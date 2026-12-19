import { expect, it } from "vitest";
import { EditorStore } from "../src/editor-state";
import { validateCustomLevel } from "../src/custom-level";
import {
  validLibraryName,
  validateSavedPrefab,
  makeSavedPrefab,
} from "../src/prefab-library";

it("round-trips a mixed selection as an independent group with internal exit links", () => {
  const store = new EditorStore("Test");
  const a = store.addSolid("road", 10, 8);
  const b = store.addPrefab("magic-portal-exit", 9, 6);
  b.name = "Landing";
  const c = store.addPrefab("magic-portal", 12, 7);
  c.destination = "Landing";
  store.select({ kind: "solid", id: a.id }, true);
  store.select({ kind: "prefab", id: b.id }, true);
  const saved = JSON.parse(JSON.stringify(store.saveSelection("Test span")));
  expect(saved.solids).toHaveLength(1);
  expect(saved.prefabs).toHaveLength(2);
  for (let i = 0; i < 2; i++) {
    store.insertSavedPrefab(saved, { x: 100 + i * 50, y: 3, z: 0 });
    const [portal, exit] = store.level.prefabs.slice(-2);
    expect(portal.destination).toBe(exit.name);
    expect(exit.name).not.toBe("Landing");
    expect(portal.group).toEqual(exit.group);
    expect(store.selectedEntries()).toHaveLength(3);
    expect(portal.x - exit.x).toBe(c.x - b.x);
    expect(validateCustomLevel(store.level)).toBeTruthy();
  }
  expect(store.level.prefabs[2].group).not.toEqual(
    store.level.prefabs[4].group,
  );
  store.undo();
  expect(store.level.prefabs).toHaveLength(4);
  store.undo();
  expect(store.level.prefabs).toHaveLength(2);
});
it("checks the schema and keeps a prefab-only assembly free of scaffolding", () => {
  const item = makeSavedPrefab(
    "Twin",
    [],
    [{ kind: "barrel", id: "barrel-1", x: 1, z: 3 }],
  );
  expect(item.solids).toEqual([]);
  expect(() => validateSavedPrefab({ ...item, prefabs: [] })).toThrow();
  expect(() =>
    validateSavedPrefab({
      ...item,
      prefabs: [{ kind: "nope", id: "q", x: 0, z: 0 }],
    }),
  ).toThrow();
  for (const name of [
    "../test",
    "c:\\mine",
    "a/b",
    "foo.json",
    "nul",
    "x. ",
    " ",
  ])
    expect(validLibraryName(name)).toBe(false);
});
