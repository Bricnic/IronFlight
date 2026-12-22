import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { SCREW_POSITIONS, VOLCANO_PERIOD, screwWave } from "../src/gauntlet-timing";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { driveGauntletToCompletion } from "./gauntlet-drive";

const id = "custom:machine-gauntlet";
beforeAll(async () => {
  await initPhysics();
  registerCustomTrack(officialFileTracks.find((track) => track.id === id)!);
});
function race() {
  const sim = new Simulation();
  sim.startTrack(id);
  return sim;
}

it("drives past the machines, jumps the crater, and curves around the slime", () => {
  driveGauntletToCompletion();
});

it("launches the wreck backward and upward on a rising screw", () => {
  const sim = race();
  try {
    const { h } = sim.dungeon.gauntlet.machines.get("blue-screws")!;
    const { x, z } = SCREW_POSITIONS[screwWave(0, h.phase).shots[0].index];
    sim.body.setTranslation({ x: h.x + x, y: 11, z: h.z + z }, true);
    sim.run(0.37, { brake: 1 });
    expect(sim.damageEvents.some((e) => e.source === "screw-field")).toBe(true);
    expect(sim.status).toBe("wrecked");
    const wreck = sim.parts.get("chassis-front")!.body!;
    expect(wreck.linvel().z).toBeLessThan(-20);
    expect(wreck.linvel().y).toBeGreaterThan(12);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck in the erupting plume, but leaves the same space safe between eruptions", () => {
  const sim = race();
  try {
    sim.body.setTranslation({ x: 0, y: 23, z: 48 }, true);
    sim.run(0.12);
    expect(sim.status).toBe("driving");
    sim.startTrack(id);
    sim.run(4.98);
    sim.body.setTranslation({ x: 0, y: 23, z: 48 }, true);
    sim.run(0.2);
    expect(sim.status).toBe("wrecked");
    expect(sim.damageEvents.at(-1)?.source).toBe("volcano");
  } finally {
    sim.dispose();
  }
});

it("drops lethal spikes at both side openings and leaves the center safe", () => {
  const sim = race();
  try {
    for (const x of [-18, 0, 18]) {
      sim.startTrack(id);
      sim.body.setTranslation({ x, y: 11, z: 108 }, true);
      sim.run(0.4);
      expect(sim.status).toBe(x === 0 ? "driving" : "wrecked");
    }
  } finally {
    sim.dispose();
  }
});

it("turns at long range, advances nearby, and wrecks on drill contact", () => {
  const sim = race();
  try {
    const state = sim.dungeon.gauntlet.machines.get("blue-drill")!.state;
    if (state.kind !== "drill-tank") throw Error("Missing drill tank");
    const start = state.body.translation();
    sim.body.setTranslation({ x: start.x, y: 11, z: start.z + 45 }, true);
    sim.run(1.8);
    expect(state.body.translation().z).toBeCloseTo(start.z);
    expect(Math.cos(state.yaw)).toBeCloseTo(1);
    sim.body.setTranslation({ x: start.x, y: 11, z: start.z + 16 }, true);
    sim.run(0.6);
    expect(state.body.translation().z).toBeGreaterThan(start.z + 1);
    expect(sim.status).toBe("driving");
    const p = state.body.translation();
    sim.body.setTranslation({ x: p.x + Math.sin(state.yaw) * 9, y: 11, z: p.z + Math.cos(state.yaw) * 9 }, true);
    sim.step({ brake: 1 });
    expect(sim.status).toBe("wrecked");
    expect(sim.damageEvents.filter(e => e.source === "drill-tank")).toHaveLength(1);
  } finally {
    sim.dispose();
  }
});

it("crushes on closure and leaves the wreck free", () => {
  const sim = race();
  try {
    sim.body.setTranslation({ x: -9, y: 11, z: 199 }, true);
    sim.run(0.1);
    expect(sim.status).toBe("driving");
    sim.run(0.22);
    expect(sim.status).toBe("wrecked");
    expect(sim.damageEvents.filter(e => e.source === "crusher-claw")).toHaveLength(1);
  } finally {
    sim.dispose();
  }
});
