import * as T from "three";
import { expect, it } from "vitest";
import { RoadChunks } from "../src/road-chunks";

it("batches roads by material and restores them when a chunk is edited", () => {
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
  const meshCount = () => {
    let n = 0;
    chunks.traverse((o) => {
      if (o instanceof T.Mesh) n++;
    });
    return n;
  };

  expect(meshCount()).toBe(3);
  chunks.batchRoads();
  expect(meshCount()).toBe(2);
  expect(first.parent).toBeNull();
  expect(second.parent).toBeNull();
  expect(other.parent).not.toBeNull();

  first.position.x = 40;
  chunks.invalidate(first);
  expect(meshCount()).toBe(3);
  expect(first.parent).not.toBeNull();
  expect(second.parent).not.toBeNull();
});
