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
  it(
    "drives " + t.name,
    () => {
      registerCustomTrack(t);
      const l = t.custom!,
        sim = new Simulation();
      sim.startTrack(t.id);
      const path: {
        x: number;
        z: number;
        yaw: number;
        off: number;
        id: string;
      }[] = [];
      const obstacles = [
        ...l.prefabs.filter((p) =>
          [
            "gold-star",
            "nitro-barrel",
            "mine-rubble",
            "tnt-pile",
            "mole-hole",
            "boulder",
            "skull",
            "millipede-wall",
          ].includes(p.kind),
        ),
        ...l.solids.filter((s) => s.id.startsWith("block-")),
      ];
      for (const s of l.solids.filter((s) =>
        ["road", "ramp"].includes(s.kind),
      )) {
        const yaw = s.yaw ?? 0,
          d = s.d * cos(s.angle ?? 0);
        for (let i = 0; i < d; i += 3) {
          const x = s.x + sin(yaw) * (i - d / 2),
            z = s.z + cos(yaw) * (i - d / 2);
          let off = 0;
          for (const p of obstacles) {
            const dx = p.x - x,
              dz = p.z - z,
              along = dx * sin(yaw) + dz * cos(yaw),
              side = dx * cos(yaw) - dz * sin(yaw);
            if (
              Math.abs(side) > (p.kind === "millipede-wall" ? 16 : 10) ||
              Math.abs(along) > 62
            )
              continue;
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
        for (let k = j + 1; k < min(j + 12, path.length); k++)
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
        sim.step({ steer: max(-1, min(1, steer)), throttle: 1 });
      }
      const msg = [
        "DRIVE",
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
      expect(
        Math.abs(run.elapsed - (n === 7 ? 180 : 120 + n * 30)),
      ).toBeLessThan(1);
    },
    150000,
  );
