import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { TEMPLE_PREFAB_KINDS, type TempleKind } from "../src/custom-level";
import { buildTempleDecor, poseTempleDecor } from "../src/temple-view";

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

it("builds six detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of TEMPLE_PREFAB_KINDS) {
    const p = { id: `temple-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("spins the golden sun disc and holds every other kind static", () => {
  const root = new T.Group();
  const pivots = buildTempleDecor(root, "sun-disc");
  expect(pivots).toHaveLength(1);
  poseTempleDecor("sun-disc", pivots, 0);
  expect(pivots[0].rotation.z).toBeCloseTo(0, 5);
  poseTempleDecor("sun-disc", pivots, 4);
  expect(pivots[0].rotation.z).toBeCloseTo(1, 5);
  for (const kind of TEMPLE_PREFAB_KINDS.filter(
    (k): k is TempleKind => k !== "sun-disc",
  )) {
    const still = new T.Group();
    const noPivots = buildTempleDecor(still, kind);
    expect(noPivots, `${kind} static`).toHaveLength(0);
  }
});
