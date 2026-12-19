import { beforeAll, expect, it } from "vitest";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";
import { DT } from "../src/clock";

beforeAll(initPhysics);
const courses = officialFileTracks.filter((t) =>
  t.sourceFile.includes("/magical-mines/"),
);
const { atan2, sin, cos, hypot, max, min } = Math;
for (const [n, t] of courses.entries())
  for (const shortcuts of [false, true])
    it(
      (shortcuts ? "portals through " : "drives ") + t.name,
      () => {
        registerCustomTrack(t);
        const l = t.custom!,
          sim = new Simulation();
        sim.magicPortals = shortcuts;
        sim.startTrack(t.id);
        const transfers: number[] = [];
        const path: {
          x: number;
          z: number;
          yaw: number;
          off: number;
          id: string;
        }[] = [];
        const obstacles = [
          ...l.prefabs.filter(
            (p) =>
              !p.id.startsWith("low-hazard-") &&
              [
                "gold-star",
                "nitro-barrel",
                "mine-rubble",
                "tnt-pile",
                "mole-hole",
                "boulder",
                "skull",
              ].includes(p.kind),
          ),
          ...l.solids.filter((s) => s.id.startsWith("block-")),
        ];
        for (const s of l.solids.filter((s) =>
          ["road", "ramp"].includes(s.kind),
        )) {
          const yaw = s.yaw ?? 0,
            d = s.d * cos(s.angle ?? 0);
          // Follow the high lane across its plank span. Move into the
          // selected lane before reaching the foot of each ramp.
          if (s.id.startsWith("high-up-")) {
            const x = s.x - (sin(yaw) * d) / 2,
              z = s.z - (cos(yaw) * d) / 2;
            for (const point of path.slice(-24)) {
              const dz = (x - point.x) * sin(yaw) + (z - point.z) * cos(yaw);
              const dx = (x - point.x) * cos(yaw) - (z - point.z) * sin(yaw);
              const shift = dx * min(1, max(0, (58 - dz) / 48));
              point.x += shift * cos(yaw);
              point.z -= shift * sin(yaw);
            }
          }
          for (
            let i = 0;
            i < d + (s.id.startsWith("high-up-") ? 30 : 0);
            i += 3
          ) {
            const x = s.x + sin(yaw) * (i - d / 2),
              z = s.z + cos(yaw) * (i - d / 2);
            let off = 0;
            for (const p of s.id.startsWith("high-") ? [] : obstacles) {
              const dx = p.x - x,
                dz = p.z - z,
                along = dx * sin(yaw) + dz * cos(yaw),
                side = dx * cos(yaw) - dz * sin(yaw);
              if (Math.abs(side) > 10 || Math.abs(along) > 62) continue;
              const goal =
                p.kind === "gold-star"
                  ? side
                  : p.kind === "boulder"
                    ? -Math.sign(side) * 8
                    : -Math.sign(side) * 7;
              off = goal * min(1, (62 - Math.abs(along)) / 46);
            }
            path.push({
              x: x + off * cos(yaw),
              z: z - off * sin(yaw),
              yaw,
              off,
              id: s.id,
            });
          }
        }
        let j = 0;
        const run = sim.trackRun!;
        const trail: string[] = [];
        for (let i = 0; i < 360 / DT && run.status === "running"; i++) {
          const car = sim.body.translation(),
            q = sim.body.rotation(),
            v = sim.body.linvel();
          const distance = (k: number) =>
            hypot(path[k].x - car.x, path[k].z - car.z);
          let best = j;
          const jumped = sim.portals.lastUse === sim.time;
          for (
            let k = j + 1;
            k < (jumped ? path.length : min(j + 12, path.length));
            k++
          )
            if (distance(k) < distance(best)) best = k;
          j = best;
          const strafe = n === 7 && !sim.scripts.nightmare?.done;
          const p = path[min(path.length - 1, j + (strafe ? 2 : 8))];
          const yaw = atan2(
            2 * (q.x * q.z + q.y * q.w),
            1 - 2 * (q.x * q.x + q.y * q.y),
          );
          const aim = atan2(p.x - car.x, p.z - car.z) - yaw;
          const steer = strafe
            ? ((p.x - car.x) * cos(yaw) - (p.z - car.z) * sin(yaw)) * 0.55
            : atan2(sin(aim), cos(aim)) * 0.94;
          if (i % 240 === 0) {
            trail.push(
              [
                Math.round(sim.time),
                p.id,
                Math.round(hypot(v.x, v.z)),
                +distance(j).toFixed(1),
                +car.y.toFixed(1),
              ].join(":"),
            );
            if (trail.length > 5) trail.shift();
          }
          const before = run.checkpoint;
          const previousUse = sim.portals.lastUse;
          sim.step({ steer: max(-1, min(1, steer)), throttle: 1 });
          if (sim.portals.lastUse !== previousUse) {
            expect(run.checkpoint).toBe(before + 1);
            transfers.push(run.elapsed - run.splits[before - 1]);
          }
        }
        const msg = [
          shortcuts
            ? "SHORTCUT " + transfers.map((t) => t.toFixed(2)).join(",")
            : "DRIVE",
          t.name,
          run.status,
          run.elapsed.toFixed(2),
          run.checkpoint,
          l.checkpoints.length,
          run.stars.size,
          sim.snapshot().integrity.toFixed(2),
          trail.join(" "),
          sim.damageEvents.slice(-4).map((e) => e.source),
        ].join(" ");
        console.log(msg);
        expect(run.status, msg).toBe("completed");
        expect(run.stars.size).toBe(1);
        expect(sim.snapshot().integrity).toBeCloseTo(1, 3);
        const target = n === 7 ? 180 : 120 + n * 30;
        if (shortcuts) {
          expect(transfers.length).toBeGreaterThanOrEqual(3);
          expect(transfers).toHaveLength(sim.portals.entries.length);
          for (const delay of transfers)
            expect(Math.abs(delay - 5)).toBeLessThan(0.15);
          expect(run.elapsed).toBeLessThan(target - 25);
        } else {
          expect(transfers).toHaveLength(0);
          expect(Math.abs(run.elapsed - target)).toBeLessThan(1);
        }
        sim.dispose();
      },
      150000,
    );
