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

it("distinguishes a suspended collapsing deck from planks backed by a road", () => {
  const track = toTrack({
    name: "Bridge",
    mode: "race",
    spawn: { x: 0, y: 2, z: -40, yaw: 0 },
    checkpoints: [],
    medals: { gold: 1, silver: 2, bronze: 3 },
    solids: [],
    prefabs: [
      { kind: "rickety-plank", id: "span", x: 0, y: 0, z: 0, resizeScale: 16 },
    ],
  });
  const pickup = { x: 0, y: 1.9, z: 0 };
  expect(approaches(track, pickup, "gift").directions).toHaveLength(0);
  track.custom!.solids.push({
    kind: "ground",
    id: "road",
    x: 0,
    y: -1,
    z: 0,
    w: 90,
    h: 2,
    d: 90,
    color: 0x555555,
  });
  expect(approaches(track, pickup, "gift").triple).toBeDefined();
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
      // Nutcracker Run has separate secrets on the plank loop and the frozen lake.
      expect(track.goldStars, track.name).toHaveLength(
        track.id === "custom:nutcracker-run" ? 2 : 1,
      );
      const pickups = [
        { kind: "gift" as const, pickup: run.gifts.bonus! },
        ...track.goldStars!.map((pickup) => ({
          kind: "star" as const,
          pickup,
        })),
      ];
      for (const { kind, pickup } of pickups) {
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

it("makes every official floor spike lethal and every piston a half-health launch", () => {
  const guarded = new Set<string>();
  for (const track of officialTracks) {
    const run = new TrackRun(track);
    for (const trap of run.traps) {
      if (trap.style !== "piston") {
        expect(trap.damage, track.name).toBe(1);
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
it.each([
  ["Claim Jumper", "star", "teeth"],
  ["Pyramid Panic", "star", "teeth"],
  ["Pyramid Panic", "gift", "teeth"],
  ["Cirrus Sprint", "star", "ice"],
])(
  "wrecks the car only on raised spikes by the %s %s",
  (name, prize, style) => {
    const track = officialTracks.find((t) => t.name === name)!;
    registerCustomTrack(track);
    const sim = new Simulation();
    try {
      sim.startTrack(track.id);
      sim.step({});
      const run = sim.trackRun!;
      const pickup = prize === "star" ? track.goldStars![0] : run.gifts.bonus;
      const trap = run.traps.find((t) => t.origin === pickup)!;
      expect(trap.style).toBe(style);
      const plate = trap.plates[Math.floor(trap.plates.length / 2)];
      const pos = { x: plate.x, y: plate.y + 1.9, z: plate.z };
      sim.body.setTranslation(pos, true);
      sim.previousPosition.copy(pos);
      expect(touching(trap, pos, 0)).toBe(false);
      sim.step({});
      expect(sim.integrity).toBe(1);
      sim.ticks = Math.round(2 / DT);
      expect(touching(trap, pos, 2)).toBe(true);
      sim.step({});
      expect(sim.integrity).toBe(0);
      expect(sim.status).toBe("wrecked");
      expect(
        sim.damageEvents.filter((e) => e.source === "floor-" + style),
      ).toHaveLength(1);
    } finally {
      sim.dispose();
    }
  },
);
