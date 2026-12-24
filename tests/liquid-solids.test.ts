import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomSolid,
} from "../src/custom-level";
import { EditorStore } from "../src/editor-state";
import { commonProperty, editableProperties } from "../src/editor-properties";
import { officialFileTracks } from "../src/official-levels";
import { nearestLiquid } from "../src/dungeon-hazards";
import { initPhysics, Simulation } from "../src/simulation";

beforeAll(initPhysics);

const pool: CustomSolid = {
  id: "water",
  kind: "ground",
  liquid: true,
  x: 0,
  y: -0.04,
  z: 18,
  w: 14,
  h: 0.32,
  d: 14,
  color: 0x0088ff,
};

function start(surface: CustomSolid, backing = false) {
  const level = blankLevel("Liquid solid");
  level.spawn = { x: 0, y: 2.1, z: -20, yaw: 0 };
  level.fallY = -0.45;
  level.solids = [
    { ...pool, id: "support", liquid: false, y: -1, h: 2, w: 80, d: backing ? 100 : 30, z: -20 },
    surface,
  ];
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const s = new Simulation();
  s.startTrack(track.id, "easy", 2);
  return s;
}

it("persists Liquid through single and multi-selection editing, undo and JSON validation", () => {
  const store = new EditorStore("Lakes");
  const slime = store.addSolid("slime"),
    road = store.addSolid("road");
  store.select({ kind: "solid", id: slime.id });
  store.select({ kind: "solid", id: road.id }, true);
  const items = store.selectedEntries().map((e) => store.selectedItem(e)!);
  expect(editableProperties(items)).toContainEqual({ key: "liquid", label: "Liquid", type: "boolean" });
  expect(commonProperty(items, "liquid", store.level).mixed).toBe(true);
  store.updateSelectionProperties({ liquid: true });
  expect(
    validateCustomLevel(JSON.parse(JSON.stringify(store.level)))
      .solids.slice(-2)
      .map((s) => s.liquid),
  ).toEqual([true, true]);
  store.undo();
  store.select({ kind: "solid", id: slime.id });
  store.updateSelected({ liquid: false });
  const saved = validateCustomLevel(store.level);
  expect(saved.solids.find((s) => s.id === slime.id)?.liquid).toBe(false);
  expect(() => validateCustomLevel({ ...saved, solids: [{ ...pool, liquid: "false" }] })).toThrow(
    /liquid/,
  );
});

it("drowns through a road-backed pool, bypasses the fall cutoff and restores control once", () => {
  const s = start(pool, true);
  try {
    s.body.setTranslation({ x: 0, y: 2.1, z: 18 }, true);
    s.run(1.7, { throttle: 1 });
    expect(s.sinking).toBeGreaterThan(1);
    expect(s.body.translation().y).toBeLessThan(-0.45);
    expect(s.integrity).toBeCloseTo(1 - 0.45 * s.sinking);
    expect(s.trackRun!.lives).toBe(2);
    expect(s.trackRun!.checkpoint).toBe(0);
    s.run(1.3);
    const run = s.trackRun!;
    expect(run.lives).toBe(1);
    expect(run.awaitingRespawn).toBe(true);
    s.run(run.respawnIn()! + DT * 2);
    expect(s.sinking).toBe(0);
    expect(s.integrity).toBe(1);
    s.run(0.6, { throttle: 1 });
    expect(s.body.translation().z).toBeGreaterThan(-20);
    expect(s.body.translation().y).toBeGreaterThan(1);
    expect(run.respawns).toBe(1);
  } finally {
    s.dispose();
  }
});

it.each(["ground", "slime"] as const)("keeps %s solid when Liquid is explicitly disabled", (kind) => {
  const dry = { ...pool, kind, liquid: false };
  const s = start(dry);
  try {
    s.body.setTranslation({ x: 0, y: 2.1, z: 18 }, true);
    s.run(3);
    expect(s.integrity).toBe(1);
    expect(s.sinking).toBe(0);
    expect(s.body.translation().y).toBeGreaterThan(1);
    expect(s.scorch).toBe(0);
    expect(nearestLiquid([], [dry], 0, 18)).toBeNull();
  } finally {
    s.dispose();
  }
});

it("switches a clipped road between support and a liquid sensor during live editing", () => {
  const road: CustomSolid = {
    ...pool,
    kind: "road",
    liquid: false,
    angle: 0.08,
    yaw: 0.6,
    footprint: [
      { x: -7, z: -7 },
      { x: 7, z: -7 },
      { x: 7, z: 7 },
      { x: -7, z: 7 },
    ],
  };
  const s = start(road);
  try {
    const wet = { ...road, liquid: true };
    expect(nearestLiquid([], [wet], 0, 18)?.surfaceY).toBeCloseTo(0.12);
    s.updateSolidCollider(wet);
    s.updateSolidCollider(road);
    s.body.setTranslation({ x: 0, y: 2.1, z: 18 }, true);
    s.run(0.6);
    expect(s.sinking).toBe(0);
    s.updateSolidCollider(wet);
    s.run(0.6);
    expect(s.sinking).toBeGreaterThan(0);
    expect(s.damageEvents.some((e) => e.source === "liquid")).toBe(true);
  } finally {
    s.dispose();
  }
});

it("switches a live lava surface to drowning and unregisters the old burn volume", () => {
  const lava = { ...pool, kind: "lava" as const, liquid: false };
  const s = start(lava);
  try {
    s.updateSolidCollider({ ...lava, liquid: true });
    s.body.setTranslation({ x: 0, y: 1, z: 18 }, true);
    s.run(0.6);
    expect(s.sinking).toBeGreaterThan(0);
    expect([...s.parts.values()].every((p) => !p.lava)).toBe(true);
    expect(s.damageEvents.some((e) => e.source === "lava")).toBe(false);
  } finally {
    s.dispose();
  }
});

it.each([0, 25])("defers the void cutoff only above the low pool, falling at x=%i", (x) => {
  const level = blankLevel("Deep pool");
  level.solids = [{ ...pool, y: -23, h: 8 }];
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 1);
    s.body.setTranslation({ x, y: -14, z: 18 }, true);
    s.body.setLinvel({ x: 0, y: -14, z: 0 }, true);
    s.run(0.7);
    if (x === 0) {
      expect(s.sinking).toBeGreaterThan(0);
      expect(s.status).toBe("driving");
      expect(s.body.translation().y).toBeLessThan(-18);
      s.run(2.5);
    } else expect(s.sinking).toBe(0);
    expect(s.trackRun!.reason).toBe("wrecked");
  } finally {
    s.dispose();
  }
});

const levels = officialFileTracks.filter((t) => t.custom?.solids.some((s) => s.kind === "slime"));
it.each(levels)("loads every slime solid as liquid and keeps the spawn dry in $id", (track) => {
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.startTrack(track.id);
    const pools = track.custom!.solids.filter((s) => s.kind === "slime");
    for (const solid of pools) expect(solid.liquid, solid.id).toBe(true);
    let sensors = 0;
    sim.world.forEachCollider((c) => {
      if (sim.surfaceKind(c.handle) === "slime" && c.isSensor()) sensors++;
    });
    expect(sensors).toBe(pools.filter((s) => s.enableHitbox !== false).length);
    sim.run(0.35);
    expect(sim.sinking).toBe(0);
    expect(sim.status).toBe("driving");
  } finally {
    sim.dispose();
  }
});
