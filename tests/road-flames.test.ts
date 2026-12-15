import { beforeAll, expect, it, vi } from "vitest";
import * as T from "three";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  DUNGEON_PREFAB_KINDS,
  PREFAB_KINDS,
  prefabSection,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import {
  DUNGEON_STRIKE,
  ROAD_FLAMES,
  dungeonHazards,
} from "../src/dungeon-hazards";
import { buildDungeonModel } from "../src/dungeon-view";

beforeAll(initPhysics);

// Headless canvas/texture loads need a fake document for the warning label.
const fake2d = () =>
  new Proxy(
    { measureText: () => ({ width: 10 }) },
    {
      get: (t, p) =>
        p in t ? (t as Record<string | symbol, unknown>)[p] : () => {},
      set: () => true,
    },
  );
vi.stubGlobal("document", {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: fake2d,
  }),
  createElementNS: () => ({
    addEventListener: () => {},
    removeEventListener: () => {},
    src: "",
  }),
});

function fixture(prefabs: CustomPrefab[], name: string) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  level.spawn = { x: 0, y: 2.1, z: 40, yaw: Math.PI };
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  return sim;
}

it("registers road flames as a dangerous drive-through burn patch", () => {
  for (const list of [PREFAB_KINDS, DUNGEON_PREFAB_KINDS])
    expect(list).toContain("road-flames");
  expect(prefabSection("road-flames")).toBe("dangerous");
  expect(
    (DUNGEON_STRIKE as Record<string, unknown>)["road-flames"],
  ).toBeUndefined();
  expect(ROAD_FLAMES).toEqual({ radius: 5, dy: 3, dps: 0.4 });
  const level = validateCustomLevel({
    ...blankLevel("Flames Parking"),
    prefabs: [{ id: "flames", kind: "road-flames", x: 0, z: 0, y: 0, yaw: 0.5 }],
  });
  expect(dungeonHazards(toTrack(level)).map((h) => h.kind)).toEqual([
    "road-flames",
  ]);
});

it("builds a detailed flaming model headlessly", () => {
  const model = buildDungeonModel({
    id: "test-flames",
    kind: "road-flames",
    x: 0,
    z: 0,
    phase: 0,
  });
  expect(model.pivots).toHaveLength(5);
  expect(model.triangles).toBeGreaterThan(100);
  let labels = 0;
  model.root.traverse((o) => {
    if (o instanceof T.Sprite) labels++;
  });
  expect(labels).toBe(1);
});

it("burns parked trucks at 40% integrity per second with no colliders", () => {
  const sim = fixture(
    [{ id: "flames", kind: "road-flames", x: 0, z: 0 }],
    "Flames Burn",
  );
  try {
    const mechanisms = sim.dungeon.mechanisms.filter(
      (m) => m.h.kind === "road-flames",
    );
    expect(mechanisms).toHaveLength(1);
    expect(mechanisms[0].colliders).toHaveLength(0);
    sim.body.setTranslation({ x: 0, y: 2.1, z: 0 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.run(1);
    expect(sim.status).toBe("driving");
    expect(sim.fireDamageTaken).toBeCloseTo(0.4, 1);
    expect(sim.snapshot().integrity).toBeCloseTo(0.6, 1);
  } finally {
    sim.dispose();
  }
});

it("leaves trucks outside the patch alone", () => {
  const sim = fixture(
    [{ id: "flames", kind: "road-flames", x: 0, z: 0 }],
    "Flames Calm",
  );
  try {
    sim.body.setTranslation({ x: 8, y: 2.1, z: 0 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.run(1);
    expect(sim.fireDamageTaken).toBe(0);
    expect(sim.snapshot().integrity).toBe(1);
  } finally {
    sim.dispose();
  }
});
