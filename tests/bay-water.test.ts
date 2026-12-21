import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { BAY_DEPTH } from "../src/tours/tour";
import { BAY_ROUTES } from "./bay-drive";

const ids = [...Object.keys(BAY_ROUTES), "custom:buccaneer-bay-dream"] as `custom:${string}`[];

beforeAll(async () => {
  await initPhysics();
  for (const id of ids)
    registerCustomTrack(officialFileTracks.find(t => t.id === id)!);
});

function dropIntoSea(sim: Simulation) {
  const at = { x: 0, y: 2, z: -55 };
  sim.body.setTranslation(at, true);
  sim.previousPosition.copy(at);
  sim.body.setLinvel({ x: 8, y: -6, z: 0 }, true);
}

it.each(ids)("%s sinks the truck and wrecks it above the seabed", id => {
  const sim = new Simulation();
  try {
    sim.startTrack(id, "easy", 1);
    sim.run(0.5, { brake: 1 });
    expect(sim.integrity).toBeCloseTo(1);
    dropIntoSea(sim);
    sim.run(1);
    expect(sim.status).toBe("driving");
    expect(sim.body.translation().y).toBeLessThan(-1);
    expect(sim.body.linvel().y).toBeCloseTo(-1.8);
    expect(Math.abs(sim.body.linvel().x)).toBeLessThan(0.1);
    expect(sim.integrity).toBeCloseTo(1 - 0.45 * sim.trackRun!.tour!.sinking);
    sim.run(2);
    expect(sim.status).toBe("wrecked");
    expect(sim.trackRun!.reason).toBe("wrecked");
    expect(sim.body.translation().y).toBeLessThan(-4);
    expect(sim.body.translation().y).toBeGreaterThan(-BAY_DEPTH);
    sim.run(1.5);
    const debris = sim.parts.get("chassis-front")!.body!;
    expect(debris.translation().y).toBeGreaterThan(-BAY_DEPTH);
    expect(debris.translation().y).toBeLessThan(-BAY_DEPTH + 2);
  } finally {
    sim.dispose();
  }
});

it("charges one life for a drowning and clears sinking on respawn", () => {
  const sim = new Simulation();
  try {
    sim.startTrack(ids[0], "easy", 2);
    const run = sim.trackRun!;
    dropIntoSea(sim);
    sim.run(3);
    expect(run.awaitingRespawn).toBe(true);
    expect(run.lives).toBe(1);
    sim.run(run.respawnIn()! + DT * 2);
    expect(sim.status).toBe("driving");
    expect(sim.integrity).toBeCloseTo(1);
    expect(run.tour!.sinking).toBe(0);
    expect(run.respawns).toBe(1);
  } finally {
    sim.dispose();
  }
});
