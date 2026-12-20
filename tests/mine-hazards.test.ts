import { Euler, Vector3 } from "three";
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
it("blocks a moving truck at floor crystals without a scripted hazard hit", () => {
  const s = scenario("ore-cluster", { z: -24, yaw: 0.6 });
  try {
    s.run(1.5, { throttle: 1 });
    expect(s.body.translation().z).toBeGreaterThan(-33);
    expect(s.body.translation().z).toBeLessThan(-25);
    expect(s.damageEvents.some((e) => e.source === "collision")).toBe(true);
    expect(s.mines.broken.size).toBe(0);
  } finally {
    s.dispose();
  }
});
it("fits rotated, resized ore around the base and tips", () => {
  const p = {
    x: 12,
    y: 4,
    z: 3,
    yaw: 1.2,
    angle: 0.12,
    roll: -0.1,
    scale: 1.5,
    resizeScale: 2,
  };
  const s = scenario("ore-cluster", p);
  try {
    const inside = (x: number, y: number, z: number) => {
      const point = new Vector3(x, y, z)
        .multiplyScalar(3)
        .applyEuler(new Euler(p.angle, p.yaw, p.roll, "YXZ"))
        .add(p);
      return point.distanceTo(s.world.projectPoint(point, true)!.point) < 0.01;
    };
    expect(inside(0, 0.1, 0)).toBe(true);
    expect(inside(3.85, 5.5, 0)).toBe(true);
    expect(inside(-3.85, 5.5, 0)).toBe(false);
    expect(inside(3, 0.1, 0)).toBe(false);
  } finally {
    s.dispose();
  }
});
it.each([
  ["ore-cluster", [0, 0.2, 0], [8, 0.2, 0]],
  ["mine-arch", [14, 4, 0], [0, 4, 0]],
  ["mine-torch", [0, 0.32, 0.83], [1, 0.32, 0.83]],
  ["quarry-bluff", [0, 10, 0], [20, 10, 0]],
] as const)("fits %s even when turned, inverted and resized", (kind, hit, miss) => {
  const pose = { x: 10, y: 50, z: 15, angle: Math.PI, yaw: 0.7, resizeScale: 1.5 };
  const s = scenario(kind, pose);
  try {
    const inside = (xyz: readonly number[]) => {
      const point = new Vector3().fromArray(xyz).multiplyScalar(pose.resizeScale)
        .applyEuler(new Euler(pose.angle, pose.yaw, 0, "YXZ")).add(pose);
      return point.distanceTo(s.world.projectPoint(point, true)!.point) < 0.01;
    };
    expect(inside(hit)).toBe(true);
    expect(inside(miss)).toBe(false);
  } finally {
    s.dispose();
  }
});
it.each([{ enableHitbox: false }, { enableHitbox: false, angle: Math.PI, y: 5 }])(
  "leaves decorative ore passable with %o",
  (patch) => {
    const s = scenario("ore-cluster", { z: -24, ...patch });
    try {
      s.run(1.5, { throttle: 1 });
      expect(s.body.translation().z).toBeGreaterThan(-20);
      expect(s.integrity).toBe(1);
    } finally {
      s.dispose();
    }
  },
);
it.each([
  ["tnt-pile", 0.5, 2],
  ["nitro-barrel", 1, 0],
  ["mine-rubble", 0.05, 0],
  ["warning-sign", 0, 0],
  ["millipede-wall", 0.33, 2],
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
it("tears off two distinct random parts once per millipede strike", () => {
  const s = scenario("millipede-wall");
  const loose = [...s.parts.entries()].filter(([, p]) => p.body);
  expect(loose).toHaveLength(2);
  for (const [, part] of loose) {
    expect(part.health).toBe(0);
    expect(part.body!.linvel().y).toBeGreaterThan(2);
  }
  expect(s.integrity).toBeCloseTo(0.67, 4);
  s.run(0.25);
  const hits = s.damageEvents.filter((e) => e.source === "millipede-part");
  expect(hits.map((e) => e.part).sort()).toEqual(
    loose.map(([id]) => id).sort(),
  );
  s.dispose();
});
it("knocks the truck sideways and launches it about one vehicle height", () => {
  const s = scenario("millipede-wall");
  const start = s.body.translation().y;
  expect(Math.abs(s.body.linvel().x)).toBeCloseTo(14.4, 1);
  let peak = start;
  for (let i = 0; i < 180; i++) {
    s.step();
    peak = Math.max(peak, s.body.translation().y);
  }
  expect((peak - start) / 3.81).toBeCloseTo(1, 1);
  s.dispose();
});
it("respects separate hitbox and hurtbox switches on a millipede", () => {
  const ghost = scenario("millipede-wall", { enableHitbox: false });
  expect(ghost.integrity).toBeCloseTo(0.67, 4);
  expect(ghost.body.linvel().y).toBeLessThan(1);
  ghost.dispose();
  const shove = scenario("millipede-wall", { enableHurtbox: false });
  expect(shove.integrity).toBe(1);
  expect(shove.body.linvel().y).toBeGreaterThan(9);
  shove.dispose();
});
it("leaves the chassis alone if only one detachable part remains", () => {
  const s = scenario("millipede-wall", { x: 40 });
  for (const id of s.parts.keys())
    if (!id.startsWith("chassis") && id !== "hood") s.damage(id, 10000);
  s.applyHazardDamage("millipede", 0.33, { random: 2 });
  expect(s.parts.get("hood")!.body).toBeDefined();
  expect(s.status).toBe("driving");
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
it("launches the car one height and destroys one part on a mole hit", () => {
  const s = scenario("mole-hole");
  for (let i = 0; i < 30 && s.integrity === 1; i++) s.step();
  const start = s.body.translation().y;
  let peak = start;
  expect(Math.abs(s.body.linvel().x)).toBeCloseTo(6, 1);
  for (let i = 0; i < 180; i++) {
    s.step();
    peak = Math.max(peak, s.body.translation().y);
  }
  expect((peak - start) / 3.81).toBeCloseTo(1, 1);
  expect(s.integrity).toBeCloseTo(0.85, 4);
  const loose = [...s.parts.values()].filter((p) => p.body);
  expect(loose).toHaveLength(1);
  expect(loose[0].health).toBe(0);
  expect(
    s.damageEvents.filter((e) => e.source === "mole-hole-part"),
  ).toHaveLength(1);
  s.dispose();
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
