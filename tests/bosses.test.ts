import { it, expect, beforeAll, describe } from "vitest";
import { Vector3 } from "three";
import { stages } from "../src/journeys/expeditions";
import { PursuerView } from "../src/journeys/pursuer-view";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);
for (const stage of stages.filter((s) => s.direct))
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
