import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  ANUBIS,
  DUNGEON_STRIKE,
  SCARAB_LAUNCHER,
  anubisAngle,
  anubisBladeDown,
  scarabFlight,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("swings the crusher shut on the shared 3.2s cycle with a 7-unit strike", () => {
  expect(DUNGEON_STRIKE["sandstone-crusher"]).toMatchObject({ radius: 7, slam: 5 });
});

it("spins the anubis khopesh blades around every 4s with two blades", () => {
  expect(ANUBIS.period).toBe(4);
  expect(ANUBIS.blades).toBe(2);
  expect(ANUBIS.reach).toBe(11.5);
  expect(anubisAngle(0)).toBeCloseTo(0, 5);
  expect(anubisAngle(1)).toBeCloseTo(Math.PI / 2, 5);
  expect(anubisAngle(2)).toBeCloseTo(Math.PI, 5);
  expect(anubisAngle(4)).toBeCloseTo(0, 5);
  expect(anubisBladeDown(0)).toBe(true);
  expect(anubisBladeDown(1)).toBe(false);
  expect(anubisBladeDown(2)).toBe(true);
});

it("hurls scarab swarms every 7s onto a target 14 ahead with a 5-unit burst", () => {
  expect(SCARAB_LAUNCHER.period).toBe(7);
  expect(SCARAB_LAUNCHER.fuse).toBe(2);
  expect(SCARAB_LAUNCHER.range).toBe(14);
  expect(SCARAB_LAUNCHER.radius).toBe(5);
  expect(scarabFlight(0)).toMatchObject({ flying: true, f: 0 });
  expect(scarabFlight(1).flying).toBe(true);
  expect(scarabFlight(1).f).toBeCloseTo(0.5, 5);
  expect(scarabFlight(2).flying).toBe(false);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked on the mortar target when the swarm lands", () => {
  const sim = startLevel("custom:scarab-sprint");
  try {
    // Mortar-1 (phase 0) lands its first swarm at t=2 on (14, 79).
    sim.body.setTranslation({ x: 14, y: 2, z: 79 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "swarm burst wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "scarab-mortar"),
      "scarab-mortar damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the mortar target", () => {
  const sim = startLevel("custom:scarab-sprint");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 65 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "scarab-mortar"),
      "no mortar damage off-target",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

// Tomb of the Sun's first sweeper stands on the right shoulder. Exercise
// the real blade and the safe lane on the same stretch of road.
function parkBySweeper(lateral: number) {
  const id = "custom:tomb-of-the-sun";
  const track = officialFileTracks.find((t) => t.id === id)!;
  const hub = track.custom!.prefabs.find((p) => p.kind === "anubis-sweeper")!;
  const yaw = hub.yaw ?? 0;
  const sim = startLevel(id);
  sim.body.setTranslation({
    x: hub.x + lateral * Math.cos(yaw),
    y: (hub.y ?? 0) + 2,
    z: hub.z - lateral * Math.sin(yaw),
  }, true);
  return sim;
}

it("wrecks a truck parked under the anubis when a blade sweeps down", () => {
  const sim = parkBySweeper(0);
  try {
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "anubis sweep wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "anubis-sweeper"),
      "anubis-sweeper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the anubis reach", () => {
  const sim = parkBySweeper(-8);
  try {
    for (let i = 0; i < Math.ceil(6 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "anubis-sweeper"),
      "no sweeper damage off-reach",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught under the crusher when the slab strikes", () => {
  const sim = startLevel("custom:pharaohs-freeway");
  try {
    // Crusher-1 (phase 0) strikes within its first cycle: park under the slab.
    sim.body.setTranslation({ x: 0, y: 2, z: 65 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "sandstone-crusher strike wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "sandstone-crusher"),
      "sandstone-crusher damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
