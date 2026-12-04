import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import {
  blankLevel,
  registerCustomTrack,
  validateCustomLevel,
} from "../src/custom-level";
import { CANNON, DUNGEON_STRIKE } from "../src/dungeon-hazards";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

it("rejects cannon delays that are negative or on other kinds", () => {
  const level = blankLevel("Delay Fixture");
  level.prefabs = [{ id: "d1", kind: "cannon", x: 0, z: 0, delay: 2.5 }];
  expect(validateCustomLevel(level).prefabs[0].delay).toBe(2.5);
  expect(() =>
    validateCustomLevel({
      ...blankLevel("Bad Delay"),
      prefabs: [{ id: "d2", kind: "cannon", x: 0, z: 0, delay: -1 }],
    }),
  ).toThrow("delay must be a nonnegative finite number on a cannon");
  expect(() =>
    validateCustomLevel({
      ...blankLevel("Bad Delay Kind"),
      prefabs: [{ id: "d3", kind: "boulder", x: 0, z: 0, delay: 1 }],
    }),
  ).toThrow("delay must be a nonnegative finite number on a cannon");
});

function startCove() {
  const id = "custom:cannon-cove";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  sim.startTrack(id);
  for (let i = 0; i < 30; i++) sim.step({});
  return sim;
}

function cannonOf(sim: Simulation, id: string) {
  const m = sim.dungeon.mechanisms.find(({ h }) => h.id === id)!;
  expect(m, `${id} mechanism`).toBeDefined();
  return m;
}

it("fires the broadside on its authored delay and retires spent balls", () => {
  const sim = startCove();
  try {
    const m = cannonOf(sim, "cannon-port");
    expect(m.cannon?.balls, "no ball before the delay").toHaveLength(0);
    for (let i = 0; i < Math.ceil(2.5 / DT); i++) sim.step({});
    expect(m.cannon?.balls.length, "ball in flight").toBe(1);
    const first = m.cannon!.balls[0].body.translation();
    for (let i = 0; i < Math.ceil(0.5 / DT); i++) sim.step({});
    const second = m.cannon!.balls[0].body.translation();
    expect(second.x, "ball travels downrange (-x)").toBeLessThan(first.x - 5);
    for (let i = 0; i < Math.ceil(CANNON.fuse / DT); i++) sim.step({});
    expect(m.cannon?.balls, "spent ball retired").toHaveLength(0);
  } finally {
    sim.dispose();
  }
});

it("wrecks a truck parked in the ball lane", () => {
  const sim = startCove();
  try {
    // Park in the port gun's lane: the first ball arrives ~0.8s after the delay.
    sim.body.setTranslation({ x: 0, y: 2, z: 140 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "parked truck is wrecked").toBe("failed");
    expect(sim.trackRun!.reason, "wrecked by the battery").toBe("wrecked");
    expect(
      sim.damageEvents.some((e) => e.source === "cannon"),
      "cannon damage event",
    ).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("registers the kraken as a snap-strike trap that wrecks swervers", () => {
  expect(DUNGEON_STRIKE["kraken-tentacle"]).toEqual({ radius: 7, slam: 5 });
  const id = "custom:kraken-wharf";
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  try {
    sim.startTrack(id);
    for (let i = 0; i < 30; i++) sim.step({});
    // Park inside the first nest's strike radius.
    sim.body.setTranslation({ x: -10, y: 2, z: 70 }, true);
    for (let i = 0; i < Math.ceil(6 / DT); i++) {
      sim.step({});
      if (sim.trackRun!.status !== "running") break;
    }
    expect(sim.trackRun!.status, "swerving truck is wrecked").toBe("failed");
    expect(sim.trackRun!.reason, "wrecked by the kraken").toBe("wrecked");
  } finally {
    sim.dispose();
  }
});
