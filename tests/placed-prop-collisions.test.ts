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

it("matches scaled and tilted local colliders to the prop model", () => {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  try {
    const props = new Destructibles(world, false, [
      {
        id: "wall",
        kind: "wall-piece",
        x: 0,
        z: 0,
        ground: 0,
        scale: 1.25,
        angle: 0.5,
      },
      { id: "bale", kind: "hay-bale", x: 5, z: 0, ground: 0, scale: 1.5 },
      { id: "snow", kind: "snowman", x: 10, z: 0, ground: 0, scale: 2 },
    ]);
    const [wall, bale, snow] = props.props;
    expect(wall.colliders[0].halfExtents().x).toBeCloseTo(1.875);
    expect(wall.colliders[0].rotationWrtParent()?.x).toBeCloseTo(
      Math.sin(0.25),
    );
    expect(wall.body.translation().y).toBeCloseTo(1.875);
    expect(bale.colliders[0].radius()).toBeCloseTo(0.65 * 1.5);
    expect(bale.colliders[0].halfHeight()).toBeCloseTo(0.7 * 1.5);
    expect(snow.colliders[0].radius()).toBeCloseTo(2.6);
  } finally {
    world.free();
  }
});
