import { it, beforeAll, expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack, validateCustomLevel } from "../src/custom-level";
import { vehicleLength } from "../src/damage";
import { EditorStore } from "../src/editor-state";
import { Drawing, Ink, type Painting } from "../src/journeys/ink";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { Vector3 } from "three";
const courses = officialFileTracks.filter(
  (t) => t.custom!.backgroundTemplate === "paperbound-seas",
);
beforeAll(initPhysics);

it("links both ends by name, including rename, duplicate, relink and delete", () => {
  const store = new EditorStore("Brush editor");
  const start = store.addPrefab("paintbrush-start", 0, 3);
  store.renameSelected("Dawn");
  const end = store.addPrefab("paintbrush-end", 0, 90);
  store.renameSelected("Dusk");
  store.updateSelected({ motion: { target: "Dawn" } });
  expect(start.motion?.target).toBe("Dusk");
  store.renameSelected("Night");
  expect(start.motion?.target).toBe("Night");
  store.select({ kind: "prefab", id: start.id }, true);
  store.copySelected();
  store.paste();
  const both = store.level.prefabs.slice(-2);
  for (const p of both)
    expect(p.motion?.target).toBe(both.find((q) => q !== p)!.name);
  const copy = both.find((p) => p.kind === "paintbrush-end")!;
  store.select({ kind: "prefab", id: start.id });
  store.updateSelected({ motion: { target: copy.name } });
  expect(copy.motion?.target).toBe("Dawn");
  expect(end.motion?.target).toBeUndefined();
  expect(() => validateCustomLevel(store.level)).not.toThrow();
  store.deleteSelected();
  expect(copy.motion?.target).toBeUndefined();
  copy.motion = { target: "missing" };
  expect(() => validateCustomLevel(store.level)).toThrow(/paintbrush pair/);
});
it("covers two thirds of each race with breaks, and doubles only the inner 80% of Dream", () => {
  expect(courses).toHaveLength(8);
  for (const t of courses) {
    const ink = Ink.from(t.custom)!;
    const from = ink.route.project(t.spawn),
      to = ink.route.project(t.checkpoints.at(-1)!);
    let active = 0;
    expect(ink.zones.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 1000; i++) {
      const distance = from + ((i + 0.5) / 1000) * (to - from);
      const count = ink.zones.filter(
        (z) => distance >= z.start && distance < z.end,
      ).length;
      if (t.name.endsWith("Dream"))
        expect(count).toBe(i >= 100 && i < 900 ? 2 : 0);
      else expect(count).toBeLessThanOrEqual(1);
      if (count) active++;
    }
    expect(active / 1000).toBeCloseTo(
      t.name.endsWith("Dream") ? 0.8 : 2 / 3,
      2,
    );
  }
});

function play(
  test: (
    s: Simulation,
    ink: Ink,
    advance: (seconds: number) => void,
    spawn: (kind: Painting, ahead?: number, side?: number) => Drawing,
  ) => void,
) {
  const track = courses.find((t) => t.name === "First Edition")!;
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 2);
    const ink = s.journey.ink!;
    ink.random = () => 0.5;
    const zone = ink.zones[0];
    const at = zone.start + 45;
    const car = ink.route.frame(at).point;
    car.y += 1.9;
    s.body.setTranslation(car, true);
    s.previousPosition.copy(car);
    const advance = (seconds: number) => {
      for (let n = 0; n < Math.round(seconds / DT); n++) ink.step(s);
    };
    advance(DT);
    ink.brushes[0].next = Infinity;
    const spawn = (kind: Painting, ahead = 0, lane = 0) => {
      const obj = new Drawing(
        kind,
        at + ahead,
        lane,
        ink.route.frame(at + ahead, lane),
        zone,
      );
      obj.age = 0;
      ink.drawings.push(obj);
      return obj;
    };
    test(s, ink, advance, spawn);
  } finally {
    s.dispose();
  }
}
it("swoops from behind to twenty vehicle lengths, paints every 3–5 seconds and leaves", () =>
  play((s, ink, advance) => {
    const b = ink.brushes[0];
    expect(ink.route.project(b.from)).toBeLessThan(ink.progress);
    b.next = 4;
    advance(2);
    expect(ink.route.project(b.tip) - ink.progress).toBeCloseTo(
      20 * vehicleLength(s.partDefs),
      1,
    );
    advance(2);
    expect(b.drawing!.age).toBeLessThan(-1);
    expect(b.next).toBeGreaterThanOrEqual(7);
    expect(b.next).toBeLessThanOrEqual(9);
    advance(1.1);
    expect(b.drawing!.age).toBeLessThan(0);
    advance(0.4);
    expect(ink.splashes.length).toBe(1);
    const exit = ink.route.frame(b.zone.end + 2).point;
    s.body.setTranslation(exit, true);
    // A teleport across the boundary must also clear the old ink brush.
    advance(0.1);
    expect(ink.brushes).toHaveLength(0);
    s.body.setTranslation(ink.route.frame(b.zone.end - 3).point, true);
    advance(0.2);
    s.body.setTranslation(exit, true);
    advance(0.1);
    expect(ink.brushes[0].departing).toBeGreaterThan(0);
    advance(1.8);
    expect(ink.brushes).toHaveLength(0);
  }));
it("locks a plane onto projected travel after half a second, then dives and bursts", () =>
  play((s, ink, advance, spawn) => {
    const a = spawn("plane", 45, 6);
    const v = new Vector3(2, 0, 24);
    s.body.setLinvel(v, true);
    advance(0.49);
    expect(a.velocity.length()).toBe(0);
    advance(0.02);
    const aim = a.origin.clone().addScaledVector(a.velocity, 3);
    expect(aim.x).toBeCloseTo(s.body.translation().x + 6);
    expect(aim.z).toBeCloseTo(s.body.translation().z + 72);
    advance(6.3);
    expect(a.pitch).toBeGreaterThan(0);
    advance(0.55);
    expect(ink.drawings).toHaveLength(0);
    expect(ink.splashes.length).toBe(1);
  }));
it("walks the tortoise across the road and dissolves after six seconds", () =>
  play((_s, ink, advance, spawn) => {
    const a = spawn("tortoise", 30, 11);
    advance(5.9);
    expect(a.point.distanceTo(a.origin)).toBeGreaterThan(21);
    advance(0.2);
    expect(ink.drawings).toHaveLength(0);
    expect(ink.splashes).toHaveLength(1);
  }));
it("hops for five seconds and leaves a slick that wears off two seconds after contact", () =>
  play((s, ink, advance, spawn) => {
    const a = spawn("hare", 20, 8);
    advance(4.8);
    expect(a.point.y).toBeGreaterThan(a.origin.y + 1);
    advance(0.25);
    expect(ink.drawings).toHaveLength(0);
    const spot = ink.slicks[0];
    expect(spot.at - ink.progress).toBeGreaterThan(0);
    const start = s.body.translation();
    s.body.setTranslation(spot.point.clone().add(new Vector3(0, 1.9, 0)), true);
    advance(0.1);
    expect(ink.stained).toBe(2);
    s.step();
    expect(s.vehicle.wheelFrictionSlip(0)).toBeLessThan(1);
    expect(s.vehicle.wheelSideFrictionStiffness(0)).toBeLessThan(0.5);
    s.body.setTranslation(start, true);
    advance(1.9);
    expect(ink.stained).toBeGreaterThan(0);
    advance(0.11);
    expect(ink.stained).toBe(0);
    s.step();
    expect(s.vehicle.wheelFrictionSlip(0)).toBeGreaterThan(1);
    expect(s.vehicle.wheelSideFrictionStiffness(0)).toBeGreaterThan(1);
  }));
it("drains at normal ghost strength with double pursuit speed and fades at 20% or eight seconds", () =>
  play((s, ink, advance, spawn) => {
    const ghost = spawn("ghost", 20);
    advance(0.25);
    expect(ghost.point.distanceTo(ghost.origin)).toBeCloseTo(
      s.ghosts.speed * 0.5,
    );
    ghost.point.copy(s.body.translation());
    advance(7.2);
    expect(s.integrity).toBeCloseTo(0.8, 4);
    expect(ink.drawings.length).toBe(0);
    spawn("ghost", 170);
    advance(8.5);
    expect(ink.drawings.length).toBe(0);
    expect(s.integrity).toBeCloseTo(0.8, 4);
  }));
it("keeps painted bombs until impact, then applies the TNT launch, part loss and damage once", () =>
  play((s, ink, advance, spawn) => {
    const a = spawn("bomb", 35);
    advance(18);
    expect(ink.drawings).toContain(a);
    s.body.setTranslation(a.point.clone().add(new Vector3(0, 1.9, 0)), true);
    advance(0.05);
    expect(ink.drawings.length).toBe(0);
    expect(s.body.linvel().y).toBeGreaterThan(10);
    expect(s.integrity).toBeCloseTo(0.5);
    expect(
      s.damageEvents.filter((e) => e.source === "ink-bomb-part"),
    ).toHaveLength(2);
  }));
it("the decoy steals one part and flees, and gives up after a six-second miss", () =>
  play((s, ink, advance, spawn) => {
    const a = spawn("gift", 14);
    advance(1.3);
    expect(a.hit).toBe(true);
    const stolen = [...s.parts.values()].find(
      (p) => p.body && ink.stolen.has(p.body),
    );
    expect(stolen?.body?.isEnabled()).toBe(false);
    advance(1.2);
    expect(ink.drawings).toHaveLength(0);
    const b = spawn("gift", -14);
    const start = ink.progress;
    for (let i = 0; i <= 6.1 / DT; i++) {
      const pos = ink.route.frame(start + i * DT * 31).point;
      pos.y += 1.9;
      s.body.setTranslation(pos, true);
      advance(DT);
    }
    expect(b.hit).toBe(false);
    expect(b.action).toBeGreaterThan(6);
    advance(1);
    expect(ink.drawings).toHaveLength(0);
    expect(s.damageEvents.filter((e) => e.source === "ink-decoy")).toHaveLength(
      1,
    );
  }));
