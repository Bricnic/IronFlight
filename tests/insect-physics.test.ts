import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  CENTIPEDE,
  DUNGEON_STRIKE,
  FROG_GULP,
  centipedeLane,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("snaps the flytrap shut on the shared 3.2s cycle with a 7-unit bite", () => {
  expect(DUNGEON_STRIKE["flytrap-snapper"]).toMatchObject({ radius: 7, slam: 5 });
});

it("gulps the frog tongue every 6s, lethal inside 6 units", () => {
  expect(FROG_GULP.period).toBe(6);
  expect(FROG_GULP.radius).toBe(6);
  expect(FROG_GULP.damage).toBe(10000);
});

it("crawls the centipede lane ping-pong over 24 units with heavy contact hits", () => {
  expect(CENTIPEDE.period).toBe(10);
  expect(CENTIPEDE.span).toBe(24);
  expect(CENTIPEDE.damage).toBeGreaterThanOrEqual(25);
  expect(centipedeLane(0)).toBeCloseTo(-12, 5);
  expect(centipedeLane(2.5)).toBeCloseTo(0, 5);
  expect(centipedeLane(5)).toBeCloseTo(12, 5);
  expect(centipedeLane(7.5)).toBeCloseTo(0, 5);
  expect(centipedeLane(10)).toBeCloseTo(-12, 5);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked in the frog pond at gulp time", () => {
  const sim = startLevel("custom:ant-colony-assault");
  try {
    // Frog-1 (phase 0) gulps at t=0 and t=6: park in the pond.
    sim.body.setTranslation({ x: -14, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "tongue gulp wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "frog-gulp"),
      "frog-gulp damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the frog pond", () => {
  const sim = startLevel("custom:ant-colony-assault");
  try {
    // Keep clear of the moving ant as well as the tongue.
    sim.body.setTranslation({ x: 0, y: 2, z: 45 }, true);
    for (let i = 0; i < Math.ceil(7 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "frog-gulp"),
      "no frog damage off-pond",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck sitting on the centipede lane", () => {
  const sim = startLevel("custom:lily-pad-leap");
  try {
    // Pedia-1 crawls x=7 past z=70 at t=2.5: park on the lane.
    sim.body.setTranslation({ x: 7, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(4 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(
      sim.damageEvents.some((e) => e.source === "centipede-patrol"),
      "centipede-patrol damage event",
    ).toBe(true);
    expect(sim.trackRun!.reason).toBe("wrecked");
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the centipede lane", () => {
  const sim = startLevel("custom:lily-pad-leap");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(4 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "centipede-patrol"),
      "no centipede damage off-lane",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught in the flytrap maw when it snaps shut", () => {
  const sim = startLevel("custom:backyard-blitz");
  try {
    // Flytrap-1 (phase 0) first strikes at t=1.75: park in the maw.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "flytrap snap wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "flytrap-snapper"),
      "flytrap-snapper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
