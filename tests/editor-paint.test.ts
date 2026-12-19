import { expect, it } from "vitest";
import { Ray, Vector3 } from "three";
import { EditorStore } from "../src/editor-state";
import { PrefabStroke, tilePitch } from "../src/editor-paint";
import { solidQuaternion } from "../src/euler";

it("fills sparse drags on the copied plank's rotated grid without overlapping, in one undo", () => {
  const store = new EditorStore("Paint");
  store.addPrefab("rickety-plank");
  store.updateSelected({ x: 12, y: 6, z: 9, yaw: 0.83, resizeScale: 1.5 });
  expect(store.paintSource).toBeUndefined();
  store.copySelected();
  store.setTool("paint");
  const p = store.paintSource!;
  const pitch = tilePitch(p)!;
  expect(pitch).toBe(7.5);
  const brush = new PrefabStroke(p, store.level.prefabs, pitch, pitch);
  const at = (x: number, z: number) =>
    new Vector3(x * pitch, 0, z * pitch)
      .applyQuaternion(solidQuaternion(p))
      .add(new Vector3(12, 6, 9));
  const paint = (x: number, z: number) =>
    store.paintPrefabs(
      brush.sample(
        new Ray(at(x, z).add(new Vector3(0, 20, 0)), new Vector3(0, -1, 0)),
      ),
    );
  store.beginGesture();
  paint(0, 0);
  paint(0, 6);
  paint(0, 3);
  paint(2, 3);
  store.endGesture();
  const result = store.level.prefabs;
  expect(result).toHaveLength(9);
  expect(new Set(result.map((p) => p.id)).size).toBe(9);
  expect(
    result.every((t) => t.resizeScale === 1.5 && t.yaw === p.yaw && t.y === 6),
  ).toBe(true);
  for (let i = 0; i <= 6; i++)
    expect(
      at(0, i).distanceTo(new Vector3(result[i].x, 6, result[i].z)),
    ).toBeLessThan(1e-6);
  store.undo();
  expect(store.level.prefabs).toHaveLength(1);
  store.redo();
  expect(store.level.prefabs).toHaveLength(9);
});
it("uses distinct width and depth and skips occupied cells on a second pass", () => {
  const p = { id: "source", kind: "crate", x: 0, y: 0, z: 0 };
  const stroke = new PrefabStroke(p, [p, { ...p, id: "old", x: 4 }], 4, 7);
  const paint = (x: number, z: number) =>
    stroke.sample(new Ray(new Vector3(x, 15, z), new Vector3(0, -1, 0)));
  expect(paint(4, 0)).toEqual([]);
  expect(paint(12, 0)).toEqual([new Vector3(8, 0, 0), new Vector3(12, 0, 0)]);
  expect(paint(12, -14)).toEqual([
    new Vector3(12, 0, -7),
    new Vector3(12, 0, -14),
  ]);
});
