import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { CATAPULT } from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

function startField() {
  const id = "custom:catapult-field";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

function siegeOf(sim: Simulation, id: string) {
  const m = sim.dungeon.mechanisms.find(({ h }) => h.id === id)!;
  expect(m, `${id} mechanism`).toBeDefined();
  return m;
}

it("lobs a high stone on its authored delay and retires it after the fuse", () => {
  const sim = startField();
  try {
    const m = siegeOf(sim, "siege-east");
    expect(m.catapult?.stones, "no stone before the delay").toHaveLength(0);
    for (let i = 0; i < Math.ceil(4.5 / DT); i++) sim.step({});
    expect(m.catapult?.stones.length, "stone in flight").toBe(1);
    const apex = m.catapult!.stones[0].body.translation();
    expect(apex.y, "stone lobs high").toBeGreaterThan(6);
    for (let i = 0; i < Math.ceil(CATAPULT.fuse / DT); i++) sim.step({});
    expect(m.catapult?.stones, "crumbled stone retired").toHaveLength(0);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck parked at the impact point", () => {
  const sim = startField();
  try {
    // The east engine ranges the middle straight: park on its impact line.
    sim.body.setTranslation({ x: 0, y: 2, z: 150 }, true);
    for (let i = 0; i < Math.ceil(9 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "parked truck is wrecked").toBe("failed");
    expect(sim.trackRun!.reason, "wrecked by the bombardment").toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "catapult"),
      "catapult damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});
