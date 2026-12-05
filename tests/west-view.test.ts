import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import {
  WEST_HAZARD_KINDS,
  WEST_PREFAB_KINDS,
  type WestKind,
} from "../src/custom-level";
import { buildWestDecor, buildWestHazard, poseWestDecor } from "../src/west-view";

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
  for (const kind of [...WEST_PREFAB_KINDS, ...WEST_HAZARD_KINDS]) {
    const p = { id: `west-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("spins the windmill fan and holds every other decor kind static", () => {
  const root = new T.Group();
  const pivots = buildWestDecor(root, "windmill-pump");
  expect(pivots).toHaveLength(1);
  poseWestDecor("windmill-pump", pivots, 0);
  expect(pivots[0].rotation.z).toBeCloseTo(0, 5);
  poseWestDecor("windmill-pump", pivots, 2);
  expect(pivots[0].rotation.z).toBeCloseTo(2.8, 5);
  for (const kind of WEST_PREFAB_KINDS.filter(
    (k): k is WestKind => k !== "windmill-pump",
  )) {
    const still = new T.Group();
    const noPivots = buildWestDecor(still, kind);
    expect(noPivots, `${kind} static`).toHaveLength(0);
  }
});

it("builds the train consist with spinning drive wheels", () => {
  const root = new T.Group();
  const wheels = buildWestHazard(root, "train");
  expect(wheels.length, "drive wheels").toBeGreaterThanOrEqual(6);
  expect(triangles(root), "train triangles").toBeGreaterThan(20000);
});

it("leads with the locomotive and rolls its wheels along X", () => {
  const root = new T.Group();
  buildWestHazard(root, "train");
  const lamp = root.getObjectByName("train-headlamp")!;
  const tail = root.getObjectByName("train-tail")!;
  expect(lamp, "headlamp").toBeDefined();
  expect(tail, "tail car").toBeDefined();
  // Direction of travel at yaw 0 is +X: the lamp leads, the tail trails.
  expect(lamp.position.x, "lamp ahead of tail").toBeGreaterThan(tail.position.x);
  expect(lamp.position.x, "lamp in the front half").toBeGreaterThan(0);
  expect(tail.position.x, "tail in the rear half").toBeLessThan(0);
  // Wheel tires lie in the XY plane (axle along Z); spokes fan within it.
  const wheels = buildWestHazard(new T.Group(), "train");
  for (const pivot of wheels) {
    const tire = pivot.children.find(
      (c) => c instanceof T.Mesh && c.geometry instanceof T.TorusGeometry,
    ) as T.Mesh;
    expect(tire.rotation.y, "tire axle along Z").toBe(0);
  }
});
