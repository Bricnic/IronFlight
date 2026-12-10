import * as T from "three";
import { expect, it } from "vitest";
import { mergeStaticChildren } from "../src/merge-meshes";

function box(
  parent: T.Object3D,
  mat: T.Material,
  pos: [number, number, number] = [0, 0, 0],
  name = "",
) {
  const mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), mat);
  mesh.position.set(...pos);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function countMeshes(root: T.Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) n++;
  });
  return n;
}

it("merges same-material siblings and bakes their transforms", () => {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: 0xff0000 });
  box(root, mat, [-5, 0, 0]);
  box(root, mat, [5, 0, 0]);
  expect(mergeStaticChildren(root)).toBe(1);
  expect(countMeshes(root)).toBe(1);
  const merged = root.children[0] as T.Mesh;
  expect(merged.material).toBe(mat);
  merged.geometry.computeBoundingBox();
  expect(merged.geometry.boundingBox!.min.x).toBeCloseTo(-6, 5);
  expect(merged.geometry.boundingBox!.max.x).toBeCloseTo(6, 5);
});

it("groups by material instance and skips loners", () => {
  const root = new T.Group();
  const a = new T.MeshStandardMaterial({ color: 0xff0000 });
  const b = new T.MeshStandardMaterial({ color: 0x00ff00 });
  box(root, a, [-5, 0, 0]);
  box(root, a, [5, 0, 0]);
  box(root, b, [0, 0, 0]);
  expect(mergeStaticChildren(root)).toBe(1);
  expect(countMeshes(root)).toBe(2);
});

it("merges bottom-up but never meshes that own children", () => {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: 0xff0000 });
  const parent = box(root, mat, [0, 0, 0], "carrier");
  box(parent, mat, [0, 3, 0]);
  box(parent, mat, [0, -3, 0]);
  box(root, mat, [9, 0, 0]);
  expect(mergeStaticChildren(root)).toBe(1);
  // Slats merged under the carrier; the carrier itself stays put.
  expect(root.getObjectByName("carrier")).toBe(parent);
  expect(parent.children).toHaveLength(1);
  expect(countMeshes(root)).toBe(3);
});

it("respects kept names, first-child guards and special meshes", () => {
  const root = new T.Group();
  root.name = "part";
  const mat = new T.MeshStandardMaterial({ color: 0xff0000 });
  const first = box(root, mat, [0, 0, 0]);
  const kept = box(root, mat, [5, 0, 0], "windshield");
  const instanced = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, 4);
  root.add(instanced);
  const multi = new T.Mesh(new T.BoxGeometry(1, 1, 1), [mat, mat]);
  root.add(multi);
  box(root, mat, [9, 0, 0]);
  box(root, mat, [12, 0, 0]);
  const removed = mergeStaticChildren(root, {
    keepNames: new Set(["windshield"]),
    preserveFirstChild: (g) => g.name === "part",
  });
  expect(removed).toBe(1);
  expect(root.children[0]).toBe(first);
  expect(root.getObjectByName("windshield")).toBe(kept);
  expect(instanced.parent).toBe(root);
  expect(multi.parent).toBe(root);
});

it("keeps mismatched attribute layouts in separate meshes", () => {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: 0xff0000 });
  box(root, mat, [-5, 0, 0]);
  const bare = box(root, mat, [5, 0, 0]);
  bare.geometry.deleteAttribute("uv");
  expect(mergeStaticChildren(root)).toBe(0);
  expect(countMeshes(root)).toBe(2);
});

it("combines shadow flags across merged sources", () => {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: 0xff0000 });
  const a = box(root, mat, [-5, 0, 0]);
  a.castShadow = true;
  const b = box(root, mat, [5, 0, 0]);
  b.receiveShadow = true;
  mergeStaticChildren(root);
  const merged = root.children[0] as T.Mesh;
  expect(merged.castShadow).toBe(true);
  expect(merged.receiveShadow).toBe(true);
});
