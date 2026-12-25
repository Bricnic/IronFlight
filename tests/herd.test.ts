import { expect, it } from "vitest";
import { buildRigs, Rig } from "../src/journeys/rig";
import { officialFileTracks } from "../src/official-levels";
import { slab } from "../src/road-surface";

it("puts a live stomp and a tipping column on the center line of every valley course", () => {
  for (const track of officialFileTracks) {
    const level = track.custom!;
    if (level.backgroundTemplate !== "thunderfoot-valley") continue;
    const roads = level.solids
      .filter((s) => s.id.startsWith("line-"))
      .map((s) => ({ s, top: slab(s) }));
    function centered(x: number, z: number, footHeight?: number) {
      return roads.some(({ s, top }) => {
        const yaw = s.yaw ?? 0;
        const side = (x - s.x) * Math.cos(yaw) - (z - s.z) * Math.sin(yaw);
        const height = top(x, z);
        return Math.abs(side) < 0.1 && Number.isFinite(height) &&
          (footHeight === undefined || Math.abs(height - footHeight) < 0.1);
      });
    }
    let stomp = false;
    let column = false;
    for (const p of level.prefabs) {
      if (p.kind === "falling-basalt" && centered(p.x, p.z))
        column = true;
      if (p.kind !== "herd-crossing") continue;
      const rig = new Rig(p);
      for (let t = 0; t < (p.motion?.duration ?? 12); t += 0.05) {
        rig.pose(t);
        for (const part of rig.pieces) {
          if (part.style !== "ankle" || !part.live) continue;
          const { x, y, z } = part.world;
          if (centered(x, z, y - part.h * rig.scale / 2)) stomp = true;
        }
      }
    }
    expect(stomp, track.name + " stomp").toBe(true);
    expect(column, track.name + " column").toBe(true);
  }
});

it("roots upright tree ferns and cycads on the actual surface, including slopes", () => {
  for (const track of officialFileTracks) {
    const level = track.custom!;
    if (level.backgroundTemplate !== "thunderfoot-valley") continue;
    const ground = level.solids.filter((s) => s.kind !== "trigger").map(slab);
    for (const p of level.prefabs) {
      if (p.kind !== "tree-fern" && p.kind !== "cycad") continue;
      const r = new Rig(p);
      r.pose(0);
      const trunk = r.pieces[0];
      const base = trunk.world.y - (trunk.h * r.scale) / 2;
      const floor = Math.max(
        ...ground.map((f) => f(trunk.world.x, trunk.world.z)),
      );
      const label = track.name + " / " + p.id;
      expect(base, label).toBeCloseTo(floor, 4);
      expect(trunk.rotation.x, label).toBeCloseTo(0);
      expect(trunk.rotation.z, label).toBeCloseTo(0);
    }
  }
});

it("the four planted feet stay put and only crush during the downstroke", () => {
  const r = new Rig({
    kind: "herd-crossing",
    id: "giant",
    x: 10,
    z: 0,
    yaw: 0.44,
  });
  r.pose(0.1);
  const planted = r.pieces[1].world.clone();
  r.pose(2.9);
  expect(planted.distanceTo(r.pieces[1].world)).toBeLessThan(0.001);
  expect(r.pieces[1].live).toBe(false);
  r.pose(11);
  expect(r.warning).toBeGreaterThan(0);
  expect(r.pieces[1].live).toBe(false);
  r.pose(11.8);
  expect(r.pieces[1].live).toBe(true);
  expect(r.pieces.filter((v) => v.live)).toHaveLength(1);
});
it("keeps both ends of a folding ramp clear of the road", () => {
  const bank = new Rig({ kind: "footprint-ramp", id: "bank", x: 0, z: 0 });
  for (let tick = 0; tick <= 240; tick++) {
    bank.pose(tick / 20);
    const deck = bank.pieces[0];
    const angle = 2 * Math.atan2(deck.rot.x, deck.rot.w);
    const low = deck.pos.y + deck.h / 2 * Math.cos(angle) - deck.d / 2 * Math.abs(Math.sin(angle));
    expect(low).toBeCloseTo(0.055, 5);
  }
});
it("leaves the clay bank under the car until the last wheel clears", () => {
  const [animal, bank] = buildRigs([
    { kind: "herd-crossing", id: "herd", name: "Herd", x: 0, z: 0 },
    {
      kind: "footprint-ramp",
      id: "bank",
      x: 0,
      z: 33,
      motion: { target: "Herd", index: 0 },
    },
  ]);
  expect(bank.target).toBe(animal);
  bank.pose(5);
  expect(bank.pieces[0].pos.y).toBeGreaterThan(1);
  bank.occupied = true;
  bank.pose(12);
  expect(bank.pieces[0].pos.y).toBeGreaterThan(1);
  bank.occupied = false;
  bank.pose(12);
  expect(bank.pieces[0].pos.y).toBeLessThan(0);
});
it("limits damage to the striking club and falling basalt", () => {
  const tail = new Rig({ kind: "club-tail", id: "club", x: 0, z: 0 });
  const column = new Rig({ kind: "falling-basalt", id: "pillar", x: 0, z: 0 });
  tail.pose(1.22);
  expect(tail.pieces.map((v) => v.live)).toEqual([false, true, true]);
  column.pose(1.9);
  expect(column.pieces[0].live).toBe(true);
  for (const r of [tail, column]) {
    r.pose(3.4);
    expect(r.pieces.every((v) => v.solid && !v.live)).toBe(true);
  }
});
