import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { STORM } from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

function startAlley() {
  const id = "custom:thunderhead-alley";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

function stormOf(sim: Simulation, id: string) {
  const m = sim.dungeon.mechanisms.find(({ h }) => h.id === id)!;
  expect(m, `${id} mechanism`).toBeDefined();
  return m;
}

it("pursues a truck for five seconds and lands exactly two strikes", () => {
  const sim = startAlley();
  try {
    const m = stormOf(sim, "storm-mid");
    expect(m.storm?.last, "no strike yet").toBe(-Infinity);
    // Enter the mid cell and let the entire pursuit play out.
    sim.body.setTranslation({ x: 0, y: 2, z: 150 }, true);
    for (let i = 0; i < Math.ceil(5 / DT); i++) sim.step({});
    expect(m.contacts).toBe(2);
    expect(m.storm?.last, "struck on schedule").toBeGreaterThanOrEqual(4);
    expect(m.storm?.last, "struck on schedule").toBeLessThan(5);
    expect(
      sim.damageEvents.some((e) => e.source === "storm"),
      "storm damage event",
    ).toBe(true);
    expect(sim.trackRun!.status, "two strikes are survivable").toBe("running");
  } finally {
    sim.dispose();
  }
});

it("spares trucks outside the strike radius", () => {
  const sim = startAlley();
  try {
    // Park well outside every cell radius.
    sim.body.setTranslation({ x: 0, y: 2, z: 100 }, true);
    for (let i = 0; i < Math.ceil((STORM.period + 1) / DT); i++) sim.step({});
    expect(
      sim.damageEvents.some((e) => e.source === "storm"),
      "no storm damage outside the radius",
    ).toBe(false);
    expect(sim.trackRun!.status).toBe("running");
  } finally {
    sim.dispose();
  }
});
