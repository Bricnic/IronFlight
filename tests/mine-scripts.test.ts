import { Quaternion, Vector3 } from "three";
import { beforeAll, expect, it } from "vitest";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
} from "../src/custom-level";
import { Simulation, initPhysics } from "../src/simulation";
beforeAll(initPhysics);
function setup(script: string) {
  const level = blankLevel("Script test");
  level.solids = [
    {
      id: "path",
      kind: "road",
      x: 0,
      y: -1,
      z: 500,
      w: 30,
      d: 1200,
      h: 2,
      color: 1,
    },
    {
      id: "test",
      kind: "trigger",
      x: 0,
      z: -40,
      y: 1,
      w: 10,
      d: 4,
      h: 8,
      script,
      color: 0,
    },
  ];
  level.fallY = -120;
  level.checkpoints = [{ x: 0, z: 1500 }];
  return level;
}
function start(level: ReturnType<typeof setup>) {
  const t = toTrack(validateCustomLevel(level));
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  return s;
}
it("finishes only after the train fades", () => {
  const l = setup("mine-train.ts");
  l.prefabs = [
    { id: "cart", name: "Lift", kind: "mine-train", x: 0, y: 0, z: -40 },
  ];
  l.checkpoints = [{ x: 0, y: -100, z: 50 }];
  const s = start(l);
  s.run(5.7);
  expect(s.scripts.train?.fade).toBe(1);
  expect(s.trackRun?.status).toBe("running");
  s.run(0.5);
  expect(s.trackRun?.status).toBe("completed");
});
function shaftLevel() {
  const l = setup("shaft.ts");
  l.solids[0].y = -81;
  l.solids[1].h = 86;
  l.solids[1].y = -37;
  l.solids[1].d = 16;
  return l;
}

it.each([
  ["roof", Math.PI, 0],
  ["nose", Math.PI / 2, 0],
  ["tail", -Math.PI / 2, 0],
  ["side", 0, Math.PI / 2],
  ["wheels", 0, 0],
] as const)(
  "wrecks exactly once on a %s-first shaft landing",
  (_, pitch, roll) => {
    const s = start(shaftLevel());
    try {
      s.body.setTranslation({ x: 0, y: -76, z: -40 }, true);
      s.previousPosition.copy(s.body.translation());
      s.body.setRotation(
        new Quaternion()
          .setFromAxisAngle(new Vector3(1, 0, 0), pitch)
          .multiply(
            new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll),
          ),
        true,
      );
      s.step();
      expect(s.status).toBe("driving");
      s.run(1);
      expect(s.status).toBe("wrecked");
      expect(s.damageEvents.filter((e) => e.source === "shaft")).toHaveLength(
        1,
      );
      expect([...s.parts.values()].every((part) => part.body)).toBe(true);
    } finally {
      s.dispose();
    }
  },
);

it.each([
  ["wheels", 3.05, Math.PI / 2],
  ["roof", 3.1, -Math.PI / 2],
] as const)("tumbles away from a shaft wall on %s contact", (_, x, roll) => {
  const l = shaftLevel();
  l.solids.push({
    id: "wall",
    kind: "barrier",
    x: 5.5,
    y: -40,
    z: -40,
    w: 1,
    h: 80,
    d: 16,
    color: 0,
  });
  const s = start(l);
  try {
    s.body.setTranslation({ x, y: -10, z: -40 }, true);
    s.previousPosition.copy(s.body.translation());
    s.body.setRotation(
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), roll),
      true,
    );
    s.body.setLinvel({ x: 0, y: -5, z: 0 }, true);
    s.run(0.4);
    expect(s.body.translation().x).toBeLessThan(2);
    expect(new Vector3().copy(s.body.angvel()).length()).toBeGreaterThan(1);
    expect(s.body.translation().y).toBeLessThan(-11);
    expect(s.status).toBe("driving");
    s.run(3);
    expect(s.damageEvents.filter((e) => e.source === "shaft")).toHaveLength(1);
  } finally {
    s.dispose();
  }
});

it("survives below the legacy fall plane until bottom impact", () => {
  const s = start(shaftLevel());
  s.run(2);
  expect(s.body.translation().y).toBeLessThan(-15);
  expect(s.status).toBe("driving");
  s.run(2);
  expect(s.status).toBe("wrecked");
  expect(s.body.translation().y).toBeLessThan(-75);
});
it("locks yaw, freezes during the beam, then releases steering", () => {
  const l = setup("nightmare.ts");
  l.prefabs = [
    { id: "star", name: "Sunstone", kind: "gold-star", x: 0, y: 2, z: -12 },
  ];
  const s = start(l);
  s.run(4);
  const t = s.time;
  expect(s.scripts.nightmare?.frozen).toBe(true);
  s.run(3, { steer: 1 });
  expect(s.time).toBe(t);
  s.run(3, { steer: 1, throttle: 1 });
  expect(s.scripts.nightmare?.done).toBe(true);
  expect(Math.abs(s.body.rotation().y)).toBeGreaterThan(0.02);
});

it("forces the Sunstone pickup even when steering away at speed", () => {
  const l = setup("nightmare.ts");
  l.prefabs = [
    { id: "star", name: "Sunstone", kind: "gold-star", x: 10, y: 2, z: 18 },
  ];
  const s = start(l);
  s.run(5, { throttle: 1, steer: -1 });
  expect(s.trackRun?.stars.has("star")).toBe(true);
  expect(s.body.translation().x).toBeGreaterThan(7);
  expect(s.scripts.nightmare?.frozen).toBe(true);
  expect(s.status).toBe("driving");
  s.dispose();
});
it("closes at ten mph under forty and eventually catches a coasting car", () => {
  const s = start(setup("nightmare.ts"));
  const gap = () => s.body.translation().z - s.scripts.nightmare!.head.z;
  s.run(1);
  expect(s.body.linvel().z * 3.6).toBeGreaterThan(29);
  const startGap = gap();
  s.run(2);
  expect(((startGap - gap()) * 3.6) / 2).toBeCloseTo(10, 1);
  s.run(3);
  expect(s.status).toBe("driving");
  s.run(0.5);
  expect(s.status).toBe("wrecked");
  expect(s.damageEvents.some((e) => e.source === "nightmare-centipede")).toBe(
    true,
  );
  s.dispose();
});
it("recovers but caps the gap when the driver accelerates", () => {
  const s = start(setup("nightmare.ts"));
  s.run(2);
  s.run(8, { throttle: 1 });
  const gap = s.body.translation().z - s.scripts.nightmare!.head.z;
  expect(gap).toBeGreaterThan(25.9);
  expect(gap).toBeLessThan(26.4);
  s.dispose();
});
it("rearms the same shaft on a new life", () => {
  const s = start(shaftLevel());
  s.trackRun!.lives = 2;
  s.run(15);
  expect(s.trackRun!.respawns).toBe(1);
  expect(s.trackRun!.status).toBe("failed");
  expect(s.damageEvents.filter((e) => e.source === "shaft")).toHaveLength(2);
});
