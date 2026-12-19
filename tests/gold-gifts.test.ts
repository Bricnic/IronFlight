import { expect, it } from "vitest";
import { officialTracks } from "../src/official-levels";
import { TrackRun } from "../src/track-run";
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

it("never grants a life to a wreck or places official bonuses in editor copies", () => {
  const run = new TrackRun(pyramid);
  const b = run.gifts.bonus!;
  run.step(0.01, b, b, 0);
  expect(b.taken).toBe(false);
  expect(run.status).toBe("failed");
  expect(
    new TrackRun({ ...pyramid, sourceFile: undefined }).gifts.bonus,
  ).toBeUndefined();
});
