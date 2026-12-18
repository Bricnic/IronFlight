import { beforeAll, it, expect } from "vitest";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import { initPhysics, Simulation } from "../src/simulation";
beforeAll(initPhysics);
function scenario(kind: string, patch: Partial<CustomPrefab> = {}) {
  const l = blankLevel("Mine contact");
  l.prefabs = [{ id: "object", x: 0, z: -40, kind, ...patch }];
  const t = toTrack(validateCustomLevel(l));
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  s.step();
  return s;
}
it.each([
  ["tnt-pile", 0.5, 2],
  ["nitro-barrel", 1, 0],
  ["mine-rubble", 0.05, 0],
  ["warning-sign", 0, 0],
  ["millipede-wall", 0.33, 1],
] as const)("resolves %s once", (kind, loss, count) => {
  const s = scenario(kind);
  expect(s.snapshot().integrity).toBeCloseTo(1 - loss, 4);
  expect(
    s.damageEvents.filter(
      (e) =>
        e.source === (kind === "millipede-wall" ? "millipede" : kind) + "-part",
    ),
  ).toHaveLength(count);
  s.step();
  expect(s.snapshot().integrity).toBeCloseTo(1 - loss, 4);
});
it("can independently disable damage and collisions", () => {
  expect(scenario("nitro-barrel", { enableHurtbox: false }).status).toBe(
    "driving",
  );
  expect(scenario("nitro-barrel", { enableHitbox: false }).status).toBe(
    "wrecked",
  );
  expect(scenario("nitro-barrel", { hurtW: 16, x: 7 }).status).toBe("wrecked");
});
