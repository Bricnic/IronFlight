import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { CLOUD_HAZARD_KINDS, CLOUD_PREFAB_KINDS } from "../src/custom-level";
import { buildCloudHazard } from "../src/cloud-view";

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
  for (const kind of [...CLOUD_PREFAB_KINDS, ...CLOUD_HAZARD_KINDS]) {
    const p = { id: `cloud-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("hides the storm bolt until a strike lands", () => {
  const root = new T.Group();
  const pivots = buildCloudHazard(root, "storm-cloud");
  expect(pivots).toHaveLength(2);
  expect(pivots[0].parent, "bolt travels with the storm").toBe(pivots[1]);
  expect(pivots[1].visible, "cloud visible at rest").toBe(true);
  expect(pivots[0].visible, "bolt hidden at rest").toBe(false);
  expect(triangles(root), "storm triangles").toBeGreaterThan(20000);
});
