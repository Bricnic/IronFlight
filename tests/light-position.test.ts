import { expect, it } from "vitest";
import { Vector3 } from "three";
import { EditorStore } from "../src/editor-state";
import { validateCustomLevel, type CustomPrefab } from "../src/custom-level";
import { worldLightPosition, localLightOffset } from "../src/light-position";
import { MineLighting, PrefabLights } from "../src/prefab-lights";
import { buildEditorLocalLights } from "../src/editor-lighting";

it("keeps all six solid faces anchored through rotation, resize and undo", () => {
  const s = new EditorStore("Lights");
  const box = s.addSolid("barrier", 3, 5);
  s.updateSelected({ angle: 0.48, yaw: 1.29, roll: -0.46, lightLumens: 200 });
  for (const axis of ["x", "y", "z"] as const)
    for (const side of [-1, 1]) {
      const v = { x: 0, y: 0, z: 0 };
      v[axis] =
        (side * (axis === "x" ? box.w : axis === "y" ? box.h : box.d)) / 2;
      const point = worldLightPosition(box, v);
      const local = localLightOffset(box, point);
      expect(local[axis]).toBeCloseTo(v[axis], 8);
      s.updateSelected({ lightOffset: local });
      const lights = buildEditorLocalLights(s.level, new Vector3());
      const origin = lights.inspect().find((l) => l.id === box.id)!;
      expect(new Vector3(...origin.position).distanceTo(point)).toBeLessThan(
        1e-7,
      );
    }
  const old = box.d;
  s.updateSelected({ d: old * 2 });
  expect(box.lightOffset?.z).toBeCloseTo(old);
  s.undo();
  expect(s.level.solids.at(-1)?.lightOffset?.z).toBeCloseTo(old / 2);
});
it("resolves prefab scale, rotation and mine fixtures identically in preview and play", () => {
  const store = new EditorStore("Fixture test");
  const torch: CustomPrefab = {
    id: "torch",
    kind: "mine-torch",
    x: 5,
    z: 6,
    y: 7,
    scale: 2,
    resizeScale: 3,
    yaw: Math.PI / 2,
    lightOffset: { x: 0, y: 1, z: 2 },
  };
  store.level.prefabs = [torch];
  const editor = buildEditorLocalLights(
    store.level,
    new Vector3(),
  ).inspect()[0];
  const lights = new PrefabLights();
  lights.update(
    [torch],
    new Vector3(),
    undefined,
    [],
    new MineLighting(store.level),
  );
  expect(lights.inspect()[0].position).toEqual(editor.position);
  expect(
    new Vector3(...editor.position).distanceTo(new Vector3(17, 13, 6)),
  ).toBeLessThan(1e-7);
});
it("rejects malformed offsets on disk and in inspector edits", () => {
  const store = new EditorStore("Validation");
  const box = store.addSolid("road", 0, 0);
  store.updateSelected({ lightOffset: { x: NaN, y: 1, z: 0 } });
  expect(box.lightOffset).toBeUndefined();
  box.lightOffset = { x: 0, y: Infinity, z: 1 };
  expect(() => validateCustomLevel(store.level)).toThrow(/light offset/);
});
