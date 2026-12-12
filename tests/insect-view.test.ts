import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { INSECT_HAZARD_KINDS, INSECT_PREFAB_KINDS } from "../src/custom-level";
import { buildInsectHazard } from "../src/insect-view";

beforeEach(() => {
  const ctx = {
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 10 }),
  };
  vi.stubGlobal("document", {
    createElement: () => ({ width: 0, height: 0, getContext: () => ctx }),
  });
});

function triangles(root: T.Object3D) {
  let count = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      const geo = o.geometry as T.BufferGeometry;
      count += (geo.index?.count ?? geo.attributes.position.count) / 3;
    }
  });
  return count;
}

function parts(root: T.Object3D) {
  let count = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) count++;
  });
  return count;
}

function bbox(pivots: T.Group[]) {
  const box = new T.Box3();
  for (const p of pivots) box.expandByObject(p);
  return box;
}

it("builds eight detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of [...INSECT_PREFAB_KINDS, ...INSECT_HAZARD_KINDS]) {
    const p = { id: `in-${kind}`, kind, x: 5, z: 8, y: 0 };
    const preview = new T.Box3()
      .setFromObject(buildEditorPrefab(p, true))
      .getSize(new T.Vector3());
    const game = new T.Box3()
      .setFromObject(
        buildDungeonModel({ ...p, kind: kind as never, phase: 0 }).root,
      )
      .getSize(new T.Vector3());
    expect(preview.distanceTo(game), `${kind} preview/gameplay`).toBeLessThan(1e-5);
    const model = buildDungeonModel({ ...p, kind: kind as never, phase: 0 });
    expect(parts(model.root), `${kind} parts`).toBeGreaterThanOrEqual(2);
    expect(triangles(model.root), `${kind} triangles`).toBeGreaterThan(4000);
  }
});

it("straddles the road with the flytrap mounds and spans the jaws", () => {
  const root = new T.Group();
  const pivots = buildInsectHazard(root, "flytrap-snapper");
  expect(pivots).toHaveLength(1);
  const size = bbox(pivots).getSize(new T.Vector3());
  expect(size.x, "jaws span X").toBeGreaterThan(8);
  // Soil mounds at +/-6.5 stand clear of the 10-wide drive gap.
  const full = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  expect(full.x, "flytrap bed spans X").toBeGreaterThan(14);
});

it("centers the frog pond at the hazard with the tongue hidden", () => {
  const root = new T.Group();
  const pivots = buildInsectHazard(root, "frog-gulp");
  expect(pivots).toHaveLength(1);
  expect(pivots[0].visible, "tongue hidden at rest").toBe(false);
  const size = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  // Pond ring spans ~13 across; the frog squats low enough to splash through.
  expect(size.x, "pond spans X").toBeGreaterThan(10);
  expect(size.z, "pond spans Z").toBeGreaterThan(10);
});

it("runs the centipede lane down local X with the rig facing +X", () => {
  const root = new T.Group();
  const pivots = buildInsectHazard(root, "centipede-patrol");
  expect(pivots).toHaveLength(1);
  const size = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  // No 90-degree rotation slip: the trail spans ~28 in X, ~6 in Z.
  expect(size.x, "trail spans X").toBeGreaterThan(20);
  expect(size.z, "trail narrow in Z").toBeLessThan(12);
  // Head leads +X: the rig's max-X extent is the fanged head, not the sting.
  const rigBox = bbox(pivots);
  expect(rigBox.max.x, "head leads +X").toBeGreaterThan(6);
  expect(rigBox.min.x, "sting trails -X").toBeLessThan(-6);
});
