import { beforeAll, expect, it } from "vitest";
import { idealLineSeconds } from "../scripts/ideal-line.mjs";
import { scanLevel } from "../scripts/level-zfight.mjs";
import { Line3, Vector3 } from "three";
import { DT } from "../src/clock";
import { prefabSection, registerCustomTrack, toTrack, validateCustomLevel } from "../src/custom-level";
import { canyonWorldPoint, slimeFrame, stormFrame, stormMote } from "../src/canyon-hazards";
import { dungeonHazards } from "../src/dungeon-hazards";
import { collectionById } from "../src/level-collections";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";
import { TrackRun } from "../src/track-run";
import { approaches } from "./pickup-approaches";

const track = officialFileTracks.find((t) => t.id === "custom:stormfall-canyon")!;
const level = track.custom!;
beforeAll(async () => {
  await initPhysics();
  registerCustomTrack(track);
});

it("passes official race, geometry, pace and secret approach checks", () => {
  validateCustomLevel(level);
  expect(collectionById("outdoor-adventures").trackIds.at(-2)).toBe(track.id);
  expect(scanLevel(level).suspects).toEqual([]);
  expect(idealLineSeconds(level)).toBeGreaterThanOrEqual(30);
  expect(idealLineSeconds(level)).toBeLessThanOrEqual(level.medals.gold);
  const roads = level.solids.filter((s) => s.kind === "road");
  expect(roads.length).toBeGreaterThan(20);
  expect(roads.every((s) => s.texture === "red_bricks")).toBe(true);
  expect(prefabSection("laser-storm")).toBe("lethal");
  expect(prefabSection("slime-volcano")).toBe("dangerous");
  const storms = dungeonHazards(track).filter((h) => h.kind === "laser-storm");
  expect(storms.filter((h) => !h.beamWidth)).toHaveLength(8);
  expect(storms.filter((h) => h.beamWidth)).toHaveLength(1);
  expect(track.goldStars).toHaveLength(1);
  const run = new TrackRun(track);
  for (const kind of ["gift", "star"] as const) {
    const prize = kind === "gift" ? run.gifts.bonus! : track.goldStars![0];
    expect(approaches(track, prize, kind, run.traps).triple, kind).toBeUndefined();
  }
});

function drive(test: (s: Simulation) => void) {
  const sim = new Simulation();
  try {
    sim.startTrack(track.id, "easy", 1);
    test(sim);
  } finally {
    sim.dispose();
  }
}

it("keeps every restart clear of low strikes throughout the time limit", () => {
  const restarts = [level.spawn, ...level.checkpoints.slice(0, -1)].map(
    (p) => new Vector3(p.x, p.y!, p.z),
  );
  const nearest = new Vector3();
  for (const cell of dungeonHazards(track).filter((h) => h.kind === "laser-storm")) {
    let closest = Infinity;
    for (let tick = 0; tick < level.limit! / DT; tick += 4) {
      const time = tick * DT;
      const { pair, live } = stormFrame(cell, time);
      if (!live) continue;
      const beam = new Line3(
        canyonWorldPoint(cell, stormMote(pair * 2, time, cell.beamWidth)),
        canyonWorldPoint(cell, stormMote(pair * 2 + 1, time, cell.beamWidth)),
      );
      for (const p of restarts)
        closest = Math.min(closest, beam.closestPointToPoint(p, true, nearest).distanceTo(p));
    }
    expect(closest, cell.id).toBeGreaterThan(4.5);
  }
});

it("can drive the rim to a gold finish on one life with the storms running", () => {
  const waypoints = [
    [129, -78, 18],
    [98, -70, 18],
    [78, -62, 18],
    [40, -62, 18],
    [-16, -62, 18],
    [-60, -54, 18],
    [-111, -44, 18],
    [-142, -37, 14],
    [-156, -29, 12],
    [-165, -13, 12],
    [-164, 13, 14],
    [-157, 39, 14],
    [-164, 65, 14],
    [-157, 88, 13],
    [-141, 112, 13],
    [-127, 123, 12],
    [-111, 122, 13],
    [-90, 110, 15],
    [-64, 87, 16],
  ];
  drive((sim) => {
    // Time the launch to cross the opening gate during its dark phase.
    sim.run(1.5, { brake: 1 });
    let index = 0;
    const run = sim.trackRun!;
    for (let i = 0; i < level.medals.gold / DT && run.status === "running"; i++) {
      const p = sim.body.translation(),
        v = sim.body.linvel(),
        q = sim.body.rotation();
      const [x, z, cap] = waypoints[index];
      if (Math.hypot(p.x - x, p.z - z) < 6 && index < waypoints.length - 1) index++;
      const heading = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
      const turn = Math.atan2(x - p.x, z - p.z) - heading;
      const pace = Math.hypot(v.x, v.z);
      sim.step({
        steer: Math.max(-1, Math.min(1, Math.atan2(Math.sin(turn), Math.cos(turn)) * 2.5)),
        throttle: pace < cap ? 1 : 0,
        brake: pace > cap + 0.65 ? 0.65 : 0,
      });
    }
    expect(
      run.status,
      JSON.stringify({
        index,
        t: sim.time,
        p: sim.body.translation(),
        events: sim.damageEvents.slice(-3),
      }),
    ).toBe("completed");
    expect(run.checkpoint).toBe(level.checkpoints.length);
    expect(run.elapsed).toBeLessThan(level.medals.gold);
  });
}, 60000);

it("burns only on contact with the live blue segment in a rotated cell", () => {
  const h = dungeonHazards(track).find((p) => p.kind === "laser-storm")!;
  const at = h.delay! + 0.08;
  expect(stormFrame(h, at).live).toBe(true);
  expect(stormFrame(h, at - 0.25).live).toBe(false);
  const p = canyonWorldPoint(h, stormMote(0, at).lerp(stormMote(1, at), 0.5));
  drive((s) => {
    s.body.setTranslation(p, true);
    s.world.propagateModifiedBodyPositionsToColliders();
    s.time = at - 0.25;
    s.dungeon.after();
    expect(s.integrity).toBe(1);
    s.time = at;
    s.dungeon.after();
    expect(s.damageEvents.at(-1)?.source).toBe("laser-storm");
    expect(s.status).toBe("driving");
    expect(s.fireDamageTaken).toBeCloseTo(DT / 1.5, 5);
  });
});

it("keeps the opening beam live for two seconds and burns through a car in 1.5", () => {
  const h = dungeonHazards(track).find((p) => p.beamWidth)!;
  expect(h.beamWidth).toBe(26);
  const start = h.delay!;
  expect(stormFrame(h, start - 0.01).live).toBe(false);
  expect(stormFrame(h, start).live).toBe(true);
  expect(stormFrame(h, start + 2 - DT).live).toBe(true);
  expect(stormFrame(h, start + 2).live).toBe(false);
  expect(stormMote(0, start, h.beamWidth)).toEqual(stormMote(0, start + 1, h.beamWidth));
  drive((s) => {
    const pos = { x: h.x, y: h.y! + 1.4, z: h.z };
    s.body.setTranslation(pos, true);
    s.world.propagateModifiedBodyPositionsToColliders();
    for (let i = 0; i < 1.5 / DT; i++) {
      s.ticks = i;
      s.time = start + i * DT;
      s.dungeon.after();
      s.dungeon.after(); // Overlapping beams still count as one tick.
      const losses = s.damageEvents.filter((e) => e.source === "laser-storm-part");
      expect(losses.length).toBe(Math.floor(((i + 1) * DT) / 0.375));
      expect(s.fireDamageTaken).toBeCloseTo(((i + 1) * DT) / 1.5, 4);
      if (i < 1.5 / DT - 1) expect(s.status).toBe("driving");
    }
    expect(s.status).toBe("wrecked");
    expect(
      new Set(s.damageEvents.filter((e) => e.source === "laser-storm-part").map((e) => e.part)).size,
    ).toBe(4);
  });
});

it("burns a parked high-clearance truck on its suspension at the first crossing", () =>
  drive((s) => {
    const beam = dungeonHazards(track).find((h) => h.beamWidth)!;
    // Let the suspension settle naturally. Placing the body at beam height
    // masks a miss between the bottom of the chassis and the beam core.
    s.body.setTranslation({ x: beam.x, y: beam.y! + 2, z: beam.z }, true);
    const halfYaw = (beam.yaw ?? 0) / 2;
    s.body.setRotation({ x: 0, y: Math.sin(halfYaw), z: 0, w: Math.cos(halfYaw) }, true);
    let ticks = 0;
    for (let i = 0; i < 2 / DT && s.status === "driving"; i++) {
      const active = stormFrame(beam, s.time).live;
      s.step({ brake: 1 });
      if (!active) {
        expect(s.integrity).toBe(1);
        continue;
      }
      const exposure = ++ticks * DT;
      const burn = exposure / 1.5;
      expect(s.inFlames).toBe(true);
      expect(s.integrity).toBeCloseTo(1 - burn, 5);
      expect(s.fireDamageTaken).toBeCloseTo(burn, 5);
      const losses = s.damageEvents.filter((e) => e.source === "laser-storm-part");
      expect(losses).toHaveLength(Math.floor(burn * 4));
      if (exposure < 1.5) expect(s.status).toBe("driving");
    }
    expect(ticks * DT).toBeCloseTo(1.5);
    expect(s.status).toBe("wrecked");
  }));

it("counts partial exposures and smolders after leaving a hot beam", () =>
  drive((s) => {
    for (let tick = 0; tick < 150; tick++) {
      s.ticks = tick;
      s.burnLaser();
    }
    s.step();
    expect(s.smolderRemaining).toBeGreaterThan(0);
    const before = s.integrity;
    s.run(0.25);
    expect(s.integrity).toBeLessThan(before);
    expect(s.smolderDamageTaken).toBeGreaterThan(0);
  }));

it("lands three harmless plumes on the deck, slows and damages only in wet slime for five seconds", () => {
  const h = dungeonHazards(track).find((p) => p.kind === "slime-volcano")!;
  expect(h.splashes!.map((p) => p.y)).toEqual([0, 0, 0]);
  expect(slimeFrame(2.8, 0, 0).radius).toBeGreaterThan(slimeFrame(5, 0, 0).radius);
  expect(slimeFrame(7.5, 0, 0).remaining).toBe(0);
  drive((s) => {
    const p = h.splashes![0];
    const y = h.y!;
    s.body.setTranslation({ x: h.x, y: y + 27, z: h.z }, true);
    s.time = (h.phase % 2) + 0.2;
    s.dungeon.after();
    expect(s.integrity).toBe(1);
    s.body.setTranslation({ x: h.x + p.x, y: y + 1, z: h.z + p.z }, true);
    s.body.setLinvel({ x: 0, y: 0, z: 6 }, true);
    s.dungeon.after();
    expect(s.integrity).toBe(1);
    s.time = (h.phase % 2) + 2.8;
    s.body.setLinvel({ x: 0, y: 0, z: 18 }, true);
    s.dungeon.after();
    expect(s.body.linvel().z).toBeLessThan(18);
    expect(s.integrity).toBe(1);
    s.body.setLinvel({ x: 0, y: 0, z: 6 }, true);
    s.time = (h.phase % 2) + 3;
    s.dungeon.after();
    expect(s.body.linvel().z).toBeLessThan(6);
    expect(s.integrity).toBeCloseTo(0.955);
    s.time += 0.3;
    s.dungeon.after();
    expect(s.integrity).toBeCloseTo(0.91);
    s.time = (h.phase % 2) + 7.6;
    s.dungeon.after();
    expect(s.integrity).toBeCloseTo(0.91);
  });
});

it("can collect both detour prizes without losing the car", () => {
  for (const gift of [false, true])
    drive((s) => {
      s.body.setTranslation({ x: gift ? 66 : -54, y: 16.2, z: 22 }, true);
      s.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      s.body.setLinvel({ x: 0, y: 0, z: 10 }, true);
      const picked = () => (gift ? s.trackRun!.gifts.bonus!.taken : s.trackRun!.stars.size === 1);
      for (let i = 0; i < 2 / DT && !picked() && s.status === "driving"; i++) s.step({ throttle: 0.4 });
      expect(
        picked(),
        JSON.stringify({ gift, pos: s.body.translation(), events: s.damageEvents.slice(-2) }),
      ).toBe(true);
      expect(s.status).toBe("driving");
    });
});

it("matches resized storms to the beam and resolves resized shots on the original road", () => {
  const custom = structuredClone(level);
  custom.name = "Resized canyon";
  const storm = custom.prefabs.find((p) => p.kind === "laser-storm")!;
  const cone = custom.prefabs.find((p) => p.kind === "slime-volcano")!;
  storm.resizeScale = cone.resizeScale = 2;
  for (const p of cone.spots!) {
    p.x /= 2;
    p.z /= 2;
  }
  const scaled = toTrack(custom);
  registerCustomTrack(scaled);
  const s = new Simulation();
  try {
    s.startTrack(scaled.id);
    const scaledSim = s.resizedPrefabs[0].sim;
    const mech = scaledSim.dungeon.mechanisms;
    const cell = mech.find((m) => m.h.id === storm.id)!.h;
    expect(mech.find((m) => m.h.id === cone.id)!.h.splashes!.map((p) => p.y)).toEqual([0, 0, 0]);
    s.time = cell.delay! + 0.1;
    const p = canyonWorldPoint(cell, stormMote(0, s.time).lerp(stormMote(1, s.time), 0.5));
    s.body.setTranslation(s.resizedPrefabs[0].space.toWorld(p), true);
    s.world.propagateModifiedBodyPositionsToColliders();
    scaledSim.dungeon.after();
    expect(s.status).toBe("driving");
    expect(s.fireDamageTaken).toBeCloseTo(DT / 1.5, 5);
  } finally {
    s.dispose();
  }
});

it("lets the car drive over the waterfall lip and fall to the pool", () =>
  drive((s) => {
    s.body.setTranslation({ x: -54, y: 15.8, z: 38 }, true);
    s.body.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    s.body.setLinvel({ x: 0, y: 0, z: 6 }, true);
    s.run(2.5, { throttle: 0.2 });
    expect(s.body.translation().z).toBeGreaterThan(40);
    expect(s.body.translation().y).toBeLessThan(3);
    expect(s.trackRun!.status).toBe("failed");
  }));
