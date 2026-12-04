import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { MEDIEVAL_HAZARD_KINDS, MEDIEVAL_PREFAB_KINDS } from "../src/custom-level";
import { buildMedievalHazard } from "../src/medieval-view";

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

it("builds seven detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of [...MEDIEVAL_PREFAB_KINDS, ...MEDIEVAL_HAZARD_KINDS]) {
    const p = { id: `medieval-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("winches the catapult arm down at rest with its stone hidden", () => {
  const root = new T.Group();
  const pivots = buildMedievalHazard(root, "catapult");
  expect(pivots).toHaveLength(2);
  expect(pivots[0].rotation.x, "arm winched down").toBeCloseTo(-0.55, 5);
  expect(pivots[1].visible, "stone hidden at rest").toBe(false);
  expect(triangles(root), "catapult triangles").toBeGreaterThan(15000);
});
