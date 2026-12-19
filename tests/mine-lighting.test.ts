import * as T from "three";
import { expect, it } from "vitest";
import { blankLevel } from "../src/custom-level";
import { MineLighting, PrefabLights } from "../src/prefab-lights";

function gallery() {
  const level = blankLevel("Long gallery");
  for (let i = 0; i < 30; i++)
    for (const side of [-1, 1]) {
      level.prefabs.push({
        id: i + "/" + side,
        kind: "mine-torch",
        x: 14.5 * side,
        y: 4,
        z: i * 20,
        yaw: (-side * Math.PI) / 2,
      });
    }
  return level;
}

it.each([6, 8, 12])(
  "keeps %i shader slots through darkness, bends, a pickup, flashes and teleports",
  (budget) => {
    const level = gallery();
    level.prefabs.push({ kind: "gold-star", id: "star", x: 0, y: 2, z: 90 });
    const mine = new MineLighting(level),
      pool = new PrefabLights();
    const visible = () =>
      pool.children.filter((o) => o.visible) as T.PointLight[];
    const focus = new T.Vector3();
    const stars = new Set<string>();
    const render = (z: number) =>
      pool.update(
        level.prefabs,
        focus.set(0, 2, z),
        undefined,
        level.solids,
        mine,
        budget,
        stars,
      );
    render(-500);
    expect(pool.inspect()).toEqual([]);
    const slots = visible();
    expect(slots).toHaveLength(budget);
    expect(slots.every((l) => !l.castShadow && l.intensity === 0)).toBe(true);
    mine.aim.z = 1;
    for (let z = -100; z < 230; z += 5) {
      render(z);
      expect(visible()).toHaveLength(budget);
      expect(visible().every((l, i) => l === slots[i])).toBe(true);
      if (z === 80) {
        expect(pool.inspect().some((s) => s.id === "star")).toBe(true);
        stars.add("star");
        mine.flashes.push(new T.PointLight(0x66ff33, 1000, 28));
      }
      if (z === 85) {
        expect(pool.inspect().some((s) => s.id === "star")).toBe(false);
        expect(slots.at(-1)?.intensity).toBe(1000);
        mine.flashes.length = 0;
      }
    }
    render(500);
    expect(pool.inspect().every((p) => p.position[2] > 360)).toBe(true);
    render(1000);
    expect(visible()).toHaveLength(budget);
    expect(slots.every((l) => l.intensity === 0)).toBe(true);
    expect(pool.inspect()).toEqual([]);
    pool.update([], focus);
    expect(visible()).toHaveLength(0);
  },
);
it("fades the outer pair and preserves the nearest flame transform, tint and lux", () => {
  const level = gallery();
  const mine = new MineLighting(level);
  const pool = new PrefabLights();
  const sample = (z: number) => {
    pool.update(level.prefabs, new T.Vector3(0, 4, z), undefined, [], mine, 6);
    return pool.inspect();
  };
  const torch = sample(100).find((p) => p.id === "5/1")!;
  expect(torch.position[0]).toBeCloseTo(13.67);
  expect(torch.position[1]).toBeCloseTo(5.37);
  expect(torch.color).toBe(0xff973e);
  expect(torch.lumens / (4 * Math.PI)).toBeCloseTo(15000);
  expect(sample(109).find((p) => p.id === "4/1")!.lumens).toBeLessThan(
    torch.lumens * 0.25,
  );
  expect(sample(112).some((p) => p.id === "4/1")).toBe(false);
});
it("resizes on a quality switch and ignores invisible and disconnected sconces", () => {
  const level = gallery();
  level.prefabs[0].invisible = true;
  level.prefabs[1].lightLumens = 0;
  const pool = new PrefabLights(),
    mine = new MineLighting(level);
  for (const budget of [12, 6, 8, 12]) {
    pool.update(level.prefabs, new T.Vector3(), undefined, [], mine, budget);
    expect(pool.children.filter((o) => o.visible)).toHaveLength(budget);
    expect(pool.inspect().some((p) => p.id.startsWith("0/"))).toBe(false);
  }
});
