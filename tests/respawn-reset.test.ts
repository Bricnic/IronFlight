import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import {
  BALLOON,
  BOULDER,
  TRAIN,
} from "../src/dungeon-hazards";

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
) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  level.checkpoints = checkpoints;
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id, "easy", 2);
  return sim;
}

/** Spend one life and wait out the death window; returns after respawn. */
function loseLife(sim: Simulation) {
  sim.damage("chassis-front", 10000);
  sim.run(4.5);
  expect(sim.trackRun!.respawns).toBe(1);
  expect(sim.status).toBe("driving");
}

it("releases a balloon-hooked truck that loses a life", () => {
  const sim = fixture("Balloon Release", [
    { id: "b", kind: "helium-balloon", x: 0, z: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "helium-balloon")!;
    sim.body.setTranslation({ x: 0, y: 2, z: 0 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 120 && !mech().balloon!.hooked; i++)
      sim.step({ brake: 1 });
    expect(mech().balloon!.hooked).toBe(true);
    const events = () =>
      sim.damageEvents.filter((e) => e.source === "helium-balloon").length;
    expect(events()).toBe(1);
    loseLife(sim);
    expect(mech().balloon!.hooked).toBe(false);
    expect(mech().balloon!.popped).toBe(false);
    expect(mech().balloon!.ropeLen).toBe(0);
    const home = mech().body!.translation();
    expect(home.x).toBeCloseTo(0, 3);
    expect(home.y).toBeCloseTo(BALLOON.floatHeight, 0);
    expect(home.z).toBeCloseTo(0, 3);
    const at = sim.body.translation();
    for (let i = 0; i < 60; i++) sim.step({});
    const held = sim.body.translation();
    expect(held.x).toBeCloseTo(at.x, 0);
    expect(held.z).toBeCloseTo(at.z, 0);
    expect(events()).toBe(1);
  } finally {
    sim.dispose();
  }
});

it("re-arms a spent boulder on respawn", () => {
  const sim = fixture("Boulder Rearm", [
    { id: "rock", kind: "boulder", x: 0, z: 60, yaw: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "boulder")!;
    sim.body.setTranslation({ x: 0, y: 2.1, z: 50 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.step({});
    expect(mech().triggered).toBe(true);
    sim.run(1, {});
    loseLife(sim);
    expect(mech().triggered).toBe(false);
    const home = mech().body!.translation();
    expect(home.x).toBeCloseTo(0, 1);
    expect(home.y).toBeCloseTo(BOULDER.radius, 1);
    expect(home.z).toBeCloseTo(60, 1);
    const v = mech().body!.linvel();
    expect(Math.hypot(v.x, v.y, v.z)).toBeLessThan(0.5);
    sim.body.setTranslation({ x: 0, y: 2.1, z: 50 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.step({});
    expect(mech().triggered).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("re-arms a spent train on respawn", () => {
  const sim = fixture("Train Rearm", [
    { id: "t", kind: "train", x: 0, z: 100, yaw: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "train")!;
    sim.body.setTranslation({ x: 0, y: 2, z: 40 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.run(7, { brake: 1 });
    expect(mech().train!.launchedAt).toBeDefined();
    loseLife(sim);
    expect(mech().train!.launchedAt).toBeUndefined();
    const home = mech().body!.translation();
    expect(home.x).toBeCloseTo(-TRAIN.range, 0);
    expect(home.y).toBeCloseTo(TRAIN.height / 2, 1);
    expect(home.z).toBeCloseTo(100, 0);
    sim.run(7, { brake: 1 });
    sim.body.setTranslation({ x: 0, y: 2, z: 40 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.step({});
    expect(mech().train!.launchedAt).toBeDefined();
  } finally {
    sim.dispose();
  }
});

it("keeps a sailed ship sailing across respawn", () => {
  const sim = fixture(
    "Ship Voyage",
    [{ id: "s", kind: "ship", x: 100, z: 40, yaw: Math.PI / 2, trigger: 2 }],
    [
      { x: 0, z: 40 },
      { x: 50, z: 40 },
      { x: 150, z: 40 },
    ],
  );
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "ship")!;
    sim.trackRun!.checkpoint = 2;
    for (let i = 0; i < 120 && mech().ship!.sailed === undefined; i++)
      sim.step({});
    const departedAt = mech().ship!.departedAt;
    expect(departedAt).toBeDefined();
    sim.run(2, {});
    const sailed = mech().ship!.sailed!;
    expect(sailed).toBeGreaterThan(0);
    // Checkpoint progress persists, so the voyage continues on the new life
    // instead of popping the hull back to the dock.
    loseLife(sim);
    expect(mech().ship!.departedAt).toBe(departedAt);
    sim.run(1, {});
    expect(mech().ship!.sailed).toBeGreaterThan(sailed);
  } finally {
    sim.dispose();
  }
});

it("re-arms an exploded mailbox on respawn", () => {
  const sim = fixture("Mailbox Rearm", [
    { id: "mb", kind: "mailbox", x: 0, z: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "mailbox")!;
    sim.body.setTranslation({ x: 5, y: 2, z: 0 }, true);
    for (let i = 0; i < 120 && !sim.dungeon.mailboxHolding; i++)
      sim.step({ brake: 1 });
    expect(sim.dungeon.mailboxHolding).toBe(true);
    sim.run(8, {});
    expect(sim.trackRun!.respawns).toBe(1);
    expect(sim.status).toBe("driving");
    expect(mech().mailbox!.exploded).toBe(false);
    expect(mech().mailbox!.started).toBeUndefined();
    sim.body.setTranslation({ x: 5, y: 2, z: 0 }, true);
    for (let i = 0; i < 120 && !sim.dungeon.mailboxHolding; i++)
      sim.step({ brake: 1 });
    expect(sim.dungeon.mailboxHolding).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("forgets a speed-tube ride on respawn", () => {
  const sim = fixture("Tube Forget", [
    { id: "t", kind: "speed-tube", x: 0, z: -62, yaw: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "speed-tube")!;
    sim.body.setTranslation({ x: 0, y: 2, z: -62 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.step({});
    expect(mech().tube!.inside).toBe(true);
    loseLife(sim);
    expect(mech().tube!.inside).toBe(false);
    for (let i = 0; i < 30; i++) sim.step({});
    const v = sim.body.linvel();
    expect(Math.hypot(v.x, v.z)).toBeLessThan(1);
    expect(
      sim.damageEvents.filter((e) => e.source === "speed-tube"),
    ).toHaveLength(0);
  } finally {
    sim.dispose();
  }
});

it("returns a fled bat on respawn", () => {
  const sim = fixture("Bat Return", [
    { id: "bat", kind: "cave-bat", x: 0, z: 0 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "cave-bat")!;
    sim.body.setTranslation({ x: 5, y: 2, z: 0 }, true);
    sim.step({});
    expect(mech().bat!.fled).toBe(true);
    loseLife(sim);
    expect(mech().bat!.fled).toBe(false);
    sim.body.setTranslation({ x: 5, y: 2, z: 0 }, true);
    sim.step({});
    expect(mech().bat!.fled).toBe(true);
  } finally {
    sim.dispose();
  }
});
