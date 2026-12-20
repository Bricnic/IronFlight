import { beforeAll, expect, it } from "vitest";
import { blankLevel, registerCustomTrack, toTrack, validateCustomLevel } from "../src/custom-level";
import { initPhysics, Simulation } from "../src/simulation";

beforeAll(initPhysics);

function scenario(kind: string) {
  const level = blankLevel("Scenery contact");
  level.prefabs = [{ id: "fixture", kind, x: 0, y: 16, z: 0, yaw: Math.PI / 2 }];
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  return sim;
}

it.each(["cloud-puff", "cave-fairy", "firefly"])("%s reacts once on touch without wrecking the car", kind => {
  const sim = scenario(kind);
  try {
    const m = sim.dungeon.mechanisms.find(m => m.h.id === "fixture")!;
    sim.run(0.25, {});
    expect(m.contacts).toBe(0);
    sim.body.setTranslation(m.colliders[0].translation(), true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.run(0.1, {});
    expect(m.contacts).toBe(1);
    expect(m.colliders.every(c => !c.isEnabled())).toBe(true);
    expect(sim.integrity).toBe(1);
  } finally {
    sim.dispose();
  }
});

it.each([
  ["start-gate", 3, 9.8],
  ["koi-pond", 0.3, 7.4],
] as const)("%s has solid edges with a clear center", (kind, y, z) => {
  const sim = scenario(kind);
  try {
    const { colliders } = sim.dungeon.mechanisms.find(m => m.h.id === "fixture")!;
    const blocked = (z: number) => colliders.some(c => !c.isSensor() && c.containsPoint({ x: 0, y: 16 + y, z }));
    expect(blocked(z)).toBe(true);
    expect(blocked(-z)).toBe(true);
    expect(blocked(0)).toBe(false);
  } finally {
    sim.dispose();
  }
});
