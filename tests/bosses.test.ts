import { it, expect, beforeAll, describe } from "vitest";
import { Vector3, Object3D } from "three";
import { stages } from "../src/journeys/expeditions";
import { Model } from "../src/journeys/bosses/model";
import { PursuerView } from "../src/journeys/pursuer-view";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);
for (const stage of stages)
  describe(stage.id, () => {
    const track = officialFileTracks.find(
      (t) =>
        t.custom?.backgroundTemplate === stage.id &&
        t.name.endsWith(" Nightmare"),
    )!;
    it("shows the live machinery in its final location before the chase ends", () => {
      registerCustomTrack(track);
      const s = new Simulation();
      const view = new PursuerView(stage);
      try {
        s.startTrack(track.id, "easy", 1);
        const h = s.journey.hornets!,
          car = new Vector3().copy(s.body.translation());
        view.update(h, car, undefined, s.time);
        const installation = view.children[1];
        expect(installation.visible).toBe(true);
        expect(installation.position.distanceTo(h.trap.origin)).toBeLessThan(
          0.001,
        );
        const mechanism = installation.children[0];
        h.feast = 1;
        view.update(h, car, undefined, s.time);
        expect(
          view.children[0].position.distanceTo(h.trap.origin),
        ).toBeLessThan(15);
        expect(installation.children[0]).toBe(mechanism);
        expect(installation.position.distanceTo(h.trap.origin)).toBeLessThan(
          0.001,
        );
      } finally {
        view.dispose();
        s.dispose();
      }
    });
    it.each([-11.6, -7.5, 0, 7.5, 11.6])(
      "resolves the deck against the car footprint at local x=%s",
      (x) => {
        registerCustomTrack(track);
        const s = new Simulation();
        try {
          s.startTrack(track.id, "easy", 1);
          const h = s.journey.hornets!;
          const pos = new Vector3(x, 1.9, -1)
            .applyQuaternion(h.trap.basis)
            .add(h.trap.origin);
          s.body.setTranslation(pos, true);
          s.body.setRotation(h.trap.basis, true);
          s.trackRun!.checkpoint = track.checkpoints.length - 1;
          h.reset(pos);
          h.before(s);
          if (Math.abs(x) > 10) expect(s.integrity).toBe(1);
          else expect(s.integrity).toBe(0);
          expect(h.feast).toBe(-1);
        } finally {
          s.dispose();
        }
      },
    );
  });

// Exercise several vehicle overhangs, including the side-on footprint.
function anchors(root: Object3D, name: string) {
  const positions: Vector3[] = [];
  root.traverse((o) => {
    if (o.name === name) positions.push(o.getWorldPosition(new Vector3()));
  });
  return positions;
}
it("porcelain-court plants four feet and scoops the truck with the horn tips alone", () => {
  const stage = stages.find((s) => s.id === "porcelain-court")!;
  const ox = new Model(),
    trap = new Model();
  const pose = stage.direct(ox, trap);
  function sample(stride: number, progress = 0, rear = 2.8) {
    pose({
      time: stride * 0.05,
      progress,
      attack: progress,
      finale: -1,
      stride,
      rear,
      lift: stage.lift!(progress),
    });
  }
  sample(0);
  const before = anchors(ox, "hoof");
  expect(before).toHaveLength(4);
  sample(5);
  anchors(ox, "hoof").forEach((p, i) =>
    expect(p.distanceTo(before[i])).toBeGreaterThan(0.25),
  );
  for (const rear of [2, 2.8, 3.6])
    for (const u of [0.43, 0.69, 0.98]) {
      sample(5, u, rear);
      const bumper = stage.range - rear;
      const tips = anchors(ox, "horn-tip");
      expect(tips).toHaveLength(2);
      for (const p of tips) {
        expect(p.z - bumper).toBeCloseTo(0.29);
        expect(p.y - stage.lift!(u)).toBeCloseTo(1.31);
      }
      expect(anchors(ox, "muzzle")[0].z).toBeLessThan(bumper - 0.5);
    }
});

it("aurora-relay moves all eight feet and reaches the vehicle with only its sting", () => {
  const stage = stages.find((s) => s.id === "aurora-relay")!;
  const scorpion = new Model();
  const pose = stage.direct(scorpion, new Model());
  function sample(stride: number, progress = 0, rear = 2.8) {
    pose({
      time: stride * 0.05,
      progress,
      attack: progress,
      finale: -1,
      stride,
      rear,
      lift: 0,
    });
  }
  sample(0);
  const before = anchors(scorpion, "talon");
  expect(before).toHaveLength(8);
  sample(2.4);
  anchors(scorpion, "talon").forEach((p, i) =>
    expect(p.distanceTo(before[i])).toBeGreaterThan(0.25),
  );
  for (const rear of [2, 2.8, 3.6]) {
    const bumper = stage.range - rear;
    for (let i = 0; i <= 20; i++) {
      sample(5, i / 20, rear);
      const tip = anchors(scorpion, "sting")[0];
      expect(tip.z - bumper).toBeLessThan(0.25);
      if (i === 14) {
        expect(tip.z - bumper).toBeGreaterThan(0.2);
        expect(tip.y).toBeCloseTo(2.145, 1);
      }
      for (const claw of anchors(scorpion, "pincer-tip"))
        expect(claw.z).toBeLessThan(bumper - 0.5);
    }
  }
});

it("pearlwater-reef bites the back of the vehicle without covering the cab", () => {
  const stage = stages.find((s) => s.id === "pearlwater-reef")!;
  const fish = new Model();
  const pose = stage.direct(fish, new Model());
  for (const rear of [2, 2.8, 3.6]) {
    const sample = (u: number) => {
      pose({
        time: u * 1.25,
        progress: u,
        attack: u,
        finale: -1,
        stride: 0,
        rear,
        lift: 0,
      });
      const top = anchors(fish, "upper-bite")[0],
        bottom = anchors(fish, "lower-bite")[0];
      expect(top.z).toBeLessThan(stage.range - 1.55);
      expect(bottom.z).toBeLessThan(stage.range - 1.55);
      return { gap: top.y - bottom.y, reach: top.z };
    };
    const opened = sample(0.55),
      closed = sample(0.96);
    expect(opened.gap - closed.gap).toBeGreaterThan(1);
    expect(closed.reach).toBeGreaterThan(stage.range - rear);
  }
});
