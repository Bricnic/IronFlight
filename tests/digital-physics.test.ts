import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  ANTIVIRUS,
  DUNGEON_STRIKE,
  GLITCH_LAUNCHER,
  antivirusAngle,
  antivirusBladeDown,
  glitchFlight,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";
import { truckHeight } from "./pickup-approaches";

beforeAll(initPhysics);

it("swings the firewall shut on the shared 3.2s cycle with a 7-unit strike", () => {
  expect(DUNGEON_STRIKE["firewall-gate"]).toMatchObject({ radius: 7, slam: 5 });
});

it("spins the antivirus sensor arms around every 4s with two arms", () => {
  expect(ANTIVIRUS.period).toBe(4);
  expect(ANTIVIRUS.blades).toBe(2);
  expect(ANTIVIRUS.reach).toBe(11.5);
  expect(antivirusAngle(0)).toBeCloseTo(0, 5);
  expect(antivirusAngle(1)).toBeCloseTo(Math.PI / 2, 5);
  expect(antivirusAngle(2)).toBeCloseTo(Math.PI, 5);
  expect(antivirusAngle(4)).toBeCloseTo(0, 5);
  expect(antivirusBladeDown(0)).toBe(true);
  expect(antivirusBladeDown(1)).toBe(false);
  expect(antivirusBladeDown(2)).toBe(true);
});

it("launches glitch packets every 7s onto a target 14 ahead with a 5-unit burst", () => {
  expect(GLITCH_LAUNCHER.period).toBe(7);
  expect(GLITCH_LAUNCHER.fuse).toBe(2);
  expect(GLITCH_LAUNCHER.range).toBe(14);
  expect(GLITCH_LAUNCHER.radius).toBe(5);
  expect(glitchFlight(0)).toMatchObject({ flying: true, f: 0 });
  expect(glitchFlight(1).flying).toBe(true);
  expect(glitchFlight(1).f).toBeCloseTo(0.5, 5);
  expect(glitchFlight(2).flying).toBe(false);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked on the mortar target when the packet lands", () => {
  const sim = startLevel("custom:memory-leak");
  try {
    // Mortar-1 (phase 0) lands its first packet at t=2 on (-14, 79).
    sim.body.setTranslation({ x: -14, y: 2, z: 79 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "packet burst wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "glitch-mortar"),
      "glitch-mortar damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the mortar target", () => {
  const sim = startLevel("custom:memory-leak");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 65 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "glitch-mortar"),
      "no mortar damage off-target",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck parked under the sweeper when an arm sweeps down", () => {
  const sim = startLevel("custom:firewall-frenzy");
  try {
    // Sweeper-1 sweeps z=70 at x=-8: park under the hub.
    sim.body.setTranslation({ x: -8, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "sweeper sweep wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "antivirus-sweeper"),
      "antivirus-sweeper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the sweeper reach", () => {
  const sim = startLevel("custom:firewall-frenzy");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "antivirus-sweeper"),
      "no sweeper damage off-reach",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught under the gate when the firewall strikes", () => {
  const sim = startLevel("custom:circuit-breaker");
  try {
    // Gate-1 (phase 0) strikes within its first cycle: park under the wall.
    sim.body.setTranslation({ x: 0, y: 2, z: 65 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "firewall-gate strike wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "firewall-gate"),
      "firewall-gate damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it.each([-1, 1])("Kernel Panic star pistons launch three car heights and take half health on side %i", (side) => {
  const sim = startLevel("custom:kernel-panic");
  try {
    const trap = sim.trackRun!.traps.find((t) => t.style === "piston")!;
    const star = trap.origin;
    // Park on the bank beside the star, where adjacent plate hitboxes overlap.
    const near = trap.plates.filter((p) => (p.x - star.x) * side > 0);
    const distance = (p: { x: number; z: number }) =>
      Math.hypot(p.x - star.x, p.z - star.z);
    const plate = near.reduce((a, b) => distance(a) < distance(b) ? a : b);
    const pos = { x: plate.x, y: plate.y + 1.9, z: plate.z };
    sim.body.setTranslation(pos, true);
    sim.previousPosition.copy(pos);
    sim.run(0.5, { brake: 1 });
    expect(sim.integrity).toBe(1);
    for (let i = 0; i < 1 / DT && sim.integrity === 1; i++) sim.step({});
    expect(sim.integrity).toBeCloseTo(0.5, 5);

    const start = sim.body.translation().y;
    let peak = start;
    for (let i = 0; i < 1.2 / DT; i++) {
      sim.step({});
      peak = Math.max(peak, sim.body.translation().y);
    }
    expect((peak - start) / truckHeight).toBeCloseTo(3, 1);
    const hits = () => sim.damageEvents.filter((e) => e.source === "floor-piston");
    expect(hits()).toHaveLength(1);

    // Landing back on the bank leaves the car exposed to the next cycle.
    sim.run(2.1, { brake: 1 });
    expect(hits()).toHaveLength(2);
    expect(sim.integrity).toBe(0);
  } finally {
    sim.dispose();
  }
});
