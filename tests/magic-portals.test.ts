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
  expect(s.body.translation().x).toBeGreaterThan(30);
  expect(s.body.linvel().x).toBeGreaterThan(17);
  expect(s.body.linvel().z).toBeCloseTo(0, 1);
  expect(s.trackRun?.checkpoint).toBe(1);
  expect(s.trackRun?.splits).toHaveLength(1);
  expect(s.trackRun?.stars.size).toBe(0);
  s.dispose();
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
    s.run(0.15);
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
  s.run(0.15);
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
