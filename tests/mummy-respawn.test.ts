import { beforeAll, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { Kit } from "../src/tours/kit";
import { mummy } from "../src/tours/pyramid";
import { Tomb } from "../src/tours/tomb";
import { tombSolid } from "../src/tours/prefabs";
import { respawnPose, TrackRun } from "../src/track-run";

beforeAll(initPhysics);
const pyramid = officialTracks.find(t => t.id === "custom:pyramid-panic")!;
const prefab = pyramid.custom!.prefabs.find(s => s.id === "coffin--1")!;
const coffin = tombSolid(prefab)!;
const pos = (x: number, z = 0) => ({ x, y: 2, z });

it.each([0, 2])("protects the actual spawn after %i gates, including a nearby coffin", gates => {
  const spawn = respawnPose(pyramid, gates);
  // Put a coffin close enough to test both distance limits at the spawn.
  const run = new TrackRun({
    ...pyramid,
    custom: {
      ...pyramid.custom!,
      prefabs: [{ ...prefab, x: 14.5, z: spawn.z }],
    },
  }, "default", 2);
  const tomb = run.tour!.tomb!;
  const [m] = tomb.mummies;
  const here = (x: number) => pos(x, spawn.z);
  if (!gates) {
    run.step(DT, spawn, here(5.79), 1);
    expect(m.wake).toBeUndefined();
  }
  for (const gate of pyramid.checkpoints.slice(0, gates))
    run.step(DT, pos(gate.x, gate.z - 1), pos(gate.x, gate.z + 1), 1);
  expect(run.checkpoint).toBe(gates);
  run.step(DT, here(5.79), here(5.8), 1);
  expect(m.wake).toBeDefined();
  run.step(DT, here(5.8), here(5.8), 0);
  run.step(3.6, here(5.8), here(5.8), 0);
  expect(run.respawnRequested).toBe(true);
  run.step(DT, spawn, here(5.79), 1);
  expect(m.returning).toBe(true);
  expect(tomb.damage).toBe(0);
  run.step(DT, here(5.79), here(5.8), 1);
  expect(m.returning).toBe(false);
  expect(m.x).toBeLessThan(m.home.x);
});

it("does not wake a returning mummy at the old trigger, even after it reaches home", () => {
  const tomb = new Tomb([{ ...coffin, x: 0, z: 0 }], pos(60));
  const [m] = tomb.mummies;
  tomb.step(pos(30), 0, DT);
  tomb.step(pos(30), 1, DT);
  tomb.onDeath(pos(60));
  tomb.stepMummies(2, 1);
  expect(m.x).toBe(m.home.x);
  tomb.step(pos(11.61), 3, DT);
  expect(m.x).toBe(m.home.x);
  tomb.step(pos(11.6), 4, DT);
  expect(m.x).toBeGreaterThan(m.home.x);
});

it("retraces a passage corner and can reengage partway home after a fall", () => {
  const tomb = new Tomb([{ ...coffin, x: 0, z: 0 }], pos(-90));
  const [m] = tomb.mummies;
  tomb.step(pos(30), 0, DT);
  tomb.step(pos(30), 1, DT);
  for (let i = 0; i < 3 / DT; i++) tomb.step(pos(30, 30), 1 + i * DT, DT);
  expect(m.x).toBe(30);
  expect(m.z).toBeGreaterThan(10);
  tomb.onDeath(pos(60, 60));
  const z = m.z;
  tomb.stepMummies(5, 1);
  expect(m.x).toBe(30);
  expect(m.z).toBeLessThan(z);
  const retreatZ = m.z;
  tomb.step(pos(30, retreatZ + 10), 6, DT);
  expect(m.z).toBeGreaterThan(retreatZ);
  expect(m.returning).toBe(false);
});

it("skirts the checkpoint when it lies on the way back to the coffin", () => {
  const tomb = new Tomb([{ ...coffin, x: -30, z: 0 }], pos(-90));
  const [m] = tomb.mummies;
  // Lead the mummy past the gate, then lose a life on its far side.
  tomb.step(pos(0), 0, DT);
  tomb.step(pos(0), 1, DT);
  for (let i = 0; i < 4 / DT; i++) tomb.step(pos(30), 1 + i * DT, DT);
  expect(m.x).toBeGreaterThan(2 * tomb.carLength);
  tomb.onDeath(pos(0));
  let closest = Infinity;
  for (let i = 0; i < 15 / DT; i++) {
    tomb.step(pos(0), 5 + i * DT, DT);
    closest = Math.min(closest, Math.hypot(m.x, m.z));
  }
  expect(closest).toBeGreaterThan(tomb.carLength);
  expect(m.x).toBe(m.home.x);
  expect(m.z).toBe(m.home.z);
});

it.each([
  ["custom:curse-of-anubis", 0],
  ["custom:pyramid-panic", 2],
] as const)("walks home during the death countdown in %s and leaves a parked respawn alone", (id, gates) => {
  const track = officialTracks.find(t => t.id === id)!;
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.setVehicle("school-bus");
    sim.startTrack(id, "easy", 3);
    const run = sim.trackRun!;
    const tomb = run.tour!.tomb!;
    const [m, sleeping] = tomb.mummies;
    expect(tomb.carLength).toBeCloseTo(5.95);
    for (const g of track.checkpoints.slice(0, gates))
      run.step(DT, pos(g.x, g.z - 1), pos(g.x, g.z + 1), 1);
    const target = pos(m.home.x + 30, m.home.z);
    sim.body.setTranslation(target, true);
    sim.previousPosition.copy(target);
    for (let i = 0; i < 4 / DT && !run.awaitingRespawn; i++) sim.step({});
    expect(run.awaitingRespawn).toBe(true);
    expect(m.returning).toBe(true);
    expect(m.trail).toHaveLength(0);
    const deathX = m.x;
    for (let i = 0; i < 1 / DT; i++) sim.step({});
    expect(m.x).toBeLessThan(deathX);
    expect(run.awaitingRespawn).toBe(true);
    for (let i = 0; i < 6 / DT; i++) sim.step({});
    const spawn = respawnPose(track, gates);
    const p = sim.body.translation();
    expect(Math.hypot(p.x - spawn.x, p.z - spawn.z)).toBeLessThan(1);
    expect(run.respawns).toBe(1);
    expect(sim.integrity).toBe(1);
    expect(m.x).toBe(m.home.x);
    expect(m.z).toBe(m.home.z);
    expect(sleeping.wake).toBeUndefined();
  } finally {
    sim.dispose();
  }
});

it.each(["custom:pyramid-panic", "custom:curse-of-anubis"] as const)(
  "keeps walking on the last wreck in %s without changing the result",
  id => {
    const track = officialTracks.find(t => t.id === id)!;
    registerCustomTrack(track);
    const sim = new Simulation();
    try {
      sim.startTrack(id, "easy", 1);
      const run = sim.trackRun!;
      const [m, sleeping] = run.tour!.tomb!.mummies;
      const target = pos(m.home.x + 30, m.home.z);
      sim.body.setTranslation(target, true);
      sim.previousPosition.copy(target);
      for (let i = 0; i < 4 / DT && run.status === "running"; i++) sim.step({});
      expect(run.reason).toBe("wrecked");
      expect(m.returning).toBe(true);
      const finishedAt = run.elapsed;
      const deathX = m.x;
      expect(deathX).toBeGreaterThan(m.home.x + 7);

      const kit = new Kit();
      const node = kit.at({ ...target, yaw: 0 }, () => mummy(kit, m));
      kit.build();
      const render = () => kit.update(run.elapsed, target, undefined, false);
      render();
      const [left, right] = node.children[0].children;
      const firstStep = left.rotation.x;
      sim.run(0.25, {});
      render();
      expect(node.position.x).toBeCloseTo(deathX - 7 * 0.25, 3);
      expect(left.rotation.x).not.toBeCloseTo(firstStep, 4);
      expect(left.rotation.x).toBeCloseTo(-right.rotation.x);

      sim.run(5, {});
      render();
      expect(node.position.x).toBe(m.home.x);
      expect(node.position.z).toBe(m.home.z);
      expect(left.rotation.x).toBe(0);
      expect(node.position.y).toBe(m.home.y - m.home.h / 2);
      expect(run.status).toBe("failed");
      expect(run.elapsed).toBe(finishedAt);
      expect(run.respawns).toBe(0);
      expect(sleeping.wake).toBeUndefined();
    } finally {
      sim.dispose();
    }
  },
);
