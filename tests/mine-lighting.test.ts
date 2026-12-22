import * as T from "three";
import { expect, it } from "vitest";
import { MineView } from "../src/mine-view";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
} from "../src/custom-level";
import { MineLighting, PrefabLights } from "../src/prefab-lights";

function gallery() {
  const level = blankLevel("Long gallery");
  for (let i = 0; i < 30; i++)
    for (const side of [-1, 1]) {
      level.prefabs.push({
        id: i + "/" + side,
        kind: "mine-torch",
        x: 14.5 * side,
        y: 4,
        z: i * 20,
        yaw: (-side * Math.PI) / 2,
      });
    }
  return level;
}

it.each([false, true])("primes and reuses blast buffers with a constant light count (torches %s)", async torches => {
  await initPhysics();
  const level = torches ? gallery() : blankLevel("Barrels");
  level.prefabs.push({ id: "nitro", kind: "nitro-barrel", x: 0, z: -40 },
    { id: "tnt", kind: "tnt-pile", x: 10, z: -40 });
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation(), view = new MineView();
  const lights = () => {
    const result: T.Object3D[] = [];
    view.traverseVisible(o => { if (o instanceof T.PointLight) result.push(o); });
    return result;
  };
  try {
    sim.startTrack(track.id);
    view.update(sim);
    view.prepareCutscenes(false, () => {}, () => {});
    const fx = view.getObjectByName("nitro-explosion")!;
    const batches = fx.children as T.InstancedMesh[];
    const initial = lights();
    expect(batches).toHaveLength(2);
    expect(batches.every(m => m.isInstancedMesh && m.count === 1)).toBe(true);
    const buffers = batches.map(m => m.instanceMatrix);
    view.update(sim);
    expect(fx.visible).toBe(false);
    sim.step({});
    expect(sim.status).toBe("wrecked");
    view.update(sim);
    expect(fx.visible).toBe(true);
    expect(batches.map(m => m.count)).toEqual([44, 44]);
    view.update(sim, true);
    expect(batches.map(m => m.count)).toEqual([18, 18]);
    batches.forEach((m, i) => expect(m.instanceMatrix).toBe(buffers[i]));
    expect(lights()).toEqual(initial);
    if (torches) expect(view.lighting!.flashes).toHaveLength(1);
    sim.run(1.5);
    view.update(sim);
    expect(fx.visible).toBe(false);
    expect(lights()).toEqual(initial);
  } finally {
    sim.dispose();
  }
});

it.each([6, 8, 12])(
  "keeps %i shader slots through darkness, bends, a pickup, flashes and teleports",
  (budget) => {
    const level = gallery();
    level.prefabs.push({ kind: "gold-star", id: "star", x: 0, y: 2, z: 90 });
    const mine = new MineLighting(level),
      pool = new PrefabLights();
    const visible = () =>
      pool.children.filter((o) => o.visible) as T.PointLight[];
    const focus = new T.Vector3();
    const stars = new Set<string>();
    const render = (z: number) =>
      pool.update(
        level.prefabs,
        focus.set(0, 2, z),
        undefined,
        level.solids,
        mine,
        budget,
        stars,
      );
    render(-500);
    expect(pool.inspect()).toEqual([]);
    const slots = visible();
    expect(slots).toHaveLength(budget);
    expect(slots.every((l) => !l.castShadow && l.intensity === 0)).toBe(true);
    mine.aim.z = 1;
    for (let z = -100; z < 230; z += 5) {
      render(z);
      expect(visible()).toHaveLength(budget);
      expect(visible().every((l, i) => l === slots[i])).toBe(true);
      if (z === 80) {
        expect(pool.inspect().some((s) => s.id === "star")).toBe(true);
        stars.add("star");
        mine.flashes.push(new T.PointLight(0x66ff33, 1000, 28));
      }
      if (z === 85) {
        expect(pool.inspect().some((s) => s.id === "star")).toBe(false);
        expect(slots.at(-1)?.intensity).toBe(1000);
        mine.flashes.length = 0;
      }
    }
    render(500);
    expect(pool.inspect().every((p) => p.position[2] > 360)).toBe(true);
    render(1000);
    expect(visible()).toHaveLength(budget);
    expect(slots.every((l) => l.intensity === 0)).toBe(true);
    expect(pool.inspect()).toEqual([]);
    pool.update([], focus);
    expect(visible()).toHaveLength(0);
  },
);
it("fades the outer pair and preserves the nearest flame transform, tint and lux", () => {
  const level = gallery();
  const mine = new MineLighting(level);
  const pool = new PrefabLights();
  const sample = (z: number) => {
    pool.update(level.prefabs, new T.Vector3(0, 4, z), undefined, [], mine, 6);
    return pool.inspect();
  };
  const torch = sample(100).find((p) => p.id === "5/1")!;
  expect(torch.position[0]).toBeCloseTo(13.67);
  expect(torch.position[1]).toBeCloseTo(5.37);
  expect(torch.color).toBe(0xff973e);
  expect(torch.lumens / (4 * Math.PI)).toBeCloseTo(15000);
  expect(sample(109).find((p) => p.id === "4/1")!.lumens).toBeLessThan(
    torch.lumens * 0.25,
  );
  expect(sample(112).some((p) => p.id === "4/1")).toBe(false);
});
it("resizes on a quality switch and ignores invisible and disconnected sconces", () => {
  const level = gallery();
  level.prefabs[0].invisible = true;
  level.prefabs[1].lightLumens = 0;
  const pool = new PrefabLights(),
    mine = new MineLighting(level);
  for (const budget of [12, 6, 8, 12]) {
    pool.update(level.prefabs, new T.Vector3(), undefined, [], mine, budget);
    expect(pool.children.filter((o) => o.visible)).toHaveLength(budget);
    expect(pool.inspect().some((p) => p.id.startsWith("0/"))).toBe(false);
  }
});

it("reuses nearby models after a teleport and restores full geometry after Low", async () => {
  await initPhysics();
  const track = toTrack(validateCustomLevel(gallery()));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  const view = new MineView();
  function draw(z: number, simple: boolean) {
    sim.body.setTranslation({ x: 0, y: 2, z }, true);
    view.update(sim, simple, 52);
    return view.children.filter((o) => o.name.includes("/") && o.visible);
  }
  function triangles(model: T.Object3D) {
    let count = 0;
    model.traverse((o) => {
      if (o instanceof T.Mesh)
        count +=
          (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
    });
    return count;
  }
  try {
    const first = draw(100, true);
    expect(first.length).toBeLessThan(20);
    const low = triangles(first[0]);
    const next = draw(440, true);
    expect(first[0]).toBe(next[0]);
    expect(next.every((o) => Math.abs(o.position.z - 440) < 85)).toBe(true);
    expect(new Set(next.map((o) => o.name)).size).toBe(next.length);
    expect(draw(2000, true)).toHaveLength(0);
    const restored = draw(440, false);
    expect(triangles(restored[0])).toBeGreaterThan(3 * low);
    expect(restored[0].getObjectByName("flame")).toBeDefined();
  } finally {
    sim.dispose();
  }
});

it("prepares the train once and waits for enabled portals before priming their effects", async () => {
  await initPhysics();
  const level = gallery();
  level.solids.push({
    ...level.solids[0],
    id: "lift-trigger",
    kind: "trigger",
    script: "mine-train.ts",
  });
  level.prefabs.push(
    { id: "train", kind: "mine-train", x: 0, z: 500 },
    { id: "entry", kind: "magic-portal", x: 0, z: 50 },
    { id: "exit", kind: "magic-portal-exit", x: 0, z: 200 },
  );
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  const view = new MineView();
  const prepared: string[] = [];
  const record = (o: T.Object3D) => prepared.push(o.name);
  function draw(enabled: boolean) {
    view.update(sim);
    view.prepareCutscenes(enabled, record, record);
  }
  try {
    sim.startTrack(track.id);
    draw(false);
    draw(false);
    expect(prepared).toEqual(["train"]);
    draw(true);
    expect(prepared).toEqual(["train", "entry", "exit"]);
    const fx = view.children.find((o) => o instanceof T.Points) as T.Points;
    expect(fx.visible).toBe(true);
    expect(fx.geometry.getAttribute("size").array.every((v) => v === 0)).toBe(true);
    draw(true);
    expect(fx.visible).toBe(false);
    expect(prepared).toHaveLength(3);
  } finally {
    sim.dispose();
  }
});
