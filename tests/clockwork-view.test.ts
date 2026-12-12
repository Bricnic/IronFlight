import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { CLOCKWORK_HAZARD_KINDS, CLOCKWORK_PREFAB_KINDS } from "../src/custom-level";
import { buildClockworkHazard } from "../src/clockwork-view";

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
  for (const kind of [...CLOCKWORK_PREFAB_KINDS, ...CLOCKWORK_HAZARD_KINDS]) {
    const p = { id: `cw-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("straddles the road with the pendulum gate and hangs the bob", () => {
  const root = new T.Group();
  const pivots = buildClockworkHazard(root, "pendulum-swinger");
  expect(pivots).toHaveLength(1);
  // Posts at +/-6.5 stand clear of the 10-wide drive gap.
  const full = new T.Box3().setFromObject(root).getSize(new T.Vector3());
  expect(full.x, "pendulum gate spans X").toBeGreaterThan(14);
  // The bob hangs below the beam pivot.
  const swing = bbox(pivots);
  expect(swing.min.y, "bob hangs low").toBeLessThan(6);
});

it("faces the clockhand rotor down-road with the minute hand down", () => {
  const root = new T.Group();
  const pivots = buildClockworkHazard(root, "clockhand-sweeper");
  expect(pivots).toHaveLength(1);
  const rigBox = bbox(pivots);
  // Hand 0 reaches near the ground; the counterweight stays high.
  expect(rigBox.min.y, "minute hand sweeps low").toBeLessThan(2);
  expect(rigBox.max.y, "rotor rides the hub").toBeGreaterThan(10);
});

it("lands spring shells on the target ring ahead of the housing", () => {
  const root = new T.Group();
  const pivots = buildClockworkHazard(root, "spring-launcher");
  expect(pivots).toHaveLength(2);
  const [shell, flash] = pivots;
  expect(shell.visible, "shell hidden at rest").toBe(false);
  expect(flash.visible, "flash hidden at rest").toBe(false);
  // Target ring sits 14 ahead with a 5-unit radius.
  expect(flash.position.z, "flash at target").toBeCloseTo(14, 5);
  const full = new T.Box3().setFromObject(root);
  const size = full.getSize(new T.Vector3());
  expect(size.z, "launcher spans to target").toBeGreaterThan(16);
});
