import { beforeAll, it, expect } from "vitest";
import { Vector3 } from "three";
import { EditorStore } from "../src/editor-state";
import { slab } from "../src/road-surface";
import { Rig } from "../src/journeys/rig";
import { model } from "../src/journeys/models";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { DT } from "../src/clock";
import { driver } from "./journey-driver";

beforeAll(initPhysics);
const tracks = officialFileTracks.filter(
  (t) => t.custom?.backgroundTemplate === "silver-screen-studios",
);
for (const track of tracks) {
  it(
    "drives the silver line of " + track.name,
    () => {
      registerCustomTrack(track);
      const s = new Simulation();
      try {
        s.startTrack(track.id, "easy", 1);
        const run = s.trackRun!,
          drive = driver(track.custom!, false, false);
        s.magicPortals = true;
        const hits: number[] = [];
        const stars = s.journey.rigs.filter((r) => r.p.kind === "silver-star");
        let prev = 0,
          last = "",
          missing: number[] = [];
        for (
          let i = 0;
          i < 160 / DT && s.status === "driving" && run.status === "running";
          i++
        ) {
          const input = drive(s);
          s.step(input);
          if (s.starBoost === 1 && prev < 1) hits.push(s.time);
          prev = s.starBoost;
          if (i % 30 === 0)
            last = [
              input.id,
              input.error.toFixed(2),
              s.time.toFixed(2),
              s.body.translation().y.toFixed(2),
              s.integrity.toFixed(2),
            ].join("/");
        }
        stars.forEach((r, i) => {
          if (r.lastHit < 0) missing.push(i + 1);
        });
        const intervals = hits.slice(1).map((t, i) => t - hits[i]);
        const average = (hits.at(-1)! - hits[0]) / (hits.length - 1);
        const result = [
          track.name,
          run.status,
          hits.length + "/" + stars.length,
          average.toFixed(2),
          Math.max(...intervals).toFixed(2),
          last,
          run.checkpoint,
          run.stars.size,
          run.gifts.bonus?.taken,
          s.portals.lastUse,
          s.damageEvents.at(-1)?.source,
          missing.slice(0, 9).join(","),
        ].join(" ");
        console.log("LINE", result);
        expect(run.status, result).toBe("completed");
        expect(hits.length, result).toBe(stars.length);
        expect(run.stars.size).toBe(0);
        expect(run.gifts.bonus?.taken).toBe(false);
        expect(s.portals.lastUse).toBe(-Infinity);
        expect(missing).toEqual([]);
        expect(Math.abs(average - 2)).toBeLessThan(0.08);
        expect(Math.max(...intervals)).toBeLessThan(2.35);
        expect(Math.min(...intervals)).toBeGreaterThan(1.7);
      } finally {
        s.dispose();
      }
    },
    120000,
  );
}

it("keeps every silver star flush with the asphalt, including the tips on slopes", () => {
  const geo = model(
    new Rig({ kind: "silver-star", id: "pad", x: 0, z: 0 }).pieces[0],
  );
  const positions = geo.attributes.position;
  const vertices = Array.from({ length: positions.count }, (_, i) =>
    new Vector3().fromBufferAttribute(positions, i),
  );
  geo.dispose();
  expect(tracks).toHaveLength(8);
  for (const track of tracks) {
    const l = track.custom!,
      roads = l.solids.filter((s) => /^(line|lip|bend)-/.test(s.id)).map(slab);
    const pads = l.prefabs.filter((p) => p.kind === "silver-star");
    expect(pads.length).toBeGreaterThan(20);
    for (const p of pads) {
      const r = new Rig(p);
      r.pose(0);
      let maxError = 0;
      for (const v of vertices) {
        const wp = v
          .clone()
          .multiplyScalar(r.scale)
          .applyQuaternion(r.pieces[0].rotation)
          .add(r.pieces[0].world);
        const surface = Math.max(...roads.map((top) => top(wp.x, wp.z)));
        maxError = Math.max(
          maxError,
          Math.abs((wp.y - surface) * Math.cos(p.angle ?? 0) - 0.01),
        );
      }
      expect(maxError, track.name + " " + p.id).toBeLessThan(0.0001);
    }
  }
});

it("doubles motor force, raises top speed and fades to normal without refreshing from the same star", () => {
  const track = tracks[0];
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 1);
    const base = s.effectiveTopSpeed;
    const play = driver(track.custom!, false, false);
    for (let i = 0; i < 5 / DT && !s.starBoost; i++) s.step(play(s));
    expect(s.starBoost).toBe(1);
    expect(s.effectiveTopSpeed).toBeCloseTo(1.2 * base);
    s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    s.step({ throttle: 1 });
    expect(s.vehicle.wheelEngineForce(0)).toBeCloseTo(22000);
    s.run(1 - 2 * DT);
    expect(s.starBoost).toBe(1);
    s.run(0.75);
    expect(s.starBoost).toBeCloseTo(0.5);
    expect(s.effectiveTopSpeed).toBeCloseTo(1.1 * base);
    s.run(0.75);
    expect(s.starBoost).toBe(0);
    s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    s.step({ throttle: 1 });
    expect(s.vehicle.wheelEngineForce(0)).toBeCloseTo(11000);
    expect(s.effectiveTopSpeed).toBe(base);
  } finally {
    s.dispose();
  }
});

it("places a silver star on the real plane of an editor ramp below sea level", () => {
  const editor = new EditorStore("Star slope");
  const ramp = {
    id: "ramp",
    kind: "ramp" as const,
    x: 12,
    y: -13,
    z: 27,
    w: 42,
    h: 1,
    d: 80,
    angle: -0.16,
    yaw: 0.46,
    roll: 0.2,
    color: 0xffffff,
  };
  editor.level.solids = [ramp];
  const p = editor.addPrefab("silver-star", { x: 10, y: 44, z: 36 });
  expect(p.y).toBeCloseTo(slab(ramp)(10, 36));
  expect(p.angle).toBe(ramp.angle);
  expect(p.roll).toBe(ramp.roll);
  expect(p.yaw).toBe(ramp.yaw);
});
