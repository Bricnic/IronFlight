import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { UNDERWATER_HAZARD_KINDS, UNDERWATER_PREFAB_KINDS } from "../src/custom-level";
import { buildUnderwaterHazard } from "../src/underwater-view";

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
  for (const kind of [...UNDERWATER_PREFAB_KINDS, ...UNDERWATER_HAZARD_KINDS]) {
    const p = { id: `uw-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("straddles the road with the clam bed rocks and spans the shell", () => {
  const root = new T.Group();
  const pivots = buildUnderwaterHazard(root, "clam-snapper");
  expect(pivots).toHaveLength(1);
  const size = bbox(pivots).getSize(new T.Vector3());
  expect(size.x, "shell spans X").toBeGreaterThan(8);
  // Bed rocks at +/-6.5 stand clear of the 10-wide drive gap.
  const full = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  expect(full.x, "clam bed spans X").toBeGreaterThan(14);
});

it("centers the eel shock pool at the hazard with the arc hidden", () => {
  const root = new T.Group();
  const pivots = buildUnderwaterHazard(root, "eel-arc");
  expect(pivots).toHaveLength(1);
  expect(pivots[0].visible, "arc hidden at rest").toBe(false);
  const size = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  // Pool ring spans ~13 across; the eel coils low enough to splash through.
  expect(size.x, "pool spans X").toBeGreaterThan(10);
  expect(size.z, "pool spans Z").toBeGreaterThan(10);
});

it("aims the geyser burst down local +Z onto its target ring", () => {
  const root = new T.Group();
  const pivots = buildUnderwaterHazard(root, "bubble-geyser");
  expect(pivots).toHaveLength(2);
  const [shell, flash] = pivots;
  expect(shell.visible, "shell hidden at rest").toBe(false);
  expect(flash.visible, "flash hidden at rest").toBe(false);
  // Target ring sits 14 down +Z: no 90-degree rotation slip.
  expect(flash.position.z, "flash leads +Z").toBeCloseTo(14, 5);
  expect(flash.position.x, "flash centered").toBeCloseTo(0, 5);
});
