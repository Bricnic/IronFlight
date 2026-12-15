import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  MIXER,
  DUNGEON_STRIKE,
  TOASTER_LAUNCHER,
  mixerAngle,
  mixerBladeDown,
  toasterFlight,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("swings the rolling pin shut on the shared 3.2s cycle with a 7-unit strike", () => {
  expect(DUNGEON_STRIKE["rolling-pin"]).toMatchObject({ radius: 7, slam: 5 });
});

it("spins the mixer beaters around every 4s with two blades", () => {
  expect(MIXER.period).toBe(4);
  expect(MIXER.blades).toBe(2);
  expect(MIXER.reach).toBe(11.5);
  expect(mixerAngle(0)).toBeCloseTo(0, 5);
  expect(mixerAngle(1)).toBeCloseTo(Math.PI / 2, 5);
  expect(mixerAngle(2)).toBeCloseTo(Math.PI, 5);
  expect(mixerAngle(4)).toBeCloseTo(0, 5);
  expect(mixerBladeDown(0)).toBe(true);
  expect(mixerBladeDown(1)).toBe(false);
  expect(mixerBladeDown(2)).toBe(true);
});

it("launches toaster toast every 7s onto a target 14 ahead with a 5-unit burst", () => {
  expect(TOASTER_LAUNCHER.period).toBe(7);
  expect(TOASTER_LAUNCHER.fuse).toBe(2);
  expect(TOASTER_LAUNCHER.range).toBe(14);
  expect(TOASTER_LAUNCHER.radius).toBe(5);
  expect(toasterFlight(0)).toMatchObject({ flying: true, f: 0 });
  expect(toasterFlight(1).flying).toBe(true);
  expect(toasterFlight(1).f).toBeCloseTo(0.5, 5);
  expect(toasterFlight(2).flying).toBe(false);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked on the toaster target when the toast lands", () => {
  const sim = startLevel("custom:blender-bend");
  try {
    // Toaster-1 (phase 0) lands its first toast at t=2 on (-14, 74).
    sim.body.setTranslation({ x: -14, y: 2, z: 74 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "toast burst wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "toaster-launcher"),
      "toaster-launcher damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the toaster target", () => {
  const sim = startLevel("custom:blender-bend");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "toaster-launcher"),
      "no toaster damage off-target",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck parked under the mixer when a beater sweeps down", () => {
  const sim = startLevel("custom:sink-or-swim");
  try {
    // Mixer-1 sweeps z=70 at x=8: park under the hub.
    sim.body.setTranslation({ x: 8, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "mixer sweep wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "mixer-blade"),
      "mixer-blade damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the mixer reach", () => {
  const sim = startLevel("custom:sink-or-swim");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "mixer-blade"),
      "no mixer damage off-reach",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught under the pin when the roller strikes", () => {
  const sim = startLevel("custom:countertop-chaos");
  try {
    // Pin-1 (phase 0) strikes within its first cycle: park under the pin.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "rolling-pin strike wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "rolling-pin"),
      "rolling-pin damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
