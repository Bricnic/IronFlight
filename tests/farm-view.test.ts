import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { FARM_HAZARD_KINDS, FARM_PREFAB_KINDS } from "../src/custom-level";
import { buildFarmHazard } from "../src/farm-view";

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

it("builds nine detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of [...FARM_PREFAB_KINDS, ...FARM_HAZARD_KINDS]) {
    const p = { id: `farm-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("faces the harvester header down its +X lane with teeth leading", () => {
  const root = new T.Group();
  const pivots = buildFarmHazard(root, "combine-harvester");
  expect(pivots).toHaveLength(1);
  const box = bbox(pivots);
  // Teeth tips past +3.5, tail behind -2: no 90-degree rotation slip.
  expect(box.max.x, "header leads +X").toBeGreaterThan(3.5);
  expect(box.min.x, "tail trails -X").toBeLessThan(-2);
  const size = box.getSize(new T.Vector3());
  expect(size.x, "rig runs along X").toBeGreaterThan(size.z);
});

it("spins the sweeper rotor in the XY plane facing down-road", () => {
  const root = new T.Group();
  const pivots = buildFarmHazard(root, "windmill-sweeper");
  expect(pivots).toHaveLength(1);
  const size = bbox(pivots).getSize(new T.Vector3());
  expect(size.x, "rotor spans X").toBeGreaterThan(10);
  expect(size.y, "rotor spans Y").toBeGreaterThan(10);
  expect(size.z, "rotor thin in Z").toBeLessThan(2.5);
});

it("spans the pitchfork across the road between its posts", () => {
  const root = new T.Group();
  const pivots = buildFarmHazard(root, "pitchfork-slammer");
  expect(pivots).toHaveLength(1);
  const size = bbox(pivots).getSize(new T.Vector3());
  expect(size.x, "fork spans X").toBeGreaterThan(12);
});

it("faces the tractor nose +X with the draft ribbon trailing -X", () => {
  const root = new T.Group();
  const pivots = buildFarmHazard(root, "farm-tractor");
  expect(pivots).toHaveLength(1);
  const box = bbox(pivots);
  expect(box.max.x, "nose leads +X").toBeGreaterThan(1.5);
  expect(box.min.x, "draft trails -X").toBeLessThan(-10);
});
