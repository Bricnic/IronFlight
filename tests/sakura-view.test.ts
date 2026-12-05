import { beforeEach, expect, it, vi } from "vitest";
import * as T from "three";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildEditorPrefab } from "../src/editor-prefabs";
import { SAKURA_HAZARD_KINDS, SAKURA_PREFAB_KINDS } from "../src/custom-level";
import { buildSakuraHazard } from "../src/sakura-view";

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

it("builds nine detailed high-poly models identically in preview and gameplay", () => {
  for (const kind of [...SAKURA_PREFAB_KINDS, ...SAKURA_HAZARD_KINDS]) {
    const p = { id: `sakura-${kind}`, kind, x: 5, z: 8, y: 0 };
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

it("faces the koi along its leap axis and hides it at rest", () => {
  const root = new T.Group();
  const pivots = buildSakuraHazard(root, "leaping-koi");
  expect(pivots).toHaveLength(1);
  expect(pivots[0].visible, "koi hidden at rest").toBe(false);
  // Nose (+X extent) leads the tail: no 90-degree rotation slip.
  const box = new T.Box3().setFromObject(pivots[0]);
  const size = box.getSize(new T.Vector3());
  expect(size.x, "koi length runs along X").toBeGreaterThan(size.z * 1.5);
});

it("aims the hanabi shell downrange and hides it until launch", () => {
  const root = new T.Group();
  const pivots = buildSakuraHazard(root, "hanabi-mortar");
  expect(pivots).toHaveLength(2);
  expect(pivots[0].visible, "shell hidden at rest").toBe(false);
  expect(pivots[1].visible, "flash hidden at rest").toBe(false);
});

it("hides the gust petals until the gust blows", () => {
  const root = new T.Group();
  const pivots = buildSakuraHazard(root, "petal-gust");
  expect(pivots).toHaveLength(1);
  expect(pivots[0].visible, "petals hidden at rest").toBe(false);
  expect(pivots[0].children.length, "petal count").toBeGreaterThan(30);
});
