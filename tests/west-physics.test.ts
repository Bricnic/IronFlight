import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { TRAIN } from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

function startCrossing(lives = 1) {
  const id = "custom:train-crossing";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id, "easy", lives);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

function trainOf(sim: Simulation, id: string) {
  const m = sim.dungeon.mechanisms.find(({ h }) => h.id === id)!;
  expect(m, `${id} mechanism`).toBeDefined();
  return m;
}

it("parks the trains off-road until the truck nears a crossing", () => {
  const sim = startCrossing();
  try {
    for (const id of ["train-a", "train-b"]) {
      const m = trainOf(sim, id);
      expect(m.train?.launchedAt, `${id} waiting`).toBeUndefined();
      const t = m.body!.translation();
      // Yaw PI aims the consist west: it waits on the east shoulder.
      expect(t.x, `${id} parked east`).toBeCloseTo(TRAIN.range, 3);
    }
  } finally {
    sim.dispose();
  }
});

it("holds fire briefly after a checkpoint respawn, then launches", () => {
  const sim = startCrossing(2);
  try {
    // Wreck once so the respawn cycle stamps the grace window.
    sim.damage("chassis-front", 10000);
    for (let i = 0; i < Math.ceil(8 / DT); i++) sim.step({});
    expect(sim.trackRun!.respawns, "respawned").toBe(1);
    expect(sim.status, "driving again").toBe("driving");
    // Park on the first crossing inside the grace window.
    sim.body.setTranslation({ x: 0, y: 2, z: 150 }, true);
    for (let i = 0; i < Math.ceil(3 / DT); i++) sim.step({});
    expect(
      trainOf(sim, "train-a").train?.launchedAt,
      "no point-blank launch",
    ).toBeUndefined();
    expect(sim.trackRun!.status).toBe("running");
    // Once grace expires the crossing goes live again.
    for (let i = 0; i < Math.ceil(5 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(
      trainOf(sim, "train-a").train?.launchedAt,
      "launches after grace",
    ).not.toBeUndefined();
  } finally {
    sim.dispose();
  }
});

it("launches the crossing train once and wrecks a truck that waits on the tracks", () => {
  const sim = startCrossing();
  try {
    // Park on the first crossing: inside the trigger, directly in the path.
    sim.body.setTranslation({ x: 0, y: 2, z: 150 }, true);
    for (let i = 0; i < 60; i++) sim.step({});
    const m = trainOf(sim, "train-a");
    expect(m.train?.launchedAt, "train-a launched").not.toBeUndefined();
    const joinedAt = m.train!.launchedAt!;
    for (let i = 0; i < Math.ceil(4 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "waiting truck is wrecked").toBe("failed");
    expect(sim.trackRun!.reason, "wrecked by the train").toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "train"),
      "train damage event",
    ).toBe(true);
    // One shot only: the launch timestamp never refreshes.
    expect(m.train?.launchedAt, "single launch").toBe(joinedAt);
    // The far crossing never fired.
    expect(
      trainOf(sim, "train-b").train?.launchedAt,
      "train-b still waiting",
    ).toBeUndefined();
  } finally {
    sim.dispose();
  }
});
