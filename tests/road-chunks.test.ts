import * as T from "three";
import { expect, it } from "vitest";
import { RoadChunks } from "../src/road-chunks";

it("batches roads by material and retains shadow hits after editing a chunk", () => {
  const chunks = new RoadChunks();
  const asphalt = new T.MeshStandardMaterial();
  const concrete = new T.MeshStandardMaterial();
  const add = (x: number, material: T.Material, key: string) => {
    const mesh = new T.Mesh(new T.BoxGeometry(2, 1, 2), material);
    mesh.position.set(x, 0, 2);
    chunks.addRoad(mesh, key);
    return mesh;
  };
  const first = add(2, asphalt, "asphalt");
  const second = add(6, asphalt, "asphalt");
  const other = add(12, concrete, "concrete");
  const shadowHit = (x: number) => {
    const ray = new T.Raycaster(new T.Vector3(x, 8, 2), new T.Vector3(0, -1, 0), 0, 12);
    return ray.intersectObjects(chunks.shadowChunks(ray.ray), true)[0];
  };

  chunks.batchRoads();
  expect(first.parent).toBeNull();
  expect(second.parent).toBeNull();
  expect(other.parent).not.toBeNull();
  expect(shadowHit(2)?.point.y).toBe(0.5);
  expect(shadowHit(6)?.object).toBe(shadowHit(2)?.object);
  expect(shadowHit(12)?.object).toBe(other);

  first.position.x = 40;
  chunks.invalidate(first);
  expect(shadowHit(2)).toBeUndefined();
  expect(shadowHit(40)?.object).toBe(first);
  expect(shadowHit(6)?.object).toBe(second);
});
