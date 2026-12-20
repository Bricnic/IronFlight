import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  HANABI,
  LEAPING_KOI,
  PETAL_GUST,
  hanabiFlight,
  koiLeapPose,
  petalGustBlowing,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("leaps the koi across the road for 1.8s of every 7s period", () => {
  expect(LEAPING_KOI.period).toBe(7);
  expect(LEAPING_KOI.leap).toBe(1.8);
  const start = koiLeapPose(0);
  expect(start.active).toBe(true);
  expect(start.s).toBeCloseTo(-10, 5);
  expect(start.y).toBeCloseTo(0, 5);
  const mid = koiLeapPose(0.9);
  expect(mid.active).toBe(true);
  expect(mid.s).toBeCloseTo(0, 5);
  expect(mid.y).toBeCloseTo(LEAPING_KOI.height, 5);
  expect(koiLeapPose(1.79).active).toBe(true);
  expect(koiLeapPose(1.8).active).toBe(false);
  expect(koiLeapPose(6.99).active).toBe(false);
  expect(koiLeapPose(7).active).toBe(true);
});

it("flies hanabi shells for the fuse at each period start", () => {
  expect(HANABI.period).toBe(6);
  expect(HANABI.fuse).toBe(2);
  expect(hanabiFlight(0)).toEqual({ flying: true, f: 0 });
  expect(hanabiFlight(1).flying).toBe(true);
  expect(hanabiFlight(1.99).flying).toBe(true);
  expect(hanabiFlight(2).flying).toBe(false);
  expect(hanabiFlight(5.99).flying).toBe(false);
  expect(hanabiFlight(6).flying).toBe(true);
});

it("blows the petal gust 2.5s on and 2.5s off", () => {
  expect(PETAL_GUST.period).toBe(5);
  expect(PETAL_GUST.onTime).toBe(2.5);
  expect(petalGustBlowing(0)).toBe(true);
  expect(petalGustBlowing(2.49)).toBe(true);
  expect(petalGustBlowing(2.5)).toBe(false);
  expect(petalGustBlowing(4.99)).toBe(false);
  expect(petalGustBlowing(5)).toBe(true);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck the leaping koi sweeps through", () => {
  const sim = startLevel("custom:blossom-boulevard");
  try {
    // Koi-1 leaps [0,1.8): park on the road center as it sweeps past x=0.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(1.5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "koi sweep wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "leaping-koi"),
      "leaping-koi damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked under the koi between leaps", () => {
  const sim = startLevel("custom:blossom-boulevard");
  try {
    for (let i = 0; i < Math.ceil(3 / DT); i++) sim.step({});
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(1 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "leaping-koi"),
      "no koi damage between leaps",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("detonates hanabi shells on the fixed road target", () => {
  const sim = startLevel("custom:torii-turnpike");
  try {
    // Mortar-1 lands on (72,160) 2s after each 6s launch.
    sim.body.setTranslation({ x: 72, y: 2, z: 160 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "shell blast wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "hanabi-mortar"),
      "hanabi-mortar damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("shoves trucks sideways inside a blowing gust zone", () => {
  const sim = startLevel("custom:blossom-boulevard");
  try {
    // Park on the approach side of the gust, clear of the star's floor teeth.
    // Measure a full second of wind, independent of the authored start phase.
    const gust = sim.dungeon.mechanisms.find(m => m.h.id === "gust-1")!.h;
    sim.body.setTranslation({ x: gust.x, y: 2, z: gust.z - PETAL_GUST.halfW + 1 }, true);
    const before = sim.body.translation().x;
    let blowing = 0;
    for (let i = 0; i < Math.ceil(PETAL_GUST.period / DT) && blowing < 1; i++) {
      if (petalGustBlowing(sim.time + (gust.delay ?? gust.phase))) blowing += DT;
      sim.step({});
    }
    const after = sim.body.translation().x;
    expect(after, "gust shoves +X").toBeGreaterThan(before + 3);
    expect(sim.trackRun!.status, "gust never wrecks").toBe("running");
  } finally {
    sim.dispose();
  }
});

it("slams the torii beam on the snap cycle", () => {
  const sim = startLevel("custom:torii-turnpike");
  try {
    // Slam-1 snaps during shifted [1.75,2.6): park under the beam.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(2.2 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "beam slam wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "torii-slammer"),
      "torii-slammer damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
