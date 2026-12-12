import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import {
  BUBBLE_GEYSER,
  DUNGEON_STRIKE,
  EEL_ARC,
  geyserFlight,
} from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("snaps the clam shut on the shared 3.2s cycle with a 7-unit bite", () => {
  expect(DUNGEON_STRIKE["clam-snapper"]).toMatchObject({ radius: 7, slam: 5 });
});

it("discharges the eel arc every 6s, lethal inside 6 units", () => {
  expect(EEL_ARC.period).toBe(6);
  expect(EEL_ARC.radius).toBe(6);
  expect(EEL_ARC.damage).toBe(10000);
});

it("vents geyser shells on a 7s period with a 2s flight to 14 units out", () => {
  expect(BUBBLE_GEYSER.period).toBe(7);
  expect(BUBBLE_GEYSER.fuse).toBe(2);
  expect(BUBBLE_GEYSER.range).toBe(14);
  expect(BUBBLE_GEYSER.radius).toBe(5);
  expect(geyserFlight(0)).toMatchObject({ flying: true, f: 0 });
  expect(geyserFlight(1).f).toBeCloseTo(0.5, 5);
  expect(geyserFlight(2).flying).toBe(false);
  expect(geyserFlight(7).flying).toBe(true);
});

function startLevel(id: `custom:${string}`) {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked in the eel pool at discharge time", () => {
  const sim = startLevel("custom:electric-eel-alley");
  try {
    // Eel-1 (phase 0) discharges at t=0 and t=6: park in the pool.
    sim.body.setTranslation({ x: 14, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(8 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "arc discharge wrecks").toBe("failed");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "eel-arc"),
      "eel-arc damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the eel pool", () => {
  const sim = startLevel("custom:electric-eel-alley");
  try {
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(7 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "eel-arc"),
      "no eel damage off-pool",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck sitting on the geyser target at burst time", () => {
  const sim = startLevel("custom:sunken-palace");
  try {
    // Geyser-1 (phase 0) first bursts at t=2 onto (-7, 84).
    sim.body.setTranslation({ x: -7, y: 2, z: 84 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "geyser burst wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "bubble-geyser"),
      "bubble-geyser damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck parked clear of the geyser target", () => {
  const sim = startLevel("custom:sunken-palace");
  try {
    sim.body.setTranslation({ x: -7, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(4 / DT); i++) sim.step({});
    expect(sim.trackRun!.status).toBe("running");
    expect(
      sim.damageEvents.some((e) => e.source === "bubble-geyser"),
      "no geyser damage off-target",
    ).toBe(false);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck caught in the clam gape when it snaps shut", () => {
  const sim = startLevel("custom:coral-causeway");
  try {
    // Clam-1 (phase 0) first strikes at t=1.75: park in the gape.
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "clam snap wrecks").toBe("failed");
    expect(
      sim.damageEvents.some((e) => e.source === "clam-snapper"),
      "clam-snapper damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
