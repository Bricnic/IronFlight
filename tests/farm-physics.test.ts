import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  HARVESTER,
  TRACTOR,
  WINDMILL,
  harvesterLane,
  sweeperAngle,
  sweeperBladeDown,
  tractorLane,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("spins sweeper blades 2*PI per 4s period from phase 0", () => {
  expect(WINDMILL.period).toBe(4);
  expect(WINDMILL.reach).toBe(11.5);
  expect(sweeperAngle(0)).toBeCloseTo(0, 5);
  expect(sweeperAngle(1)).toBeCloseTo(Math.PI / 2, 5);
  expect(sweeperAngle(4)).toBeCloseTo(0, 5);
  expect(sweeperBladeDown(0)).toBe(true);
  expect(sweeperBladeDown(0.5)).toBe(false);
  expect(sweeperBladeDown(1)).toBe(true);
});

it("patrols the harvester lane ping-pong over a 9s period", () => {
  expect(HARVESTER.period).toBe(9);
  expect(HARVESTER.span).toBe(26);
  expect(harvesterLane(0)).toBeCloseTo(-13, 5);
  expect(harvesterLane(2.25)).toBeCloseTo(0, 5);
  expect(harvesterLane(4.5)).toBeCloseTo(13, 5);
  expect(harvesterLane(6.75)).toBeCloseTo(0, 5);
  expect(harvesterLane(9)).toBeCloseTo(-13, 5);
});

it("patrols the tractor lane ping-pong over a 12s period", () => {
  expect(TRACTOR.period).toBe(12);
  expect(TRACTOR.span).toBe(40);
  expect(TRACTOR.damage).toBeGreaterThanOrEqual(10000);
  expect(tractorLane(0)).toBeCloseTo(-20, 5);
  expect(tractorLane(3)).toBeCloseTo(0, 5);
  expect(tractorLane(6)).toBeCloseTo(20, 5);
  expect(tractorLane(12)).toBeCloseTo(-20, 5);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck the combine harvester patrols through", () => {
  const sim = startLevel("custom:mud-pit-run");
  try {
    // Harv-1 (delay 2.5) crosses x=0 around t=4.25: park on the lane.
    sim.body.setTranslation({ x: 0, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "harvester pass wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "combine-harvester"),
      "combine-harvester damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the harvester lane", () => {
  const sim = startLevel("custom:mud-pit-run");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(2 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "combine-harvester"),
      "no harvester damage off-lane",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck standing in the sweeper blades at blade-down", () => {
  const sim = startLevel("custom:corn-maze-chase");
  try {
    // Sweep-1 (phase 0) points a blade down every 1s: park beside the
    // tower in the blade chord (lx=4, r=10.8), clear of the tower solid.
    sim.body.setTranslation({ x: 8.5, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(2 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "blade strike wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "windmill-sweeper"),
      "windmill-sweeper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck the tractor touches", () => {
  const sim = startLevel("custom:harvest-haul");
  try {
    // The tractor starts near z=272 and travels toward decreasing Z.
    sim.body.setTranslation({ x: -60, y: 2, z: 270 }, true);
    for (let i = 0; i < Math.ceil(1 / DT); i++) sim.step({});
    expect(
      sim.damageEvents.some((e) => e.source === "farm-tractor"),
      "farm-tractor damage event",
    ).toBe(true);
    expect(sim.trackRun!.reason).toBe("wrecked");
  } finally {
    sim.dispose();
  }
});

it("boosts a truck tucked in the tractor slipstream", () => {
  const sim = startLevel("custom:harvest-haul");
  try {
    // Stay ten metres behind the tractor as it heads down the lane.
    sim.body.setTranslation({ x: -60, y: 2, z: 282 }, true);
    for (let i = 0; i < Math.ceil(1 / DT); i++) sim.step({});
    expect(sim.body.translation().z, "draft shoves -Z").toBeLessThan(278);
    expect(sim.trackRun!.status, "draft never wrecks").toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "farm-tractor"),
      "no contact in the slipstream",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});
