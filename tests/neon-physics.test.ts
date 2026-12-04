import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { laserGridLit } from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("cycles the beams 2s lit and 4s dark", () => {
  expect(laserGridLit(0)).toBe(true);
  expect(laserGridLit(1.99)).toBe(true);
  expect(laserGridLit(2)).toBe(false);
  expect(laserGridLit(5.99)).toBe(false);
  expect(laserGridLit(6)).toBe(true);
  expect(laserGridLit(12)).toBe(true);
});

function startLockdown() {
  const id = "custom:laser-grid-lockdown";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

it("wrecks a truck parked in the beam plane while lit", () => {
  const sim = startLockdown();
  try {
    // Grid-a burns during shifted [0,2): park inside it from the start.
    sim.body.setTranslation({ x: 0, y: 2, z: 90 }, true);
    for (let i = 0; i < Math.ceil(1 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "parked truck is wrecked").toBe("failed");
    expect(sim.trackRun!.reason, "wrecked by the grid").toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "laser-grid"),
      "laser-grid damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("spares a truck that crosses while dark", () => {
  const sim = startLockdown();
  try {
    // Wait out the lit window elsewhere, then cross grid-a while dark.
    for (let i = 0; i < Math.ceil(2.5 / DT); i++) sim.step({});
    sim.body.setTranslation({ x: 0, y: 2, z: 86 }, true);
    for (let i = 0; i < Math.ceil(0.5 / DT); i++) {
      sim.step({ throttle: 1 });
      if (sim.trackRun!.status !== "running") break;
    }
    expect(
      sim.damageEvents.some((e) => e.source === "laser-grid"),
      "no grid damage while dark",
    ).toBe(false);
    expect(sim.trackRun!.status).toBe("running");
  } finally {
    sim.dispose();
  }
});
