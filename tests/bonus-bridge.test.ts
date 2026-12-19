import { beforeAll, expect, it } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { officialTracks } from "../src/official-levels";

const track = officialTracks.find((t) => t.name === "Gumdrop Meadows")!;
beforeAll(async () => {
  await initPhysics();
  registerCustomTrack(track);
});

it("puts the life on the middle plank over a 3x3 field of snap jaws", () => {
  const level = track.custom!;
  const planks = level.prefabs
    .filter((p) => p.kind === "rickety-plank")
    .sort((a, b) => a.x - b.x);
  const jaws = level.prefabs.filter(
    (p) => p.kind === "candy-snap-jaws" && p.id.startsWith("bonus-jaw-"),
  );
  expect(planks).toHaveLength(7);
  const mid = planks[3];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      expect(
        jaws.some(
          (p) => p.x === mid.x + 10 * i && p.z === mid.z + 10 * j && p.y === 0,
        ),
      ).toBe(true);
  const sim = new Simulation();
  sim.startTrack(track.id);
  expect(sim.trackRun!.gifts.bonus).toMatchObject({
    x: mid.x,
    y: 9.9,
    z: mid.z,
  });
});

it("can drive up, take the gift and leave before the planks fall", () => {
  const s = new Simulation();
  s.startTrack(track.id);
  s.step({});
  const b = s.trackRun!.gifts.bonus!;
  const p = { x: b.x - 48, y: 1.95, z: b.z };
  s.body.setTranslation(p, true);
  s.previousPosition.copy(p);
  s.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true);
  s.body.setLinvel({ x: 16, y: 0, z: 0 }, true);
  for (let i = 0; i < 720 && s.body.translation().x < b.x + 44; i++)
    s.step({ throttle: 0.6 });
  expect(b.taken).toBe(true);
  expect(s.trackRun!.lives).toBe(2);
  expect(s.body.translation().x).toBeGreaterThanOrEqual(b.x + 44);
  expect(s.body.translation().y).toBeLessThan(4);
  expect(s.damageEvents.some((e) => e.source === "rickety-plank")).toBe(true);
});

it("drops a stalled truck into the lethal jaws", () => {
  const s = new Simulation();
  s.startTrack(track.id);
  s.step({});
  const b = s.trackRun!.gifts.bonus!;
  const p = { ...b, x: b.x - 2.5 };
  s.body.setTranslation(p, true);
  s.previousPosition.copy(p);
  s.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, true);
  for (
    let i = 0;
    i < 650 && !s.damageEvents.some((e) => e.source === "candy-snap-jaws");
    i++
  )
    s.step({});
  expect(s.damageEvents.map((e) => e.source)).toContain("candy-snap-jaws");
  expect(s.integrity).toBe(0);
});
