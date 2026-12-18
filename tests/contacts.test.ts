import { expect, it } from "vitest";
import { Triggers, touches } from "../src/contacts";
import { blankLevel, validateCustomLevel } from "../src/custom-level";

it("sweeps a thin rotated invisible trigger just once, even in reverse", () => {
  const level = blankLevel("Contact test");
  level.solids.push({
    kind: "trigger",
    id: "door",
    script: "shaft.ts",
    invisible: true,
    enableHitbox: false,
    x: 1,
    y: -3,
    z: 4,
    w: 20,
    h: 4,
    d: 0.01,
    yaw: Math.PI / 2,
    color: 0,
  });
  const scripts = new Triggers(validateCustomLevel(level));
  const a = { x: -7, y: -3, z: 10 },
    b = { ...a, x: 8 },
    fired: string[] = [];
  scripts.step(a, b, (s) => fired.push(s.id));
  scripts.step(b, a, (s) => fired.push(s.id));
  expect(fired).toEqual(["door"]);
  expect(scripts.solid("door")?.invisible).toBe(true);
  level.solids.at(-1)!.script = "../bad.ts";
  expect(() => validateCustomLevel(level)).toThrow(/script/);
});
it("resizes contact volumes in the prefab frame", () => {
  const p = {
    id: "crate",
    kind: "crate",
    x: 0,
    z: 0,
    yaw: Math.PI / 2,
    hurtW: 12,
    hurtD: 1,
  };
  expect(touches(p, { x: 0, y: 1, z: 5 })).toBe(true);
  expect(touches(p, { x: 5, y: 1, z: 0 })).toBe(false);
});
