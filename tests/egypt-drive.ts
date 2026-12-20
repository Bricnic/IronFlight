import { expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation } from "../src/simulation";

/** Driven routes as [x, z, speed, reach] waypoints. Negative speed backs up. */
export const EGYPT_ROUTES: Record<string, number[][]> = {
  "custom:pharaohs-freeway": [
    [0, 40, 14, 8], [12, 65, 10, 8], [0, 88, 10, 8], [0, 108, 18, 8],
    [0, 120, 12, 8], [-10, 135, 20, 6], [0, 154, 14, 8], [-19, 188, 10, 8], [-40, 194, 10, 8],
    [-100, 194, 14, 8], [-160, 194, 14, 8], [-195, 194, 10, 8],
  ],
  "custom:scarab-sprint": [
    [0, 40, 14, 8], [0, 100, 14, 8], [4, 125, 10, 8], [17, 152, 8, 8],
    [55, 165, 10, 8], [85, 150, 10, 8], [115, 162, 8, 8], [112, 188, 6, 4],
    [95, 212, 10, 8], [95, 245, 7, 8], [95, 268, 18, 8], [95, 288, 14, 6],
    [107, 300, 10, 4], [113, 304, 10, 8], [108, 331, 14, 8], [95, 350, 10, 8],
  ],
  "custom:pyramid-panic": [
    [0, 40, 14, 8], [4, 60, 10, 8], [0, 90, 14, 8], [1, 100, 10, 8], [1, 120, 10, 8],
    [18, 138, 10, 8], [55, 145, 10, 8], [90, 148, 8, 8], [112, 150, 8, 8],
    [112, 170, 8, 6], [95, 195, 10, 8], [81, 215, 10, 8], [95, 240, 13, 8],
    [95, 262, 15, 9], [117, 283, 6, 5], [131.2, 283, 5, 2.5],
    // Reverse out of the second mummy hall, leaving room to turn toward the gate.
    [82, 282, -5, 4], [98, 303, 7, 6], [98, 322, 9, 6], [97, 338, 10, 6], [95, 350, 10, 8],
  ],
  "custom:curse-of-anubis": [
    [4, 39, 14, 8], [12, 55, 10, 8], [0, 80, 14, 8], [22, 112, 10, 8],
    [28, 128, 8, 8], [22, 140, 10, 8], [35, 155, 18, 8], [35, 168, 18, 8],
    [35, 182, 12, 8], [28, 192, 8, 8], [30, 200, 10, 8], [0, 212, 8, 6], [0, 224, 6, 6], [0, 236, 6, 6], [0, 242, 10, 8],
    [0, 275, 12, 8], [0, 320, 10, 8], [0, 357, 10, 8],
  ],
  "custom:tomb-of-the-sun": [
    [0, 25, 14, 8], [0, 45, 18, 8], [0, 60, 18, 8], [0, 80, 14, 8],
    [20, 100, 10, 8], [17, 118, 10, 8], [35, 140, 10, 8], [35, 155, 10, 8],
    [25, 175, 10, 8], [25, 195, 10, 8], [35, 205, 12, 8], [52, 240, 10, 8],
    [70, 262, 14, 8], [70, 285, 9.5, 8],
    [70, 298, 14, 8], [70, 320, 12, 8], [80, 325, 5.5, 2], [70, 352, 14, 8],
  ],
  "custom:sphinx-sprint": [
    [0, 25, 14, 8], [0, 38, 18, 8], [0, 55, 14, 8], [0, 68, 10, 8],
    [12, 76, 8, 8], [12, 90, 8, 8], [2, 98, 10, 8], [17, 112, 10, 8],
    [50, 125, 10, 8], [68, 110, 6, 8], [85, 125, 10, 8], [100, 125, 10, 8],
    [124, 114, 10, 8], [135, 90, 7, 8], [123, 50, 8, 8], [137, 28, 10, 8],
    [142, 5, 12, 3], [135, -15, 10, 8],
  ],
};

/** Drive one Egyptian Empire race level to completion. Returns elapsed sim seconds. */
export function driveEgyptLevelToCompletion(id: `custom:${string}`): {
  elapsed: number;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  const route = EGYPT_ROUTES[id];
  let next = 0;
  const out = { elapsed: 0, stars: [] as string[], destroyed: [] as string[] };
  sim.startTrack(id);
  const trail: string[] = [];
  for (
    let i = 0;
    i < 240 / DT && sim.trackRun!.status === "running";
    i++
  ) {
    const p = sim.body.translation();
    if (i % 300 === 0)
      trail.push(
        `${sim.trackRun!.elapsed.toFixed(0)}s:(${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)})#${next}`,
      );
    if (next < route.length) {
      const [wx, wz, , reach] = route[next];
      if (Math.hypot(wx - p.x, wz - p.z) < reach) next++;
    }
    const [x, z, speed] = route[Math.min(next, route.length - 1)];
    const q = sim.body.rotation();
    const forwardX = 2 * (q.x * q.z + q.w * q.y);
    const forwardZ = 1 - 2 * (q.x ** 2 + q.y ** 2);
    const aim =
      Math.atan2(x - p.x, z - p.z) - Math.atan2(forwardX, forwardZ) -
      (speed < 0 ? Math.PI : 0);
    const error = Math.atan2(Math.sin(aim), Math.cos(aim));
    const v = sim.body.linvel();
    const pace = Math.hypot(v.x, v.z);
    const cap = Math.abs(error) > 0.58 ? Math.min(6, Math.abs(speed)) : Math.abs(speed);
    const direction = Math.sign(speed);
    const changingDirection = (v.x * forwardX + v.z * forwardZ) * direction < -0.1;
    sim.step({
      steer: direction * Math.max(-1, Math.min(1, error * 2.5)),
      throttle: !changingDirection && pace < cap ? direction : 0,
      brake: changingDirection || pace > cap + 0.65 ? 0.65 : 0,
    });
  }
  expect(
    sim.trackRun!.status,
    `Waypoint ${next}, position ${JSON.stringify(sim.body.translation())}, checkpoint ${sim.trackRun!.checkpoint}, reason ${sim.trackRun!.reason}, elapsed ${sim.trackRun!.elapsed.toFixed(1)}, trail ${trail.join(" ")}`,
  ).toBe("completed");
  out.elapsed = sim.trackRun!.elapsed;
  out.stars = [...sim.trackRun!.stars];
  out.destroyed = sim.props.snapshot(sim.time).filter((p) => p.broken).map((p) => p.id);
  return out;
}

const DREAM_ID = "custom:egyptian-empire-dream";
/** Driven route as [x, z, speed, reach] waypoints with a flight segment. */
export const EGYPT_DREAM_ROUTE = [
  [0, 60, 14, 8], [8, 120, 12, 8], [-8, 180, 12, 8],
  [0, 250, 14, 8], [8, 330, 10, 8], [-55, 380, 10, 9],
  [0, 430, 12, 8], [0, 480, 16, 8], [-10, 535, 20, 10],
  [0, 600, 14, 10], [0, 665, 14, 8],
];

/** Tour the desert ruins, take wing and fly the pyramid gap to the sun finish. */
export function driveEgyptDreamToCompletion(): {
  elapsed: number;
  wingsAt: number | null;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === DREAM_ID)!);
  const sim = new Simulation();
  const route = EGYPT_DREAM_ROUTE;
  let next = 0;
  const out = { elapsed: 0, wingsAt: null as number | null, stars: [] as string[], destroyed: [] as string[] };
  sim.startTrack(DREAM_ID);
  const trail: string[] = [];
  for (
    let i = 0;
    i < 240 / DT && sim.trackRun!.status === "running";
    i++
  ) {
    const p = sim.body.translation();
    if (i % 300 === 0)
      trail.push(
        `${sim.trackRun!.elapsed.toFixed(0)}s:(${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)})#${next}`,
      );
    if (next < route.length) {
      const [wx, wz, , reach] = route[next];
      if (Math.hypot(wx - p.x, wz - p.z) < reach) next++;
    }
    const [x, z, speed] = route[Math.min(next, route.length - 1)];
    const q = sim.body.rotation();
    const forwardX = 2 * (q.x * q.z + q.w * q.y);
    const forwardZ = 1 - 2 * (q.x ** 2 + q.y ** 2);
    const aim =
      Math.atan2(x - p.x, z - p.z) - Math.atan2(forwardX, forwardZ);
    const error = Math.atan2(Math.sin(aim), Math.cos(aim));
    const v = sim.body.linvel();
    const pace = Math.hypot(v.x, v.z);
    const cap = Math.abs(error) > 0.58 ? Math.min(6, speed) : speed;
    sim.step({
      steer: Math.max(-1, Math.min(1, error * 2.5)),
      throttle: pace < cap ? 1 : 0,
      brake: pace > cap + 0.65 ? 0.65 : 0,
    });
  }
  expect(
    sim.trackRun!.status,
    `Waypoint ${next}, position ${JSON.stringify(sim.body.translation())}, checkpoint ${sim.trackRun!.checkpoint}, reason ${sim.trackRun!.reason}, elapsed ${sim.trackRun!.elapsed.toFixed(1)}, trail ${trail.join(" ")}`,
  ).toBe("completed");
  out.elapsed = sim.trackRun!.elapsed;
  out.wingsAt = sim.trackRun!.wingsAt;
  out.stars = [...sim.trackRun!.stars];
  out.destroyed = sim.props.snapshot(sim.time).filter((p) => p.broken).map((p) => p.id);
  return out;
}
