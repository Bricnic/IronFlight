import * as T from "three";
import { expect, it } from "vitest";
import { createTruck } from "../src/truck";
import { PARTS } from "../src/damage";

function countMeshes(root: T.Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) n++;
  });
  return n;
}

it("keeps the hero truck under a draw-call budget", () => {
  expect(countMeshes(createTruck())).toBeLessThan(80);
});

it("keeps every detachable part group with an untouched dent target", () => {
  const truck = createTruck();
  for (const def of PARTS) {
    const group = truck.getObjectByName(def.id);
    expect(group, def.id).toBeDefined();
    const first = group!.children[0] as T.Mesh;
    expect(first.isMesh, `${def.id} dent target`).toBe(true);
    expect(first.name.endsWith("-merged"), def.id).toBe(false);
  }
});

it("preserves named meshes resolved by glass, tests and tools", () => {
  const truck = createTruck();
  for (const name of ["windshield", "rear-window", "steering-wheel-left"]) {
    const found = truck.getObjectByName(name) as T.Mesh | undefined;
    expect(found, name).toBeDefined();
    expect(found!.name.endsWith("-merged"), name).toBe(false);
  }
  expect(truck.getObjectByName("roll-cage")).toBeDefined();
  expect(truck.getObjectByName("driver-seat")).toBeDefined();
});

it("shares the paint instance across merged bodywork", () => {
  const paint = new T.MeshStandardMaterial({ color: 0x123456 });
  const truck = createTruck({ paint });
  let shared = 0;
  let merged = 0;
  truck.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o.material === paint) shared++;
    if (o.name.endsWith("-merged")) merged++;
  });
  expect(shared).toBeGreaterThan(5);
  expect(merged).toBeGreaterThan(5);
});

it("keeps wheel assemblies spinning on instanced treads", () => {
  const truck = createTruck();
  const wheels = PARTS.filter((p) => p.id.startsWith("wheel"));
  expect(wheels.length).toBeGreaterThan(0);
  for (const def of wheels) {
    const group = truck.getObjectByName(def.id)!;
    const treads = group.getObjectByName("tread-block");
    expect(treads, `${def.id} treads`).toBeInstanceOf(T.InstancedMesh);
    group.rotation.x = 0.5;
    group.updateMatrixWorld(true);
  }
});

it("merges only valid geometry with full attribute sets", () => {
  const truck = createTruck();
  let merged = 0;
  truck.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.name.endsWith("-merged")) return;
    merged++;
    expect(o.geometry.getAttribute("position")).toBeDefined();
    expect(o.geometry.getAttribute("normal")).toBeDefined();
    expect(o.geometry.getAttribute("uv")).toBeDefined();
    expect(() => o.geometry.computeBoundingSphere()).not.toThrow();
  });
  expect(merged).toBeGreaterThan(5);
});
