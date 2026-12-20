import { expect, it } from "vitest";
import { officialTracks } from "../src/official-levels";
import { TrackRun } from "../src/track-run";
import { ROUTES } from "../src/routes";
import { goldGifts } from "../src/gold-gifts";
import { PARTS } from "../src/damage";

const pyramid = officialTracks.find((t) => t.id === "custom:pyramid-panic")!;

it("sets the Pyramid Panic gift half a car length before the mummy wakes", () => {
  const run = new TrackRun(pyramid);
  const gift = run.gifts.bonus!;
  const mummy = run.tour!.tomb!.mummies[0];
  const bumper = PARTS.find((p) => p.id === "bumper-front")!;
  const half = bumper.pos[2] + bumper.size[2] / 2;
  expect(gift.z).toBe(mummy.home.z);
  run.step(0.01, gift, gift, 1);
  expect(run.lives).toBe(2);
  expect(mummy.wake).toBeUndefined();
  const edge = { ...gift, x: gift.x - half };
  run.step(0.01, gift, { ...edge, x: edge.x + 0.01 }, 1);
  expect(mummy.wake).toBeUndefined();
  run.step(0.01, edge, { ...edge, x: edge.x - 0.01 }, 1);
  expect(mummy.wake).toBeDefined();
});

it("awards once on a fast pass, stays spent after a wreck and resets on a new run", () => {
  const run = new TrackRun(pyramid, "default", 5);
  const b = run.gifts.bonus!;
  run.elapsed = 12;
  run.step(0.01, { ...b, x: b.x + 4 }, { ...b, x: b.x - 2.7 }, 1);
  expect(run.lives).toBe(6);
  expect(run.gifts.count).toBe(0);
  expect(b.taken).toBe(true);
  run.step(0.01, b, b, 0);
  expect(run.awaitingRespawn).toBe(true);
  run.step(4, b, b, 0);
  expect(run.respawnRequested).toBe(true);
  run.step(0.01, b, b, 1);
  expect(run.lives).toBe(5);
  expect(new TrackRun(pyramid).gifts.bonus?.taken).toBe(false);
  expect(new TrackRun(pyramid).lives).toBe(1);
  expect(new TrackRun(officialTracks[0]).lives).toBe(1);
});

it("never grants a life to a wreck and keeps only explicitly placed bonuses in copies", () => {
  const run = new TrackRun(pyramid);
  const b = run.gifts.bonus!;
  run.step(0.01, b, b, 0);
  expect(b.taken).toBe(false);
  expect(run.status).toBe("failed");
  const copy = { ...pyramid, sourceFile: undefined, custom: structuredClone(pyramid.custom!) };
  expect(new TrackRun(copy).gifts.bonus).toEqual(b);
  copy.custom.prefabs = copy.custom.prefabs.filter(p => p.kind !== "gold-gift");
  expect(new TrackRun(copy).gifts.bonus).toBeUndefined();
});

it("keeps one optional life before the last fifth of every official route", () => {
  expect(Object.keys(goldGifts).sort()).toEqual(
    officialTracks.map((t) => t.id).sort(),
  );
  for (const track of officialTracks) {
    const run = new TrackRun(track);
    const b = run.gifts.bonus!;
    expect(b, track.id).toBeDefined();
    expect(run.gifts.all, track.id).toHaveLength(run.gifts.boxes.length + 1);
    const distance = (p: { x: number; y: number; z: number }) =>
      Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z);
    for (const other of [
      ...run.gifts.boxes,
      ...track.collectibles,
      ...(track.goldStars ?? []),
      ...(track.wings ?? []),
    ])
      expect(distance(other), track.id).toBeGreaterThan(7);
    // Reference drives are sampled along the route. Mines use their ordered gates.
    const line = run.tour?.path ?? [track.spawn, ...track.checkpoints];
    const nearest = line.reduce(
      (best, p, i) => (distance(p) < distance(line[best]) ? i : best),
      0,
    );
    expect(nearest / (line.length - 1), track.id).toBeLessThan(0.8);
    run.elapsed = 10;
    run.step(0.01, b, b, 1);
    run.step(0.01, b, b, 1);
    expect(run.lives, track.id).toBe(2);
    expect(run.gifts.count, track.id).toBe(0);
    expect(run.collected.size, track.id).toBe(0);
  }
});

it("keeps Triple Loop's one bonus in the selected dragon lane", () => {
  const track = officialTracks.find((t) => t.id === "triple-loop")!;
  for (const lane of ROUTES) {
    const { gifts } = new TrackRun(track, lane.id);
    expect(gifts.bonus!.x - lane.x).toBeCloseTo(4.45);
    expect(gifts.bonus!.z).toBe(213);
    expect(gifts.boxes[0].x).toBe(lane.x);
  }
});
