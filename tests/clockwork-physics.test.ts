import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  CLOCKHAND,
  DUNGEON_STRIKE,
  SPRING_LAUNCHER,
  clockhandAngle,
  clockhandBladeDown,
  springFlight,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("swings the pendulum shut on the shared 3.2s cycle with a 7-unit strike", () => {
  expect(DUNGEON_STRIKE["pendulum-swinger"]).toMatchObject({ radius: 7, slam: 5 });
});

it("sweeps the clock hands around every 4s with two blades", () => {
  expect(CLOCKHAND.period).toBe(4);
  expect(CLOCKHAND.blades).toBe(2);
  expect(CLOCKHAND.reach).toBe(11.5);
  expect(clockhandAngle(0)).toBeCloseTo(0, 5);
  expect(clockhandAngle(1)).toBeCloseTo(Math.PI / 2, 5);
  expect(clockhandAngle(2)).toBeCloseTo(Math.PI, 5);
  expect(clockhandAngle(4)).toBeCloseTo(0, 5);
  expect(clockhandBladeDown(0)).toBe(true);
  expect(clockhandBladeDown(1)).toBe(false);
  expect(clockhandBladeDown(2)).toBe(true);
});

it("lobs spring shells every 7s onto a target 14 ahead with a 5-unit burst", () => {
  expect(SPRING_LAUNCHER.period).toBe(7);
  expect(SPRING_LAUNCHER.fuse).toBe(2);
  expect(SPRING_LAUNCHER.range).toBe(14);
  expect(SPRING_LAUNCHER.radius).toBe(5);
  expect(springFlight(0)).toMatchObject({ flying: true, f: 0 });
  expect(springFlight(1).flying).toBe(true);
  expect(springFlight(1).f).toBeCloseTo(0.5, 5);
  expect(springFlight(2).flying).toBe(false);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked on the spring target when the shell lands", () => {
  const sim = startLevel("custom:pendulum-panic");
  try {
    // Spring-1 (phase 1.7) lands its first shell at t=3.7 on (-14, 74).
    sim.body.setTranslation({ x: -14, y: 2, z: 74 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "spring shell wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "spring-launcher"),
      "spring-launcher damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the spring target", () => {
  const sim = startLevel("custom:pendulum-panic");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "spring-launcher"),
      "no spring damage off-target",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck parked under the clocktower when a hand sweeps down", () => {
  const sim = startLevel("custom:piston-passage");
  try {
    // Hands-1 sweeps z=70 at x=7: park under the hub.
    sim.body.setTranslation({ x: 7, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "clockhand sweep wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "clockhand-sweeper"),
      "clockhand-sweeper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the clockhand reach", () => {
  const sim = startLevel("custom:piston-passage");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "clockhand-sweeper"),
      "no clockhand damage off-reach",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught under the bob when the pendulum strikes", () => {
  const sim = startLevel("custom:gearshift");
  try {
    // Pendulum-1 (phase 1.7) first strikes at t=0.05: park under the bob.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "pendulum strike wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "pendulum-swinger"),
      "pendulum-swinger damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
