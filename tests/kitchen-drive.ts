import { expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation } from "../src/simulation";

/** Driven routes as [x, z, speed, reach] waypoints per Kitchen Catastrophe level. */
export const KITCHEN_ROUTES: Record<string, number[][]> = {
  "custom:countertop-chaos": [
    [0, 40, 14, 8], [12, 60, 10, 8], [0, 82, 6, 8], [0, 106, 18, 8],
    [0, 120, 12, 8], [8, 130, 10, 3], [0, 150, 12, 8], [19, 184, 10, 8], [40, 190, 10, 8],
    [100, 190, 14, 8], [160, 190, 14, 8], [195, 190, 10, 8],
  ],
  "custom:blender-bend": [
    [0, 40, 14, 8], [0, 80, 14, 8], [-1, 105, 10, 8], [-1, 125, 10, 8],
    [-4, 140, 8, 8], [-20, 150, 10, 8], [-60, 160, 10, 8], [-100, 146, 10, 8], [-135, 158, 5, 8],
    [-120, 184, 6, 4], [-172, 210, 10, 8], [-180, 240, 14, 8], [-182.5, 258, 18, 8],
    // Aim the jump down the gap between the two rows of pistons.
    [-187, 280, 12, 8], [-192, 300, 10, 3], [-198, 322, 12, 7], [-180, 345, 10, 8],
  ],
  "custom:sink-or-swim": [
    [0, 40, 14, 8], [-4, 60, 10, 8], [0, 90, 14, 8], [-1, 105, 10, 8], [-1, 125, 10, 8],
    [-20, 150, 10, 8], [-40, 163, 10, 8], [-60, 160, 8, 8], [-100, 160, 6, 8], [-120, 160, 6, 8],
    [-110, 190, 8, 6], [-100, 210, 12, 8],
    [-86, 230, 10, 8], [-100, 255, 14, 8], [-100, 278, 18, 8], [-100, 300, 12, 8],
    [-112, 320, 12, 3], [-100, 355, 10, 8],
  ],
  "custom:toaster-takeoff": [
    [0, 40, 14, 8], [12, 60, 10, 8], [0, 90, 14, 8], [20, 120, 10, 8],
    [26, 132, 5, 6], [30, 145, 12, 8], [30, 165, 18, 8], [30, 178, 18, 8], [30, 192, 12, 8],
    [20, 200, 10, 8], [0, 220, 12, 8], [0, 250, 14, 8], [0, 280, 12, 8], [0, 320, 10, 8],
    [0, 365, 10, 8],
  ],
  "custom:stovetop-sprint": [
    [0, 30, 14, 8], [0, 52, 18, 8], [0, 68, 18, 8], [0, 90, 14, 8],
    [-22, 110, 10, 8], [-15, 125, 10, 8], [-30, 145, 10, 8], [-30, 160, 12, 8],
    [-30, 210, 12, 8], [-45, 245, 10, 8], [-60, 280, 14, 8], [-60, 295, 8, 8],
    [-60, 308, 14, 8], [-60, 325, 12, 8], [-70, 330, 4, 2], [-60, 355, 14, 8],
  ],
  "custom:the-final-course": [
    [0, 30, 14, 8], [0, 48, 18, 8], [0, 62, 14, 8], [0, 72, 10, 8],
    [-12, 80, 8, 8], [-12, 96, 8, 8], [-2, 104, 10, 8], [-15, 118, 10, 8], [-45, 130, 10, 8],
    [-60, 114, 6, 8], [-75, 130, 10, 8], [-90, 130, 10, 8], [-111, 121, 10, 8],
    [-120, 100, 10, 8], [-108, 60, 8, 8], [-125, 40, 10, 4], [-127, 10, 14, 3],
    [-127, -9, 12, 6], [-120, -13, 8, 7],
  ],
};

/** Drive one Kitchen Catastrophe race level to completion. Returns elapsed sim seconds. */
export function driveKitchenLevelToCompletion(id: `custom:${string}`): {
  elapsed: number;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  const route = KITCHEN_ROUTES[id];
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
  out.stars = [...sim.trackRun!.stars];
  out.destroyed = sim.props.snapshot(sim.time).filter((p) => p.broken).map((p) => p.id);
  return out;
}

const DREAM_ID = "custom:kitchen-catastrophe-dream";
/** Driven route as [x, z, speed, reach] waypoints with a flight segment. */
export const KITCHEN_DREAM_ROUTE = [
  [0, 60, 14, 8], [-8, 120, 12, 8], [8, 180, 12, 8],
  [0, 250, 14, 8], [-8, 330, 10, 8], [55, 380, 10, 9],
  [0, 430, 12, 8], [0, 480, 16, 8], [10, 535, 20, 10],
  [0, 600, 14, 10], [0, 665, 14, 8],
];

/** Tour the counters, take wing and fly the ingredient gap to the shelf finish. */
export function driveKitchenDreamToCompletion(): {
  elapsed: number;
  wingsAt: number | null;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === DREAM_ID)!);
  const sim = new Simulation();
  const route = KITCHEN_DREAM_ROUTE;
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
