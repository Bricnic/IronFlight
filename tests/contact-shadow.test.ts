import { beforeAll, expect, it } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomLevel,
} from "../src/custom-level";

beforeAll(initPhysics, 60000);

let serial = 0;
type Solid = CustomLevel["solids"][number];
function road(id: string, x = 0, z = 0): Solid {
  return {
    id,
    kind: "road",
    x,
    y: -0.5,
    z,
    w: 8,
    h: 1,
    d: 8,
    color: 0x303030,
    texture: "asphalt_02",
  } as Solid;
}

function levelWith(solids: Solid[]): CustomLevel {
  serial += 1;
  return {
    name: `Shadow Probe ${serial}`,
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
}

function start(solids: Solid[]) {
  const track = toTrack(validateCustomLevel(levelWith(solids)));
  registerCustomTrack(track);
  const sim = new Simulation("easy");
  sim.startTrack(track.id);
  // A few ticks so the query pipeline sees freshly built colliders.
  sim.run(0.1, {});
  return sim;
}

it("returns the road top below a point", () => {
  const sim = start([road("a")]);
  try {
    expect(sim.groundBelow(0, 3, 0)).toBeCloseTo(0, 2);
  } finally {
    sim.dispose();
  }
});

it("returns null past max range", () => {
  const sim = start([road("a")]);
  try {
    expect(sim.groundBelow(0, 3, 0, 1)).toBeNull();
    expect(sim.groundBelow(50, 3, 50)).toBeNull();
  } finally {
    sim.dispose();
  }
});

it("grounds over lava sensors", () => {
  const sim = start([
    {
      id: "pool",
      kind: "lava",
      x: 0,
      y: -1.5,
      z: 0,
      w: 20,
      h: 1,
      d: 20,
      color: 0xff5500,
    } as Solid,
  ]);
  try {
    expect(sim.groundBelow(0, 3, 0)).toBeCloseTo(-1, 2);
  } finally {
    sim.dispose();
  }
});

it("skips downward faces to the floor below", () => {
  const sim = start([
    { ...road("deck"), y: 4.5 },
    {
      id: "floor",
      kind: "ground",
      x: 0,
      y: -0.5,
      z: 0,
      w: 30,
      h: 1,
      d: 30,
      color: 0x6d817c,
    } as Solid,
  ]);
  try {
    // From under the deck: the underside faces down, so the floor wins.
    expect(sim.groundBelow(0, 3, 0)).toBeCloseTo(0, 2);
    // From above the deck: the deck top wins.
    expect(sim.groundBelow(0, 8, 0)).toBeCloseTo(5, 2);
  } finally {
    sim.dispose();
  }
});

it("sees through the truck to the road", () => {
  const sim = start([road("a")]);
  try {
    // Straight through the settled truck body: the road top still wins.
    expect(sim.groundBelow(0, 5, 0)).toBeCloseTo(0, 2);
  } finally {
    sim.dispose();
  }
});

it("grounds on merged chunk trimeshes", () => {
  const w = 8;
  const d = 8;
  const footprint = [
    { x: -w / 2, z: -d / 2 },
    { x: w / 2, z: -d / 2 },
    { x: w / 2, z: d / 2 },
    { x: -w / 2, z: d / 2 },
  ];
  const sim = start([
    { ...road("a", 0, 0), footprint } as Solid,
    { ...road("b", 12, 0), footprint } as Solid,
  ]);
  try {
    expect(sim.groundBelow(0, 3, 0)).toBeCloseTo(0, 2);
    expect(sim.groundBelow(12, 3, 0)).toBeCloseTo(0, 2);
  } finally {
    sim.dispose();
  }
});
