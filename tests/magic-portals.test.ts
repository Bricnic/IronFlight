import { beforeAll, expect, it, vi } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
} from "../src/custom-level";
import { EditorStore } from "../src/editor-state";
beforeAll(initPhysics);
function level() {
  const l = blankLevel("Shortcut");
  l.prefabs = [
    {
      id: "entry",
      kind: "magic-portal",
      x: 0,
      z: -39,
      y: 0,
      destination: "East",
    },
    {
      id: "one",
      name: "West",
      kind: "magic-portal-exit",
      x: -30,
      z: 10,
      y: 0,
      yaw: -Math.PI / 2,
    },
    {
      id: "two",
      name: "East",
      kind: "magic-portal-exit",
      x: 30,
      z: 10,
      y: 0,
      yaw: Math.PI / 2,
    },
    { id: "hidden", kind: "gold-star", x: 15, z: -15, y: 2 },
  ];
  l.checkpoints = [
    { x: 30, z: 10, yaw: Math.PI / 2 },
    { x: 80, z: 10, yaw: Math.PI / 2 },
  ];
  return l;
}
function start(l = level()) {
  const track = toTrack(validateCustomLevel(l));
  registerCustomTrack(track);
  const s = new Simulation();
  s.startTrack(track.id);
  s.body.setLinvel({ x: 0, y: 0, z: 20 }, true);
  return s;
}
it("starts disabled, leaving normal driving and progress intact", () => {
  const s = start();
  s.run(0.15);
  expect(s.magicPortals).toBe(false);
  expect(s.trackRun?.checkpoint).toBe(0);
  expect(s.body.translation().x).toBeCloseTo(0);
  s.dispose();
});
it("uses a named exit and crosses just its gate with the correct momentum", () => {
  const s = start();
  s.magicPortals = true;
  s.run(0.15);
  expect(s.portals.trip?.arrived).toBe(false);
  expect(s.trackRun?.checkpoint).toBe(0);
  const clock = s.time;
  s.run(0.6);
  expect(s.portals.trip?.carScale).toBe(0);
  expect(s.time).toBe(clock);
  s.run(0.3);
  expect(s.portals.trip?.arrived).toBe(true);
  expect(s.portals.trip?.carScale).toBeLessThan(1);
  s.run(1);
  expect(s.portals.trip).toBeUndefined();
  expect(s.body.translation().x).toBeGreaterThan(30);
  expect(s.body.linvel().x).toBeGreaterThan(17);
  expect(s.body.linvel().z).toBeCloseTo(0, 1);
  expect(s.trackRun?.checkpoint).toBe(1);
  expect(s.trackRun?.splits).toHaveLength(1);
  expect(s.trackRun?.stars.size).toBe(0);
  s.dispose();
});
it("shows the Nightmare car alone at the exit before the pursuing centipede materializes", () => {
  const l = level();
  l.solids.push({
    ...l.solids[0],
    id: "chase",
    kind: "trigger",
    script: "nightmare.ts",
    y: 2,
    h: 5,
    enableHitbox: false,
  });
  l.prefabs.push({
    id: "chaser",
    name: "Pursuer",
    kind: "nightmare-centipede",
    x: 0,
    z: -66,
  });
  const s = start(l);
  try {
    s.magicPortals = true;
    s.run(0.8);
    const trip = s.portals.trip!;
    expect(trip.carScale).toBe(0);
    expect(trip.creatureScale).toBe(1);
    const before = s.time;
    s.run(0.6);
    expect(trip.creatureScale).toBeGreaterThan(0);
    expect(trip.creatureScale).toBeLessThan(1);
    const head = s.scripts.nightmare!.head;
    expect(trip.creaturePosition(head).distanceTo(trip.center)).toBeLessThan(
      head.distanceTo(trip.center),
    );
    s.run(0.4);
    expect(trip.creatureScale).toBe(0);
    expect(trip.arrived).toBe(false);
    s.run(0.75);
    expect(trip.arrived).toBe(true);
    expect(trip.carScale).toBe(1);
    expect(trip.creatureScale).toBe(0);
    expect(head.x).toBeLessThan(s.body.translation().x);
    s.run(0.65);
    expect(trip.creatureScale).toBe(1);
    expect(s.time).toBe(before);
    expect(s.trackRun?.checkpoint).toBe(1);
    s.run(0.8);
    expect(s.portals.trip).toBeUndefined();
    expect(s.time).toBeGreaterThan(before);
  } finally {
    s.dispose();
  }
});

it.each([
  [0.01, -1],
  [0.99, 1],
])("routes a random draw of %f to the matching exit", (draw, sign) => {
  const l = level();
  l.prefabs[0].destination = "random";
  const s = start(l);
  s.magicPortals = true;
  const rng = vi.spyOn(Math, "random").mockReturnValue(draw);
  try {
    s.run(2.1);
    expect(Math.sign(s.body.translation().x)).toBe(sign);
  } finally {
    rng.mockRestore();
    s.dispose();
  }
});
it("sweeps a rotated opening and allows driving around it", () => {
  const l = level();
  Object.assign(l.prefabs[0], { x: 1, z: -40, yaw: Math.PI / 2 });
  const s = start(l);
  s.magicPortals = true;
  s.body.setLinvel({ x: 20, y: 0, z: 0 }, true);
  s.run(2.1);
  expect(s.trackRun?.checkpoint).toBe(1);
  s.dispose();
  const far = level();
  far.prefabs[0].x = 9;
  const t = start(far);
  t.magicPortals = true;
  t.run(0.15);
  expect(t.trackRun?.checkpoint).toBe(0);
  t.dispose();
});
it("maintains links when renaming an exit and undoes both changes together", () => {
  const ed = new EditorStore("Links");
  ed.addPrefab("magic-portal-exit");
  ed.renameSelected("Gate A");
  const exit = ed.level.prefabs[0];
  ed.addPrefab("magic-portal");
  ed.updateSelected({ destination: "Gate A" });
  ed.select({ kind: "prefab", id: exit.id });
  ed.renameSelected("Gate B");
  expect(ed.level.prefabs[1].destination).toBe("Gate B");
  ed.undo();
  expect(ed.level.prefabs[1].destination).toBe("Gate A");
});
it("rejects ambiguous and dangling named exits", () => {
  const l = level();
  l.prefabs[1].name = "East";
  expect(() => validateCustomLevel(l)).toThrow();
  l.prefabs[1].name = "West";
  l.prefabs[0].destination = "Deleted";
  expect(() => validateCustomLevel(l)).toThrow();
});
