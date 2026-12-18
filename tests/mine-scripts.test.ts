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
it("survives below the legacy fall plane until bottom impact", () => {
  const l = setup("shaft.ts");
  l.solids[0].y = -81;
  l.solids[1].h = 86;
  l.solids[1].y = -37;
  const s = start(l);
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

it("keeps the pursuer lethal if the star is missed", () => {
  const l = setup("nightmare.ts");
  l.prefabs = [
    { id: "star", name: "Sunstone", kind: "gold-star", x: 10, y: 2, z: -12 },
  ];
  const s = start(l);
  s.run(1);
  expect(s.body.linvel().z * 3.6).toBeGreaterThan(29);
  s.run(5);
  expect(s.status).toBe("wrecked");
  expect(s.damageEvents.some((e) => e.source === "nightmare-centipede")).toBe(
    true,
  );
});
it("rearms the same shaft on a new life", () => {
  const l = setup("shaft.ts");
  l.solids[0].y = -81;
  l.solids[1].h = 86;
  l.solids[1].y = -37;
  const s = start(l);
  s.trackRun!.lives = 2;
  s.run(15);
  expect(s.trackRun!.respawns).toBe(1);
  expect(s.trackRun!.status).toBe("failed");
  expect(s.damageEvents.filter((e) => e.source === "shaft")).toHaveLength(2);
});
