import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  DUNGEON_PREFAB_KINDS,
  PREFAB_KINDS,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
  type CustomSolid,
} from "../src/custom-level";
import { dungeonHazards, SHIP } from "../src/dungeon-hazards";
import { buildDungeonModel } from "../src/dungeon-view";

beforeAll(initPhysics);

beforeEach(() => {
  const ctx = {
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 10 }),
  };
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ctx,
    }),
    createElementNS: () => ({
      addEventListener: () => {},
      removeEventListener: () => {},
      src: "",
    }),
  });
});

function fixture(
  name: string,
  prefabs: CustomPrefab[],
  checkpoints = [{ x: 0, z: 40 }],
  lives?: number,
  solids: CustomSolid[] = [],
) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  level.checkpoints = checkpoints;
  level.solids.push(...solids);
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  if (lives === undefined) sim.startTrack(track.id);
  else sim.startTrack(track.id, "easy", lives);
  return sim;
}

it("registers the shipyard prefabs with their options", () => {
  for (const kind of ["pelican", "anchor", "ship"]) {
    expect(PREFAB_KINDS).toContain(kind);
    expect(DUNGEON_PREFAB_KINDS).toContain(kind);
  }
  const spots = [
    { x: 0, z: 0 },
    { x: 10, z: 0 },
    { x: 0, z: 10 },
  ];
  const level = validateCustomLevel({
    ...blankLevel("Shipyard Options"),
    prefabs: [
      { id: "p", kind: "pelican", x: 0, z: 0, spots, seed: 7 },
      { id: "a", kind: "anchor", x: 0, z: 0, yaw: 1 },
      { id: "s", kind: "ship", x: 0, z: 0, trigger: 2 },
    ],
  });
  const kinds = dungeonHazards(toTrack(level)).map((h) => h.kind);
  expect(kinds).toEqual(["pelican", "anchor", "ship"]);
  expect(() =>
    validateCustomLevel({
      ...blankLevel("Bad Spots"),
      prefabs: [{ id: "p", kind: "pelican", x: 0, z: 0, spots: [{ x: 0, z: 0 }] }],
    }),
  ).toThrow(/spots/);
  expect(() =>
    validateCustomLevel({
      ...blankLevel("Bad Trigger"),
      prefabs: [{ id: "s", kind: "ship", x: 0, z: 0, trigger: 0 }],
    }),
  ).toThrow(/trigger/);
});

it("builds a model for every shipyard kind", () => {
  for (const kind of ["pelican", "anchor", "ship"] as const) {
    const model = buildDungeonModel({
      id: kind,
      kind,
      x: 0,
      z: 0,
      phase: 0,
    });
    expect(model.triangles, kind).toBeGreaterThan(0);
  }
});

it("picks the same three spots for the same seed", () => {
  const gates = [
    { x: 0, z: 40 },
    { x: 30, z: 60 },
    { x: -30, z: 80 },
    { x: 0, z: 100 },
  ];
  const sims = [1, 2].map((n) =>
    fixture(`Pelican Seed ${n}`, [{ id: "p", kind: "pelican", x: 0, z: 0, seed: 42 }], gates),
  );
  try {
    const spots = sims.map(
      (sim) => sim.dungeon.mechanisms.find((m) => m.h.kind === "pelican")!.pelican!.spots,
    );
    expect(spots[0]).toEqual(spots[1]);
    expect(spots[0]).toHaveLength(3);
    for (const s of spots[0])
      expect(gates.some((g) => g.x === s.x && g.z === s.z)).toBe(true);
  } finally {
    sims.forEach((sim) => sim.dispose());
  }
});

it("holds cargo crates clear of the white side rails", () => {
  // Crate outer faces must stop short of the rail inner faces on both rows:
  // flush faces depth-tie and the rail bleeds through the crates.
  const crateOuter = SHIP.cargo.x + SHIP.cargo.w / 2;
  const railInner = SHIP.w / 2 - SHIP.railT;
  expect(railInner - crateOuter).toBeGreaterThan(0.15);
});

it("guards each perch 3 s then flies the rotation", () => {
  const spots = [
    { x: -30, z: 0 },
    { x: 30, z: 0 },
    { x: 0, z: 40 },
  ];
  const sim = fixture("Pelican Rotation", [
    { id: "p", kind: "pelican", x: 0, z: 0, spots, seed: 1 },
  ]);
  try {
    const pel = () => sim.dungeon.mechanisms.find((m) => m.h.kind === "pelican")!.pelican!;
    expect(pel().phase).toBe("guard");
    const first = pel().index;
    // Still guarding just before 3 s, airborne just after.
    for (let i = 0; i < Math.round(2.9 * 120); i++) sim.step({ brake: 1 });
    expect(pel().phase).toBe("guard");
    expect(pel().pos.y).toBe(0);
    for (let i = 0; i < Math.round(0.5 * 120); i++) sim.step({ brake: 1 });
    expect(pel().phase).not.toBe("guard");
    expect(pel().pos.y).toBeGreaterThan(0);
    // Lands on the next perch and guards again.
    for (let i = 0; i < 1200 && pel().phase !== "guard"; i++) sim.step({ brake: 1 });
    expect(pel().phase).toBe("guard");
    expect(pel().index).toBe((first + 1) % 3);
    const spot = spots[pel().index];
    expect(pel().pos.x).toBeCloseTo(spot.x, 3);
    expect(pel().pos.z).toBeCloseTo(spot.z, 3);
  } finally {
    sim.dispose();
  }
});

it("bills a truck in range while perched, never while flying", () => {
  const spots = [
    { x: -30, z: 0 },
    { x: 30, z: 0 },
    { x: 0, z: 40 },
  ];
  const sim = fixture("Pelican Bite", [
    { id: "p", kind: "pelican", x: 0, z: 0, spots, seed: 1, yaw: 0 },
  ]);
  try {
    const mech = () => sim.dungeon.mechanisms.find((m) => m.h.kind === "pelican")!;
    const pel = () => mech().pelican!;
    const spot = spots[pel().index];
    // One car length ahead of the bill: inside aggro range, facing the truck.
    sim.body.setTranslation({ x: spot.x, y: 2, z: spot.z + 4 }, true);
    for (let i = 0; i < 600 && sim.status === "driving"; i++) sim.step({ brake: 1 });
    expect(mech().contacts).toBeGreaterThanOrEqual(1);
    expect(sim.status).toBe("wrecked");
    expect(sim.damageEvents.some((e) => e.source === "pelican")).toBe(true);
  } finally {
    sim.dispose();
  }
  const fly = fixture("Pelican Flyby", [
    { id: "p", kind: "pelican", x: 0, z: 0, spots, seed: 1, yaw: 0 },
  ]);
  try {
    const mech = () => fly.dungeon.mechanisms.find((m) => m.h.kind === "pelican")!;
    const pel = () => mech().pelican!;
    // Park under the flight path: no bite may start while airborne.
    const from = spots[pel().index];
    const to = spots[(pel().index + 1) % 3];
    fly.body.setTranslation(
      { x: (from.x + to.x) / 2, y: 2, z: (from.z + to.z) / 2 },
      true,
    );
    let sawFlight = false;
    for (let i = 0; i < 2400 && fly.status === "driving"; i++) {
      fly.step({ brake: 1 });
      if (pel().phase !== "guard") {
        sawFlight = true;
        expect(pel().bite).toBeUndefined();
      } else if (sawFlight) break;
    }
    expect(sawFlight).toBe(true);
    expect(mech().contacts).toBe(0);
  } finally {
    fly.dispose();
  }
});

it("hooks chain touches and winches full-throttle trucks into the drink", () => {
  const sim = fixture("Anchor Dunk", [
    { id: "w", kind: "water", x: 40, z: 0 },
    { id: "a", kind: "anchor", x: 0, z: 0, yaw: Math.PI / 2 },
  ]);
  try {
    const mech = () => sim.dungeon.mechanisms.find((m) => m.h.kind === "anchor")!;
    // Park on the ground chain halfway to the road, facing away from the water.
    sim.body.setTranslation({ x: 6, y: 2, z: 0 }, true);
    sim.body.setRotation({ x: 0, y: Math.sin(-Math.PI / 4), z: 0, w: Math.cos(-Math.PI / 4) }, true);
    for (let i = 0; i < 240 && !mech().anchor!.fired; i++) sim.step({ brake: 1 });
    expect(mech().anchor!.fired).toBe(true);
    expect(sim.damageEvents.some((e) => e.source === "anchor")).toBe(true);
    // Floor it away from the water: the winch still dunks the truck.
    const startX = sim.body.translation().x;
    for (let i = 0; i < 2400 && sim.status === "driving"; i++)
      sim.step({ throttle: 1 });
    expect(sim.body.translation().x).toBeGreaterThan(startX + 10);
    expect(sim.status).toBe("wrecked");
  } finally {
    sim.dispose();
  }
});

/** Park on the anchor chain until the hook fires; returns the mechanism. */
function fireAnchor(sim: Simulation) {
  const mech = sim.dungeon.mechanisms.find((m) => m.h.kind === "anchor")!;
  sim.body.setTranslation({ x: 6, y: 2, z: 0 }, true);
  for (let i = 0; i < 240 && !mech.anchor!.fired; i++) sim.step({ brake: 1 });
  expect(mech.anchor!.fired).toBe(true);
  return mech;
}

const ANCHOR_AT_ORIGIN: CustomPrefab = {
  id: "a",
  kind: "anchor",
  x: 0,
  z: 0,
  yaw: Math.PI / 2,
};

it("dunks hooked trucks into the nearest slime solid", () => {
  const sim = fixture(
    "Anchor Slime",
    [ANCHOR_AT_ORIGIN, { id: "w", kind: "water", x: 80, z: 0 }],
    [{ x: 0, z: 40 }],
    undefined,
    [
      {
        id: "slime-1",
        kind: "slime",
        x: 36,
        y: -0.2,
        z: 10,
        w: 20,
        h: 0.5,
        d: 20,
        color: 0x4a7a2a,
      },
    ],
  );
  try {
    expect(fireAnchor(sim).anchor!.target).toEqual({ x: 36, z: 10 });
  } finally {
    sim.dispose();
  }
});

it("dunks hooked trucks into the nearest lava solid", () => {
  const sim = fixture(
    "Anchor Lava",
    [ANCHOR_AT_ORIGIN, { id: "w", kind: "water", x: 90, z: 0 }],
    [{ x: 0, z: 40 }],
    undefined,
    [
      {
        id: "lava-1",
        kind: "lava",
        x: -40,
        y: -0.2,
        z: 6,
        w: 20,
        h: 0.5,
        d: 20,
        color: 0xa82300,
      },
    ],
  );
  try {
    expect(fireAnchor(sim).anchor!.target).toEqual({ x: -40, z: 6 });
  } finally {
    sim.dispose();
  }
});

it("still prefers the closest water when no slime or lava is nearer", () => {
  const sim = fixture(
    "Anchor Water",
    [ANCHOR_AT_ORIGIN, { id: "w", kind: "water", x: 25, z: 0 }],
    [{ x: 0, z: 40 }],
    undefined,
    [
      {
        id: "slime-1",
        kind: "slime",
        x: 80,
        y: -0.2,
        z: 0,
        w: 20,
        h: 0.5,
        d: 20,
        color: 0x4a7a2a,
      },
    ],
  );
  try {
    expect(fireAnchor(sim).anchor!.target).toEqual({ x: 25, z: 0 });
  } finally {
    sim.dispose();
  }
});

it("carries hooked trucks all the way into lava", () => {
  const sim = fixture(
    "Anchor Lava Dunk",
    [ANCHOR_AT_ORIGIN],
    [{ x: 0, z: 40 }],
    undefined,
    [
      {
        id: "lava-1",
        kind: "lava",
        x: 48,
        y: -0.2,
        z: 26,
        w: 20,
        h: 0.5,
        d: 20,
        color: 0xa82300,
      },
    ],
  );
  try {
    fireAnchor(sim);
    for (let i = 0; i < 2400 && sim.status === "driving"; i++)
      sim.step({ throttle: 1 });
    expect(sim.status).toBe("wrecked");
    const p = sim.body.translation();
    expect(Math.abs(p.x - 48)).toBeLessThan(10);
    expect(Math.abs(p.z - 26)).toBeLessThan(10);
  } finally {
    sim.dispose();
  }
});

it("dunks hooked trucks fully under a sunken slime pool", () => {
  // Open pit like Slime Jumps: the lake sits below the driving level with
  // no ground slab over it, so only the dunk depth decides the outcome.
  const level = blankLevel("Anchor Sunken Slime");
  level.prefabs = [ANCHOR_AT_ORIGIN];
  level.checkpoints = [{ x: 0, z: 40 }];
  level.solids = level.solids.filter(
    (s) => s.kind !== "ground" && s.kind !== "road",
  );
  level.solids.push(
    {
      id: "pad",
      kind: "ground",
      x: 0,
      y: -0.6,
      z: -10,
      w: 40,
      h: 1.2,
      d: 40,
      color: 0x6d817c,
      texture: "grass_ground",
    },
    {
      id: "slime-1",
      kind: "slime",
      x: 36,
      y: -10,
      z: 10,
      w: 20,
      h: 1,
      d: 20,
      color: 0x4a7a2a,
    },
  );
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  try {
    // Slime Jumps geometry: surface at -9.5, absolute -4 would hover above it.
    expect(fireAnchor(sim).anchor!.dunkY).toBe(-9.5 - 6);
    let minY = Infinity;
    for (let i = 0; i < 2400 && sim.status === "driving"; i++) {
      sim.step({ throttle: 1 });
      minY = Math.min(minY, sim.body.translation().y);
    }
    expect(sim.status).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "slime"),
      "slime makes the kill",
    ).toBe(true);
    // Dragged down into contact instead of dangling above the surface.
    expect(minY).toBeLessThan(-8);
  } finally {
    sim.dispose();
  }
});

it("dunks surface water just under its kill volume", () => {
  const sim = fixture("Anchor Water Depth", [
    ANCHOR_AT_ORIGIN,
    { id: "w", kind: "water", x: 40, z: 0 },
  ]);
  try {
    expect(fireAnchor(sim).anchor!.dunkY).toBeCloseTo(2.7 - 6, 5);
  } finally {
    sim.dispose();
  }
});

it("falls back to the classic sink depth with no liquid around", () => {
  const sim = fixture("Anchor Fallback", [ANCHOR_AT_ORIGIN]);
  try {
    const mech = fireAnchor(sim);
    expect(mech.anchor!.target.x).toBe(30);
    expect(mech.anchor!.target.z).toBeCloseTo(0, 5);
    expect(mech.anchor!.dunkY).toBe(-4);
  } finally {
    sim.dispose();
  }
});

it("releases a hooked truck that loses a life, so the next life starts free", () => {
  const sim = fixture(
    "Anchor Release",
    [ANCHOR_AT_ORIGIN, { id: "w", kind: "water", x: 40, z: 0 }],
    [{ x: 0, z: 40 }],
    2,
  );
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "anchor")!;
    fireAnchor(sim);
    const anchorEvents = () =>
      sim.damageEvents.filter((e) => e.source === "anchor").length;
    expect(anchorEvents()).toBe(1);
    sim.damage("chassis-front", 10000);
    sim.run(4.5);
    expect(sim.trackRun!.respawns).toBe(1);
    expect(sim.status).toBe("driving");
    expect(mech().anchor!.fired).toBe(false);
    expect(mech().anchor!.ropeLen).toBe(0);
    const home = mech().body!.translation();
    expect(home.x).toBeCloseTo(0, 3);
    expect(home.z).toBeCloseTo(0, 3);
    const at = sim.body.translation();
    expect(at.x).toBeCloseTo(0, 0);
    expect(at.z).toBeCloseTo(-40, 0);
    for (let i = 0; i < 60; i++) sim.step({});
    const held = sim.body.translation();
    expect(held.x).toBeCloseTo(at.x, 0);
    expect(held.z).toBeCloseTo(at.z, 0);
    expect(anchorEvents()).toBe(1);
  } finally {
    sim.dispose();
  }
});

it("sails the ship on its trigger and holds at the end of the channel", () => {
  const sim = fixture(
    "Ship Departure",
    [{ id: "s", kind: "ship", x: 100, z: 40, yaw: Math.PI / 2, trigger: 2 }],
    [
      { x: 0, z: 40 },
      { x: 50, z: 40 },
      { x: 150, z: 40 },
    ],
  );
  try {
    const mech = () => sim.dungeon.mechanisms.find((m) => m.h.kind === "ship")!;
    const sx = () => mech().body!.translation().x;
    expect(sx()).toBeCloseTo(100, 3);
    for (let i = 0; i < 120; i++) sim.step({});
    expect(sx()).toBeCloseTo(100, 3);
    sim.trackRun!.checkpoint = 2;
    for (let i = 0; i < 600; i++) sim.step({});
    const sailed = sx() - 100;
    expect(sailed).toBeGreaterThan(10);
    expect(sailed).toBeLessThanOrEqual(SHIP.distance + 0.01);
    for (let i = 0; i < 3000; i++) sim.step({});
    expect(sx() - 100).toBeCloseTo(SHIP.distance, 1);
  } finally {
    sim.dispose();
  }
});

it("carries a truck parked on deck out to sea", () => {
  const sim = fixture("Ship Riders", [
    { id: "s", kind: "ship", x: 100, z: 40, yaw: Math.PI / 2, trigger: 1 },
  ]);
  try {
    // Park mid-deck in the starboard lane.
    sim.body.setTranslation({ x: 102, y: SHIP.deckY + 2, z: 40 }, true);
    for (let i = 0; i < 120; i++) sim.step({ brake: 1 });
    const deckY = sim.body.translation().y;
    expect(deckY).toBeGreaterThan(SHIP.deckY);
    expect(deckY).toBeLessThan(SHIP.deckY + 3);
    sim.trackRun!.checkpoint = 1;
    for (let i = 0; i < 1200; i++) sim.step({ brake: 1 });
    const car = sim.body.translation();
    const ship = sim.dungeon.mechanisms.find((m) => m.h.kind === "ship")!.body!.translation();
    // Still aboard, sailing with the ship (sub-2 slip over the voyage).
    expect(car.y).toBeGreaterThan(SHIP.deckY);
    expect(Math.abs(car.x - 102 - (ship.x - 100))).toBeLessThan(2);
  } finally {
    sim.dispose();
  }
});

it("ocean sinks slow trucks with no boost, rails or walls", () => {
  const sim = fixture("Ocean Swim", [{ id: "o", kind: "ocean", x: 0, z: 0 }]);
  try {
    const m = sim.comic.mechanisms.find((m) => m.h.kind === "ocean")!;
    expect(m.sensors, "main sensor only, no boost").toHaveLength(1);
    expect(m.colliders, "floor only, no rims or walls").toHaveLength(1);
    sim.body.setTranslation({ x: 0, y: 2.1, z: 0 }, true);
    sim.run(3.5);
    expect(m.contacts).toBeGreaterThan(0);
    expect(sim.status).toBe("wrecked");
  } finally {
    sim.dispose();
  }
});

it("exposes perch, rope and departure state in snapshots", () => {
  const sim = fixture("Shipyard Snapshot", [
    { id: "p", kind: "pelican", x: 0, z: 0, seed: 3 },
    { id: "a", kind: "anchor", x: 20, z: 0 },
    { id: "s", kind: "ship", x: 100, z: 40, trigger: 1 },
  ]);
  try {
    const hazards = sim.snapshot().dungeon.hazards;
    const pelican = hazards.find((h) => h.kind === "pelican")!;
    expect(pelican.perch).toBeGreaterThanOrEqual(0);
    expect(pelican.flying).toBe(false);
    expect(hazards.find((h) => h.kind === "anchor")!.fired).toBe(false);
    expect(hazards.find((h) => h.kind === "ship")!.departed).toBe(false);
  } finally {
    sim.dispose();
  }
});
