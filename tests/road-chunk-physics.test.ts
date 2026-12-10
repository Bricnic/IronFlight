import { beforeAll, expect, it } from "vitest";
import RAPIER from "@dimforge/rapier3d-compat";
import { Simulation, initPhysics } from "../src/simulation";
import {
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomLevel,
} from "../src/custom-level";

beforeAll(initPhysics, 60000);

let serial = 0;
function quad(
  id: string,
  x: number,
  z: number,
  extra: Record<string, unknown> = {},
) {
  const w = 8;
  const d = 8;
  return {
    id,
    kind: "road",
    x,
    y: -0.5,
    z,
    w,
    h: 1,
    d,
    color: 0x303030,
    texture: "asphalt_02",
    footprint: [
      { x: -w / 2, z: -d / 2 },
      { x: w / 2, z: -d / 2 },
      { x: w / 2, z: d / 2 },
      { x: -w / 2, z: d / 2 },
    ],
    ...extra,
  };
}

function levelWith(solids: ReturnType<typeof quad>[]): CustomLevel {
  serial += 1;
  return {
    name: `Chunk Probe ${serial}`,
    mode: "race",
    spawn: { x: 0, y: 2.1, z: 0, yaw: 0 },
    checkpoints: [
      { x: 0, z: 0 },
      { x: 0, z: 100 },
    ],
    solids: solids as CustomLevel["solids"],
    prefabs: [],
    medals: { gold: 35, silver: 50, bronze: 75 },
  };
}

function start(solids: ReturnType<typeof quad>[]) {
  const track = toTrack(validateCustomLevel(levelWith(solids)));
  registerCustomTrack(track);
  const sim = new Simulation("easy");
  sim.startTrack(track.id);
  return sim;
}

function trimeshes(sim: Simulation) {
  return sim.world.colliders
    .getAll()
    .filter((c) => c.shapeType() === RAPIER.ShapeType.TriMesh);
}

/**
 * Downward road probe. Trimesh containsPoint is unsupported (always false),
 * so coverage is asserted with rays; the truck is excluded like the
 * suspension queries exclude it.
 */
function rayDown(sim: Simulation, x: number, z: number) {
  return sim.world.castRayAndGetNormal(
    new RAPIER.Ray({ x, y: 5, z }, { x: 0, y: -1, z: 0 }),
    10,
    true,
    undefined,
    undefined,
    undefined,
    sim.body,
  );
}

it("merges co-located clipped roads into one trimesh collider", () => {
  const sim = start([quad("a", 0, 0), quad("b", 12, 0)]);
  try {
    const merged = trimeshes(sim);
    expect(merged).toHaveLength(1);
    // Both fragments stay solid through the merged collider.
    sim.run(1, {});
    for (const x of [0, 12]) {
      const hit = rayDown(sim, x, 0);
      expect(hit?.collider.handle).toBe(merged[0].handle);
      expect(hit?.timeOfImpact).toBeCloseTo(5, 1);
      expect(hit?.normal.y).toBeGreaterThan(0.9);
    }
    expect(rayDown(sim, 12, 20)).toBeNull();
    expect(sim.surfaceKind(merged[0].handle)).toBe("road");
  } finally {
    sim.dispose();
  }
});

it("keeps a lone clipped road on the individual convex path", () => {
  const sim = start([quad("solo", 0, 0)]);
  try {
    expect(trimeshes(sim)).toHaveLength(0);
    const road = sim.world.colliders
      .getAll()
      .find((c) => c.containsPoint({ x: 0, y: -0.4, z: 0 }));
    expect(road?.shapeType()).toBe(RAPIER.ShapeType.ConvexPolyhedron);
  } finally {
    sim.dispose();
  }
});

it("excludes piano keys from merging so wheel taps keep their voice", () => {
  const sim = start([
    quad("key", 0, 0, { pianoKey: 0 }),
    quad("b", 12, 0),
  ]);
  try {
    expect(trimeshes(sim)).toHaveLength(0);
  } finally {
    sim.dispose();
  }
});

it("drives and rests on a merged chunk without falling through", () => {
  const sim = start([quad("a", 0, 0), quad("b", 0, 8), quad("c", 0, 16)]);
  try {
    expect(trimeshes(sim)).toHaveLength(1);
    sim.run(2, {});
    const p = sim.body.translation();
    expect(p.y).toBeGreaterThan(0.2);
    expect(p.y).toBeLessThan(2.0);
    const contacts = [0, 1, 2, 3].filter((i) =>
      sim.vehicle.wheelIsInContact(i),
    );
    expect(contacts.length).toBeGreaterThan(0);
    const startZ = sim.body.translation().z;
    let minY = Infinity;
    for (let i = 0; i < 120; i++) {
      sim.step({ throttle: 0.6 });
      minY = Math.min(minY, sim.body.translation().y);
    }
    expect(minY).toBeGreaterThan(-0.5);
    expect(sim.body.translation().z).toBeGreaterThan(startZ + 2);
  } finally {
    sim.dispose();
  }
});

it("rebuilds the chunk when a member is removed live", () => {
  const sim = start([quad("a", 0, 0), quad("b", 12, 0)]);
  try {
    expect(trimeshes(sim)).toHaveLength(1);
    sim.removeSolidCollider("a");
    expect(trimeshes(sim)).toHaveLength(0);
    // The survivor keeps an individual collider covering its quad.
    sim.run(1, {});
    expect(rayDown(sim, 12, 0)?.timeOfImpact).toBeCloseTo(5, 1);
    expect(rayDown(sim, 0, 0)).toBeNull();
  } finally {
    sim.dispose();
  }
});

it("rebuilds the chunk when a member moves live", () => {
  const sim = start([quad("a", 0, 0), quad("b", 12, 0)]);
  try {
    expect(trimeshes(sim)).toHaveLength(1);
    sim.updateSolidCollider({
      ...(quad("a", 4, 0) as unknown as Parameters<
        Simulation["updateSolidCollider"]
      >[0]),
    });
    sim.run(1, {});
    // Quad a moved from x=0 to x=4 (half-extent 4): its old far edge is open.
    expect(rayDown(sim, -3.9, 0)).toBeNull();
    expect(rayDown(sim, 4, 0)?.timeOfImpact).toBeCloseTo(5, 1);
    expect(rayDown(sim, 12, 0)?.timeOfImpact).toBeCloseTo(5, 1);
  } finally {
    sim.dispose();
  }
});
