import { it, beforeAll, expect } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { blankLevel, toTrack, validateCustomLevel } from "../src/custom-level";
import { EditorStore } from "../src/editor-state";
import { courseProps } from "../src/course";
import { Destructibles } from "../src/destructibles";

beforeAll(async () => {
  await R.init();
});

it("makes signs solid without a breakaway base, and keeps intangibles stationary", () => {
  const level = blankLevel("Prop test");
  level.prefabs = [
    { id: "a", kind: "sign", x: 1, z: 0, collisionMode: "solid" },
    {
      id: "b",
      kind: "lollipop-stand",
      x: 5,
      z: 0,
      collisionMode: "intangible",
    },
    { id: "c", kind: "snowman", x: 8, z: 0, collisionMode: "solid" },
    { id: "d", kind: "barrel", x: 11, z: 0, collisionMode: "destructible" },
    { id: "e", kind: "sign", x: 13, z: 0, enableHitbox: false },
  ];
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  try {
    const props = new Destructibles(
      world,
      false,
      courseProps(toTrack(validateCustomLevel(level))),
    );
    const [sign, lollipop, snowman, barrel, legacy] = props.props;
    expect(world.bodies.len()).toBe(5);
    expect(sign.body.isFixed()).toBe(true);
    expect(sign.colliders.every((c) => c.isEnabled() && !c.isSensor())).toBe(
      true,
    );
    expect(sign.joint).toBeUndefined();
    for (const p of [lollipop, legacy]) {
      expect(p.body.isFixed()).toBe(true);
      expect(p.colliders.every((c) => !c.isEnabled())).toBe(true);
    }
    expect(snowman.colliders[0].isSensor()).toBe(false);
    expect(barrel.body.isDynamic()).toBe(true);
  } finally {
    world.free();
  }
});

it("supports multi-edit and rejects collision modes on unrelated gameplay controls", () => {
  const store = new EditorStore("Selections");
  store.level.prefabs = [
    { id: "a", kind: "barrel", x: 0, z: 0 },
    { id: "b", kind: "sign", x: 2, z: 3 },
  ];
  store.select({ kind: "prefab", id: "a" });
  store.select({ kind: "prefab", id: "b" }, true);
  store.updateSelectionProperties({ collisionMode: "solid" });
  expect(store.level.prefabs.map((p) => p.collisionMode)).toEqual([
    "solid",
    "solid",
  ]);
  store.undo();
  expect(store.level.prefabs.every((p) => !p.collisionMode)).toBe(true);
  expect(() =>
    validateCustomLevel({
      ...store.level,
      prefabs: [{ kind: "wings", id: "c", x: 0, z: 0, collisionMode: "solid" }],
    }),
  ).toThrow(/collision mode/);
});
