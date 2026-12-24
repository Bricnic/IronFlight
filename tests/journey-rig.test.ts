import { expect, it } from "vitest";
import { EditorStore } from "../src/editor-state";
import { buildRigs, Rig } from "../src/journeys/rig";
import { validateCustomLevel } from "../src/custom-level";

it("keeps the copied tab on the copied fold through rename, undo and disk", () => {
  const store = new EditorStore("Hinges");
  store.level.prefabs = [
    { kind: "pull-tab", id: "key", x: 0, z: 0, motion: { target: "Deck" } },
    { kind: "accordion-bridge", id: "fold", name: "Deck", x: 0, z: 90 },
  ];
  store.select({ kind: "prefab", id: "key" });
  store.select({ kind: "prefab", id: "fold" }, true);
  store.duplicateSelected();
  const clone = store.level.prefabs.find(
    (p) => p.id !== "fold" && p.kind === "accordion-bridge",
  )!;
  const check = () => {
    const rigs = buildRigs(
      validateCustomLevel(JSON.parse(JSON.stringify(store.level))).prefabs,
    );
    expect(rigs[0].target).toBe(rigs[1]);
    expect(
      rigs.find((r) => r.p.kind === "pull-tab" && r.p.id !== "key")?.target?.p
        .id,
    ).toBe(clone.id);
  };
  check();
  store.select({ kind: "prefab", id: clone.id });
  store.renameSelected("Crossing");
  check();
  store.undo();
  check();
});
it("solid pleats share their edges and flatten at the latch time", () => {
  const r = new Rig({
    kind: "accordion-bridge",
    id: "step",
    x: 3,
    z: -7,
    yaw: 0.89,
  });
  r.started = 0;
  for (const t of [0, 0.3, 0.6, 1, 1.2]) {
    r.pose(t);
    for (const [i, v] of r.pieces.entries()) {
      expect(v.solid).toBe(true);
      expect(r.progress===1).toBe(t>=1.2);
      if (i)
        expect(v.pos.distanceTo(r.pieces[i - 1].pos)).toBeCloseTo(
          6 * Math.cos(1.43 * (1 - r.progress)),
        );
    }
  }
});
it("only the descending press can crush", () => {
  const r = new Rig({ kind: "book-press", x: 0, z: 0, id: "brass" });
  for (const [time, live] of [
    [0.8, false],
    [1.25, true],
    [2, false],
    [3, false],
  ] as const) {
    r.pose(time);
    expect(r.pieces[0].live).toBe(live);
  }
});
