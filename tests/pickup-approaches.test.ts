import { DT } from "../src/clock";
import { expect, it, beforeAll } from "vitest";
import { officialTracks } from "../src/official-levels";
import { ROUTES } from "../src/routes";
import { TrackRun } from "../src/track-run";
import { registerCustomTrack, toTrack } from "../src/custom-level";
import { touching } from "../src/prize-traps";
import { initPhysics, Simulation } from "../src/simulation";
import { approaches, threeApproaches, truckHeight } from "./pickup-approaches";

it("rejects three independent safe bearings, including across the 0/360 seam", () => {
  expect(threeApproaches([0, 15, 180, 195])).toBeUndefined();
  expect(threeApproaches([0, 100, 345])).toBeUndefined();
  expect(threeApproaches([0, 16, 344])).toEqual([0, 16, 344]);
  expect(threeApproaches([0, 5, 171, 350])).toBeUndefined();
  expect(threeApproaches([0, 6, 171, 350])).toEqual([6, 171, 350]);
});

it("measures height from the local deck and never exempts a high gift", () => {
  const deck = toTrack({
    name: "Test slab",
    mode: "race",
    spawn: { x: 0, y: 21, z: -40, yaw: 0 },
    checkpoints: [],
    medals: { gold: 1, silver: 2, bronze: 3 },
    solids: [
      {
        id: "deck",
        kind: "ground",
        w: 90,
        h: 2,
        d: 90,
        x: 0,
        y: 19,
        z: 0,
        color: 0x555555,
      },
    ],
    prefabs: [{ kind: "mole-hole", x: 0, z: 9, y: 20, id: "light" }],
  });
  const p = { x: 0, y: 20 + truckHeight, z: 0 };
  expect(approaches(deck, p, "star").elevated).toBe(true);
  expect(approaches(deck, p, "gift").triple).toBeDefined();
  const low = { ...p, y: p.y - 0.1 };
  expect(approaches(deck, low, "star").directions).toHaveLength(360);
  deck.custom!.prefabs.push({
    id: "heavy",
    kind: "nitro-barrel",
    x: 0,
    y: 20,
    z: 10,
  });
  const scan = approaches(deck, low, "star");
  expect(scan.directions).not.toContain(0);
  expect(scan.directions).toContain(180);
  expect(scan.triple).toBeDefined();
});

it("limits straight safe approaches to every official gold gift and star, in every lane", () => {
  const problems: string[] = [];
  for (const track of officialTracks)
    for (const lane of track.legacy ? ROUTES.map((r) => r.id) : ["default"]) {
      const run = new TrackRun(track, lane);
      expect(run.gifts.bonus, track.name).toBeDefined();
      expect(track.goldStars, track.name).toHaveLength(1);
      for (const kind of ["gift", "star"] as const) {
        const pickup = kind === "gift" ? run.gifts.bonus! : track.goldStars![0];
        const { triple } = approaches(track, pickup, kind, run.traps);
        if (triple)
          problems.push(
            `${track.name} ${lane} ${kind} has safe approaches at ${triple.join("°, ")}°`,
          );
      }
      for (const trap of run.traps)
        for (const start of [track.spawn, ...track.checkpoints])
          if (touching(trap, start))
            problems.push(`${track.name} has a trap at a restart`);
    }
  expect(problems).toEqual([]);
}, 60000);

it("uses the same launch and damage for every official floor piston", () => {
  const guarded = new Set<string>();
  for (const track of officialTracks) {
    const run = new TrackRun(track);
    for (const trap of run.traps) {
      if (trap.style !== "piston") {
        expect(trap.launchHeights, track.name).toBeUndefined();
        continue;
      }
      guarded.add(track.id);
      expect(trap.damage, track.name).toBe(0.5);
      expect(trap.launchHeights, track.name).toBe(3);
    }
  }
  expect(guarded).toContain("custom:kernel-panic");
  expect(guarded).toContain("foundry-run");
});

beforeAll(initPhysics);
it("the timed traps really apply their advertised damage and leave an open window", () => {
  const sim = new Simulation();
  const track = officialTracks.find((t) => t.name === "Pyramid Panic")!;
  registerCustomTrack(track);
  for (const bonus of [false, true]) {
    sim.startTrack(track.id);
    sim.step({});
    const trap = sim.trackRun!.traps.find((t) => (t.damage === 1) === bonus)!;
    const plate = trap.plates[Math.floor(trap.plates.length / 2)];
    const pos = { x: plate.x, y: plate.y + 1.9, z: plate.z };
    sim.body.setTranslation(pos, true);
    sim.previousPosition.copy(pos);
    expect(touching(trap, pos, 0)).toBe(false);
    sim.step({});
    expect(sim.integrity).toBeCloseTo(1);
    sim.ticks = Math.round(2 / DT);
    expect(touching(trap, pos, 2)).toBe(true);
    sim.step({});
    expect(sim.integrity).toBeCloseTo(1 - trap.damage);
    expect(
      sim.damageEvents.filter((e) => e.source.startsWith("floor-")),
    ).toHaveLength(1);
  }
  sim.dispose();
});
