import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { BAY_HAZARD_KINDS, BAY_PREFAB_KINDS } from "../src/custom-level";
import { buildBayHazard, poseBayHazard } from "../src/bay-view";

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

it("builds eight detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of [...BAY_PREFAB_KINDS, ...BAY_HAZARD_KINDS]) {
    const p = { id: `bay-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("keeps the kraken rooted at the waterline as the arm sways and slams down", () => {
  const root = new T.Group();
  const pivots = buildBayHazard(root, "kraken-tentacle");
  expect(pivots).toHaveLength(16);
  for (let i = 1; i < pivots.length; i++)
    expect(pivots[i].parent).toBe(pivots[i - 1]);
  const tip = () => pivots.at(-1)!.getWorldPosition(new T.Vector3());
  poseBayHazard("kraken-tentacle", pivots, 1, 0);
  const base = pivots[0].position.clone();
  expect(base.y).toBeCloseTo(0.8);
  const high = tip();
  expect(high.y).toBeGreaterThan(9);
  poseBayHazard("kraken-tentacle", pivots, 1, 1);
  expect(tip().distanceTo(high)).toBeGreaterThan(1);
  poseBayHazard("kraken-tentacle", pivots, 0, 2);
  expect(pivots[0].position).toEqual(base);
  expect(tip().y).toBeCloseTo(base.y, 1);
  expect(tip().z).toBeGreaterThan(9);
  // A rotated placement still slaps along the selected world heading.
  root.rotation.y = -0.7;
  const heading = Math.PI / 3;
  poseBayHazard("kraken-tentacle", pivots, 0, 2.3, heading - root.rotation.y);
  expect(Math.atan2(tip().x, tip().z)).toBeCloseTo(heading);
  expect(tip().y).toBeCloseTo(base.y, 1);
  poseBayHazard("kraken-tentacle", pivots, 1, 3.2, heading - root.rotation.y);
  expect(tip().y).toBeGreaterThan(8);
  expect(pivots[0].position).toEqual(base);
});
