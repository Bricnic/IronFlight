import { beforeAll, describe, it, expect } from "vitest";
import { stages, exhibit } from "../src/journeys/expeditions";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { initPhysics, Simulation } from "../src/simulation";
import { FRAGILE_ICE_SIZE } from "../src/fragile-ice";
import { PursuerView } from "../src/journeys/pursuer-view";
import { Vector3 } from "three";

beforeAll(initPhysics);
const courses = (slug: string) =>
  officialFileTracks.filter((t) => t.sourceFile.includes("/" + slug + "/"));
const reference = courses("thunderfoot-valley");
for (const stage of stages)
  describe(stage.id, () => {
    const tracks = courses(stage.id);
    it("meets the dinosaur benchmarks and blocks the middle with both machines and breakables", () => {
      expect(tracks).toHaveLength(8);
      for (const [n, t] of tracks.entries()) {
        const l = t.custom!,
          ref = reference[n].custom!.prefabs;
        const props = l.prefabs.filter((p) => !!exhibit(p.kind));
        const skyline = props.filter((p) =>
          [3, 4].includes(stage.kinds.indexOf(p.kind)),
        );
        const machines = props.filter((p) =>
          [1, 2].includes(stage.kinds.indexOf(p.kind)),
        );
        const crates = props.filter((p) => stage.kinds.indexOf(p.kind) >= 5);
        const pads = props.filter((p) => p.kind === stage.kinds[0]);
        const plants = ref.filter((p) =>
          ["tree-fern", "cycad"].includes(p.kind),
        );
        expect(skyline.length, t.name).toBeGreaterThanOrEqual(plants.length);
        expect(props.length, t.name).toBeGreaterThanOrEqual(ref.length);
        const dangers = ref.filter(
          (p) =>
            !plants.includes(p) &&
            ![
              "split-log",
              "gold-star",
              "race-gift",
              "gold-gift",
              "magic-portal",
              "magic-portal-exit",
              "wings",
              "fossil-arch",
              "footprint-ramp",
            ].includes(p.kind),
        );
        expect(machines.length + pads.length, t.name).toBeGreaterThanOrEqual(
          dangers.length,
        );
        const roads = l.solids.filter((s) => /^(line|bend|lip)-/.test(s.id));
        function offset(p: (typeof props)[number]) {
          let d = Infinity;
          for (const s of roads) {
            const x = p.x - s.x,
              z = p.z - s.z,
              a = s.yaw ?? 0;
            if (Math.abs(x * Math.sin(a) + z * Math.cos(a)) > s.d / 2 + 0.01)
              continue;
            const side = Math.abs(x * Math.cos(a) - z * Math.sin(a));
            if (side < s.w / 2) d = Math.min(d, side);
          }
          return d;
        }
        expect(
          machines.filter((p) => offset(p) < 0.25).length,
          t.name,
        ).toBeGreaterThanOrEqual(Math.max(2, Math.ceil(machines.length / 2)));
        expect(
          crates.filter((p) => offset(p) < 0.25).length,
          t.name,
        ).toBeGreaterThanOrEqual(Math.ceil(crates.length * 0.1));
        expect(
          crates.filter((p) => offset(p) < Infinity).length,
          t.name,
        ).toBeGreaterThanOrEqual(Math.ceil(crates.length * 0.25));
        const bridge = l.prefabs.filter((p) => p.kind === "rickety-plank");
        expect(bridge.length).toBeGreaterThan(4);
        const gift = l.prefabs.find((p) => p.kind === "gold-gift")!;
        const across = new Set(
          bridge.map(
            (p) =>
              Math.round(
                ((p.x - gift.x) * Math.cos(p.yaw ?? 0) -
                  (p.z - gift.z) * Math.sin(p.yaw ?? 0)) *
                  10,
              ) / 10,
          ),
        );
        expect([...across]).toEqual([
          -FRAGILE_ICE_SIZE / 2,
          FRAGILE_ICE_SIZE / 2,
        ]);
        expect(
          bridge.every(
            (p) =>
              p.texture &&
              p.texture === roads[0].texture &&
              p.y! -
                roads.find(
                  (s) =>
                    Math.abs(
                      (p.x - s.x) * Math.sin(s.yaw ?? 0) +
                        (p.z - s.z) * Math.cos(s.yaw ?? 0),
                    ) <
                      s.d / 2 &&
                    Math.hypot(s.x - p.x, s.z - p.z) < s.d / 2 + 16,
                )!.y >
                2 &&
              gift.y! - p.y! > 1.6,
          ),
        ).toBe(true);
        expect(
          l.solids.filter((s) => s.id.startsWith("ascent-") && s.angle),
        ).toHaveLength(2);
      }
    });
    it("fires the theme mechanic once on entry and rearms after exit", () => {
      const track = tracks[0];
      registerCustomTrack(track);
      const s = new Simulation();
      try {
        s.startTrack(track.id);
        const r = s.journey.rigs.find((r) => r.p.kind === stage.kinds[0])!;
        const enter = () => {
          s.body.setTranslation(
            r.origin.clone().add(new Vector3(1, 1.8, 0)),
            true,
          );
          s.journey.before(s);
        };
        const before = s.journey.cue;
        enter();
        const vel = s.body.linvel();
        if (r.p.kind === "wind-sock")
          expect(Math.hypot(vel.x, vel.z)).toBeCloseTo(8);
        if (r.p.kind === "spice-brazier")
          expect(s.journey.dustUntil).toBeGreaterThan(s.journey.time);
        if (r.p.kind === "orbit-well") expect(vel.x).toBeLessThan(-1);
        if (r.p.kind === "potter-wheel")
          expect(Math.abs(s.body.angvel().y)).toBeCloseTo(3.8);
        if (r.p.kind === "bubble-pump") expect(vel.y).toBeGreaterThan(1);
        enter();
        expect(s.journey.cue).toBe(before + 1);
        s.body.setTranslation(r.origin.clone().add(new Vector3(8, 2, 0)), true);
        s.journey.before(s);
        enter();
        expect(s.journey.cue).toBe(before + 2);
        if (r.p.kind === "flux-coil") {
          expect(s.journey.fluxUntil).toBeGreaterThan(s.journey.time);
          s.journey.before(s, 0);
          expect(s.journey.fluxUntil).toBe(0);
          expect(s.body.linvel().z).toBeCloseTo(9);
        }
      } finally {
        s.dispose();
      }
    });
    it("animates the capture before a fatal impact and resets the pursuit", () => {
      const track = tracks[7];
      registerCustomTrack(track);
      const s = new Simulation();
      try {
        s.startTrack(track.id, "easy", 2);
        const h = s.journey.hornets!;
        expect(h.stage).toBe(stage);
        const view = new PursuerView(stage);
        for (let i = 0; i < 390 && h.sting < 0; i++) s.step({});
        expect(h.sting).toBeGreaterThanOrEqual(0);
        expect(s.status).toBe("driving");
        const car = new Vector3().copy(s.body.translation());
        view.update(h, car, undefined, s.time);
        const articulation = () => {
          const joints: number[] = [];
          view.children[0].traverse((p) =>
            joints.push(...p.quaternion.toArray()),
          );
          return joints;
        };
        const initial = articulation();
        for (let i = 0; i < Math.floor(h.duration * 120 * 0.8); i++) s.step({});
        if (stage.acid) {
          expect(s.integrity).toBeGreaterThan(0);
          expect(s.integrity).toBeLessThan(0.7);
          expect(h.corrosion).toBeGreaterThan(0.5);
        }
        if (stage.lift)
          expect(s.body.translation().y).toBeGreaterThan(car.y + 3);
        view.update(h, car, undefined, s.time);
        expect(articulation()).not.toEqual(initial);
        for (let i = 0; i < Math.ceil(h.duration * 120 * 0.2) + 15; i++)
          s.step({});
        expect(s.integrity).toBeLessThanOrEqual(0);
        h.reset(car);
        expect(h.sting).toBe(-1);
        view.dispose();
      } finally {
        s.dispose();
      }
    });
  });
