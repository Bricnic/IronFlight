import { expect, it } from "vitest";
import * as T from "three";
import { getVehicle, VEHICLES } from "../src/vehicles";
import { initPhysics, Simulation } from "../src/simulation";
import { TruckFireView } from "../src/truck-fire";
import {
  MAX_CUSTOMS,
  activeCustomization,
  applyCustomization,
  colorDistance,
  deleteCustomization,
  listCustomizations,
  loadCustomizations,
  partOf,
  saveCustomization,
  setActiveFinish,
  type Customization,
} from "../src/customizations";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

const blank = (over: Partial<Customization> = {}): Customization => ({
  id: "c1",
  name: "Custom 1",
  createdAt: 1,
  fills: [],
  dabs: [],
  ...over,
});

it("starts empty with the default finish active", () => {
  const storage = memoryStorage();
  expect(listCustomizations("monster-truck", storage)).toEqual([]);
  expect(activeCustomization("monster-truck", storage)).toBe(null);
});

it("saves and activates a paint job in one write per vehicle", async () => {
  const storage = memoryStorage();
  let writes = 0;
  const saved = (await saveCustomization(
    "monster-truck",
    "Flames",
    [{ part: "hood", from: 0x112233, to: 0xff0000, tolerance: 0 }],
    [{ part: "hood", at: [0, 1, 0], normal: [0, 1, 0], color: 0x00ff00, size: 0.2 }],
    { ...storage, setItem(key, value) {
      writes++;
      storage.setItem(key, value);
    } },
  ))!;
  expect(writes).toBe(1);
  expect(saved.name).toBe("Flames");
  expect(listCustomizations("monster-truck", storage)).toEqual([saved]);
  expect(listCustomizations("sports-car", storage)).toEqual([]);
  expect(activeCustomization("monster-truck", storage)).toEqual(saved);
  expect(await setActiveFinish("monster-truck", "default", storage)).toBe("default");
  expect(activeCustomization("monster-truck", storage)).toBe(null);
  expect(await setActiveFinish("monster-truck", saved.id, storage)).toBe(saved.id);
});

it("suffixes duplicate names and caps customs per vehicle", async () => {
  const storage = memoryStorage();
  expect((await saveCustomization("monster-truck", "Hot", [], [], storage))!.name).toBe("Hot");
  expect((await saveCustomization("monster-truck", "Hot", [], [], storage))!.name).toBe("Hot 2");
  for (let i = 2; i < MAX_CUSTOMS; i++)
    await saveCustomization("monster-truck", `Hot ${i}`, [], [], storage);
  expect(listCustomizations("monster-truck", storage)).toHaveLength(MAX_CUSTOMS);
  expect(await saveCustomization("monster-truck", "One more", [], [], storage)).toBe(null);
});

it("deleting the active finish falls back to default", async () => {
  const storage = memoryStorage();
  const a = (await saveCustomization("monster-truck", "A", [], [], storage))!;
  await deleteCustomization("monster-truck", a.id, storage);
  expect(listCustomizations("monster-truck", storage)).toEqual([]);
  expect(activeCustomization("monster-truck", storage)).toBe(null);
});

it("repairs corrupt or invalid stored data", () => {
  const storage = memoryStorage();
  storage.setItem("iron-flight-customizations-v1", "{broken");
  expect(loadCustomizations(storage)).toEqual({});
  storage.setItem(
    "iron-flight-customizations-v1",
    JSON.stringify({
      "monster-truck": {
        active: "missing",
        customs: [
          blank({ id: "good" }),
          { id: "bad", name: 42 },
          null,
        ],
      },
      "ghost-car": { active: "default", customs: [] },
    }),
  );
  const loaded = loadCustomizations(storage);
  expect(Object.keys(loaded)).toEqual(["monster-truck"]);
  expect(loaded["monster-truck"].customs.map((c) => c.id)).toEqual(["good"]);
  expect(loaded["monster-truck"].active).toBe("default");
});

it("measures color distance 0..1 for tolerance matching", () => {
  expect(colorDistance(0x112233, 0x112233)).toBe(0);
  expect(colorDistance(0x000000, 0xffffff)).toBeCloseTo(1, 5);
  expect(colorDistance(0xff0000, 0x00ff00)).toBeGreaterThan(0.5);
});

function partMeshes(root: T.Group, part: string): T.Mesh[] {
  const group = root.getObjectByName(part)!;
  const out: T.Mesh[] = [];
  group.traverse((o) => {
    if (o instanceof T.Mesh) out.push(o);
  });
  return out;
}

it("fills recolor in-tolerance meshes within one part only", () => {
  const root = getVehicle("monster-truck").build();
  const hoodMeshes = partMeshes(root, "hood");
  expect(hoodMeshes.length).toBeGreaterThan(0);
  const hoodBefore = hoodMeshes.map((m) => (m.material as T.MeshStandardMaterial).color.getHex());
  const target = hoodBefore[0];
  const all: T.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof T.Mesh) all.push(o);
  });
  const outsider = all.find((m) => {
    const part = partOf(root, m);
    return part !== null && part !== "hood";
  });
  expect(outsider, "a mesh outside the hood").toBeDefined();
  const otherBefore = (outsider!.material as T.MeshStandardMaterial).color.getHex();
  const { fills } = applyCustomization(root, blank({ fills: [{ part: "hood", from: target, to: 0x123456, tolerance: 0 }] }));
  expect(fills).toBeGreaterThan(0);
  for (const m of partMeshes(root, "hood")) {
    const hex = (m.material as T.MeshStandardMaterial).color.getHex();
    if (hoodBefore[partMeshes(root, "hood").indexOf(m)] === target) expect(hex).toBe(0x123456);
  }
  // Same shared base paint elsewhere keeps its color (materials are cloned per mesh).
  expect((outsider!.material as T.MeshStandardMaterial).color.getHex()).toBe(otherBefore);
});

it("tolerance 1 floods the whole part", () => {
  const root = getVehicle("monster-truck").build();
  applyCustomization(root, blank({ fills: [{ part: "bed", from: 0x000000, to: 0xabcdef, tolerance: 1 }] }));
  for (const m of partMeshes(root, "bed"))
    expect((m.material as T.MeshStandardMaterial).color.getHex()).toBe(0xabcdef);
});

it("dabs land under the right part group with their color", () => {
  const root = getVehicle("monster-truck").build();
  const { dabs } = applyCustomization(
    root,
    blank({ dabs: [{ part: "door-left", at: [1.2, 0.3, 0], normal: [1, 0, 0], color: 0xff00ff, size: 0.2 }] }),
  );
  expect(dabs).toBe(1);
  const group = root.getObjectByName("door-left")!;
  const dab = group.children.filter((c) => c.userData.paintDab);
  expect(dab).toHaveLength(1);
  expect((dab[0] as T.Mesh).position.toArray()).toEqual([1.2, 0.3, 0]);
  expect(((dab[0] as T.Mesh).material as T.MeshStandardMaterial).color.getHex()).toBe(0xff00ff);
});

it("resolves part identity by walking to the named group", () => {
  const root = getVehicle("monster-truck").build();
  const mesh = partMeshes(root, "hood")[0];
  expect(partOf(root, mesh)).toBe("hood");
  expect(partOf(root, root)).toBe(null);
});

it("lets the bucket paint every vehicle surface and only lights the glowing ones", () => {
  const target = 0x7804ba;
  for (const v of VEHICLES) {
    const root = v.build();
    const fills = v.parts.map(({ id: part }) => ({ part, from: 0, to: target, tolerance: 1 }));
    const lights = new Set<T.Mesh>();
    let count = 0;
    root.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      count++;
      if (o.material.emissive?.getHex()) lights.add(o);
    });
    expect(applyCustomization(root, blank({ fills })).fills, v.id).toBe(count);
    root.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      const part = partOf(root, o);
      if (o.material.color.getHex() !== target ||
          (o.material.emissive?.getHex() ?? 0) !== (lights.has(o) ? target : 0))
        throw new Error(`${v.id} / ${part} / ${o.name} did not take the full finish`);
    });
  }
}, 120000);

it.each([
  ["flying-saucer", "bed", 0x43dfed],
  ["grid-runner", "hood", 0x29e6ff],
  ["grid-runner", "roof", 0x29e6ff],
] as const)("keeps %s %s lights paintable through black, save, reload and animation", async (id, part, from) => {
  const storage = memoryStorage();
  const target = 0xff4400;
  await saveCustomization(id, "Sunset", [
    { part, from, to: 0, tolerance: 0 },
    { part, from: 0, to: target, tolerance: 0 },
  ], [], storage);
  const v = getVehicle(id);
  const root = v.build();
  const glow = partMeshes(root, part).find(m =>
    m.material instanceof T.MeshStandardMaterial && m.material.color.getHex() === from && m.material.emissive.getHex() !== 0
  )!;
  const original = glow.material as T.MeshStandardMaterial;
  applyCustomization(root, activeCustomization(id, storage)!);
  new TruckFireView().reset(root);
  const mat = glow.material as T.MeshStandardMaterial;
  expect(mat.color.getHex()).toBe(target);
  expect(mat.emissive.getHex()).toBe(target);
  expect(mat.opacity).toBe(original.opacity);
  expect(mat.emissiveIntensity).toBe(original.emissiveIntensity);
  v.animate?.(root, 0.7, 12);
  if (id === "grid-runner" && part === "hood")
    expect(mat.emissiveIntensity).not.toBe(original.emissiveIntensity);
  expect(mat.emissive.getHex()).toBe(target);
});

it.each(["monster-truck", "sports-car"])("keeps a precise %s shop fill when the race uses textured materials", async id => {
  await initPhysics();
  const sim = new Simulation("lab");
  try {
    const v = getVehicle(id);
    const hood = partMeshes(v.build(), "hood").find(m =>
      m.material instanceof T.MeshStandardMaterial && m.material.userData.truckColorSlot === "primaryColor"
    )!;
    const from = (hood.material as T.MeshStandardMaterial).color.getHex();
    const root = v.build({ paint: new T.MeshPhysicalMaterial({ color: 0xe65921 }) });
    const to = 0x3a24c6;
    const fill = { part: "hood", from, to, tolerance: 0 };
    expect(applyCustomization(root, blank({ fills: [fill] })).fills).toBeGreaterThan(0);
    const fire = new TruckFireView();
    fire.reset(root);
    sim.setTuning({ primaryColor: 0xaaaaaa });
    fire.update(sim, new T.Vector3());
    const panel = (part: string) => partMeshes(root, part).map(m => m.material as T.MeshStandardMaterial)
      .find(m => m.userData.truckColorSlot === "primaryColor")!;
    expect(panel("hood").color.getHex()).toBe(to);
    expect(panel("door-left").color.getHex()).toBe(0xaaaaaa);
  } finally {
    sim.dispose();
  }
});
