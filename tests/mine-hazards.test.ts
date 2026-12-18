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
it("tears a physical part off the car and flings it clear on a millipede strike", () => {
  const s = scenario("millipede-wall");
  const loose = [...s.parts.values()].filter((p) => p.body);
  expect(loose).toHaveLength(1);
  expect(loose[0].health).toBe(0);
  expect(loose[0].body!.linvel().y).toBeGreaterThan(2);
  s.run(0.25);
  expect(
    s.damageEvents.filter((e) => e.source === "millipede-part"),
  ).toHaveLength(1);
  s.dispose();
});
it.each([
  ["tnt-pile", 3],
  ["nitro-barrel", 6],
] as const)("launches %s by %i car heights", (kind, heights) => {
  const s = scenario(kind);
  const body = s.parts.get("chassis-front")!.body ?? s.body;
  const start = body.translation().y;
  let peak = start;
  for (let i = 0; i < 360; i++) {
    s.step();
    peak = Math.max(peak, body.translation().y);
  }
  expect((peak - start) / 3.81).toBeCloseTo(heights, 0);
  s.dispose();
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

it("knocks a car away from a rising mole exactly once per eruption", () => {
  const s = scenario("mole-hole");
  s.run(0.12);
  expect(s.snapshot().integrity).toBeCloseTo(0.85, 4);
  expect(Math.abs(s.body.linvel().x)).toBeGreaterThan(1);
  expect(s.mines.bursts.some((b) => b.kind === "mole-hole")).toBe(true);
});
it("can take damage from a wide hurtbox outside the physical mole", () => {
  const s = scenario("mole-hole", { x: 7, hurtW: 18 });
  s.run(0.1);
  expect(s.snapshot().integrity).toBeCloseTo(0.85, 4);
  expect(Math.abs(s.body.linvel().x)).toBeLessThan(0.1);
});
it("coasts straight after one strike and digs within a second", () => {
  const s = scenario("millipede-wall");
  const b = s.mines.bugs[0];
  const yaw = b.yaw;
  s.run(0.5);
  expect(b.coast).toBeCloseTo(0.5, 2);
  expect(b.yaw).toEqual(yaw);
  expect(Math.hypot(b.position.x, b.position.z + 40)).toBeCloseTo(
    (70 / 3.6) * 0.5,
    0,
  );
  s.run(0.55);
  expect(b.dig).toBeGreaterThan(0);
  s.run(0.9);
  expect(s.mines.bugs.length).toBe(0);
});
it("lets a pursuing millipede set off a barrel away from the car", () => {
  const l = blankLevel("Chain reaction");
  l.prefabs = [
    { id: "breach", kind: "millipede-wall", x: 27, z: -40 },
    { id: "barrel", kind: "nitro-barrel", x: 18, z: -40 },
  ];
  const t = toTrack(validateCustomLevel(l));
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  s.run(0.5);
  expect(s.mines.broken.has("barrel")).toBe(true);
  expect(s.snapshot().integrity).toBe(1);
});

it("disables a boulder's damage without freezing the rolling body", () => {
  const s = scenario("boulder", {
    x: 8,
    yaw: -Math.PI / 2,
    enableHurtbox: false,
  });
  const rock = s.dungeon.mechanisms[0];
  expect(rock.triggered).toBe(true);
  s.run(0.55);
  expect(s.damageEvents.some((e) => e.source === "boulder")).toBe(false);
});
it("allows a boulder to do damage while passing through the car", () => {
  const s = scenario("boulder", {
    x: 8,
    yaw: -Math.PI / 2,
    enableHitbox: false,
  });
  s.run(0.55);
  expect(s.damageEvents.some((e) => e.source === "boulder")).toBe(true);
});
