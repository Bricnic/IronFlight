import { beforeAll, expect, it, vi } from "vitest";
import * as T from "three";
import { Simulation, initPhysics } from "../src/simulation";
import { CourseView } from "../src/course-view";
import { applyLavaTier } from "../src/materials";
import {
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomLevel,
} from "../src/custom-level";

beforeAll(initPhysics, 60000);

let serial = 0;
function lavaTrack(withLake: boolean) {
  serial += 1;
  const solids = (
    withLake
      ? [
          {
            id: "lake",
            kind: "lava",
            x: 0,
            y: -5,
            z: 0,
            w: 200,
            h: 1,
            d: 200,
            color: 0xff5500,
          },
        ]
      : [
          {
            id: "ground",
            kind: "ground",
            x: 0,
            y: -0.6,
            z: 0,
            w: 200,
            h: 1.2,
            d: 400,
            color: 0x6d817c,
          },
        ]
  ) as CustomLevel["solids"];
  const level: CustomLevel = {
    name: `Rock Probe ${serial}`,
    mode: "race",
    spawn: { x: 0, y: 2.1, z: 0, yaw: 0 },
    checkpoints: [
      { x: 0, z: 0 },
      { x: 0, z: 100 },
    ],
    solids,
    prefabs: [],
    medals: { gold: 35, silver: 50, bronze: 75 },
  };
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  return track;
}

function stubDom() {
  vi.spyOn(T.TextureLoader.prototype, "load").mockReturnValue(new T.Texture());
  (globalThis as Record<string, unknown>).document = {
    createElement: (tag: string) => {
      if (tag !== "canvas") throw new Error(`stub: ${tag}`);
      const grad = { addColorStop() {} };
      return {
        width: 0,
        height: 0,
        getContext: () =>
          new Proxy(
            {
              measureText: () => ({ width: 10 }),
              createLinearGradient: () => grad,
              createRadialGradient: () => grad,
            },
            {
              get(t, k) {
                if (k in t) return (t as Record<string, unknown>)[k as string];
                return (..._a: unknown[]) => {};
              },
              set() {
                return true;
              },
            },
          ),
      };
    },
  };
}

function start(track: ReturnType<typeof lavaTrack>) {
  const sim = new Simulation("easy");
  sim.startTrack(track.id);
  return sim;
}

function rockInstances(view: CourseView) {
  const out: T.InstancedMesh[] = [];
  view.traverse((o) => {
    if (o instanceof T.InstancedMesh) out.push(o);
  });
  return out;
}

it("renders the lava rock field as one instanced mesh", () => {
  stubDom();
  const sim = start(lavaTrack(true));
  try {
    const view = new CourseView();
    view.update(sim);
    const instanced = rockInstances(view);
    expect(instanced).toHaveLength(1);
    expect(instanced[0].count).toBe(20);
    // Every instance sits on the lake surface (surfaceY -4, bob +/-3).
    const m = new T.Matrix4();
    const p = new T.Vector3();
    for (let i = 0; i < instanced[0].count; i++) {
      instanced[0].getMatrixAt(i, m);
      p.setFromMatrixPosition(m);
      expect(Math.abs(p.x)).toBeLessThanOrEqual(100);
      expect(Math.abs(p.z)).toBeLessThanOrEqual(100);
      expect(p.y).toBeGreaterThan(-8);
      expect(p.y).toBeLessThan(0);
    }
  } finally {
    sim.dispose();
    vi.restoreAllMocks();
  }
});

it("animates rock instances over time without reallocating", () => {
  stubDom();
  const sim = start(lavaTrack(true));
  try {
    const view = new CourseView();
    view.update(sim);
    const before = rockInstances(view);
    expect(before).toHaveLength(1);
    const m0 = new T.Matrix4();
    before[0].getMatrixAt(0, m0);
    sim.run(2, {});
    view.update(sim);
    const after = rockInstances(view);
    expect(after).toHaveLength(1);
    expect(after[0]).toBe(before[0]);
    const m1 = new T.Matrix4();
    after[0].getMatrixAt(0, m1);
    expect(m1.equals(m0)).toBe(false);
  } finally {
    sim.dispose();
    vi.restoreAllMocks();
  }
});

it("builds no rock instances without a bulk lava lake", () => {
  stubDom();
  const sim = start(lavaTrack(false));
  try {
    const view = new CourseView();
    view.update(sim);
    expect(rockInstances(view)).toHaveLength(0);
  } finally {
    sim.dispose();
    vi.restoreAllMocks();
  }
});

it("stashes swappable lava variants on course solids", () => {
  stubDom();
  const sim = start(lavaTrack(true));
  try {
    const view = new CourseView();
    view.update(sim);
    const lake = view.getObjectByName("lake") as T.Mesh;
    expect(lake).toBeDefined();
    const high = lake.userData.lavaHigh as T.Material;
    const low = lake.userData.lavaLow as T.Material;
    expect(high).toBeDefined();
    expect(low).toBeDefined();
    expect((low as T.MeshLambertMaterial).isMeshLambertMaterial).toBe(true);
    expect(low.userData.time).toBe(high.userData.time);
    expect(lake.material).toBe(high);
    applyLavaTier(view, true);
    expect(lake.material).toBe(low);
    applyLavaTier(view, false);
    expect(lake.material).toBe(high);
  } finally {
    sim.dispose();
    vi.restoreAllMocks();
  }
});
