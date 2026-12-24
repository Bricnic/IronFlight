import { beforeAll, expect, it } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack, toTrack, blankLevel } from "../src/custom-level";
import { buildRigs } from "../src/journeys/rig";
beforeAll(initPhysics);
it("a braked car stays aboard the moving roof", () => {
  const level = blankLevel("Train physics");
  level.solids = [];
  level.spawn = { x: 0, y: 2.1, z: 10, yaw: 0 };
  level.prefabs = [
    { id: "rails", kind: "rail-path", x: 0, z: 0 },
    {
      id: "special",
      kind: "express-train",
      x: 0,
      z: 0,
      motion: { target: "rails" },
    },
  ];
  const track = toTrack(level);
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  for (let i = 0; i < 120; i++) sim.step({ brake: 1 });
  const coach = sim.journey.rigs.find(r=>r.p.id==="special")!.pieces[3].body!;
  const d = () => sim.body.translation().z - coach.translation().z;
  const start = d();
  for (let i = 0; i < 240; i++) sim.step({ brake: 1 });
  expect(sim.body.translation().y).toBeGreaterThan(1);
  expect(sim.body.translation().z).toBeGreaterThan(18);
  expect(Math.abs(d() - start)).toBeLessThan(1);
  sim.dispose();
});
it("articulates coaches on a curved line and keeps the lead car on the spline", () => {
  const rigs = buildRigs([
    {
      id: "rail",
      kind: "rail-path",
      x: 33,
      z: -40,
      motion: {
        points: [
          [0, 0, -180],
          [20, 0, 0],
          [0, 20, 180],
        ],
      },
    },
    {
      id: "train",
      kind: "express-train",
      x: 33,
      z: -40,
      motion: { target: "rail" },
    },
  ]);
  const train=rigs.find(r=>r.p.id==="train")!,path=rigs.find(r=>r.p.id==="rail")!;
  train.pose(1);
  expect(train.target).toBe(path);
  expect(
    train.pieces[0].rotation.angleTo(train.pieces[7].rotation),
  ).toBeGreaterThan(0.1);
  for (let i = 1; i < 8; i++)
    expect(
      train.pieces[i].world.distanceTo(train.pieces[i - 1].world),
    ).toBeCloseTo(28, 0);
});
