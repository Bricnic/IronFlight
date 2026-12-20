import { expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation } from "../src/simulation";

/** Driven routes as [x, z, speed, reach] waypoints per Sakura Springs level. */
export const SAKURA_ROUTES: Record<string, number[][]> = {
  "custom:blossom-boulevard": [
    [0, 40, 12, 8], [0, 75, 18, 8], [-3, 112, 22, 8], [-8, 130, 22, 5],
    [-10, 150, 22, 7], [-19, 184, 10, 8], [-40, 190, 10, 8],
    [-100, 190, 14, 8], [-160, 190, 14, 8], [-195, 190, 10, 8],
  ],
  "custom:torii-turnpike": [
    [0, 40, 14, 8], [12, 60, 10, 8], [0, 100, 14, 8], [20, 150, 10, 8], [60, 160, 12, 8],
    [120, 160, 12, 8], [168, 172, 10, 8], [180, 210, 14, 8], [180, 235, 18, 8], [180.5, 258, 18, 8],
    [182, 280, 12, 6], [192, 300, 12, 3], [202.5, 322, 12, 7], [180, 345, 10, 8],
  ],
  "custom:koi-pond-crossing": [
    [0, 40, 14, 8], [0, 100, 14, 8], [-20, 150, 10, 8], [-60, 160, 8, 8],
    [-120, 160, 6, 8], [-110, 195, 8, 8], [-100, 210, 14, 8], [-100, 255, 18, 8], [-100, 278, 18, 8],
    [-106, 300, 8, 8], [-112, 320, 12, 3], [-100, 355, 10, 8],
  ],
  "custom:lantern-alley": [
    [0, 40, 14, 8], [12, 60, 10, 8], [0, 90, 14, 8], [-20, 120, 10, 8], [-30, 160, 12, 8],
    [-20, 195, 10, 8], [0, 220, 8, 8], [0, 255, 18, 8], [5, 292, 18, 8],
    [10, 310, 18, 5], [12, 330, 18, 7], [0, 345, 10, 8],
  ],
  "custom:petal-storm-pass": [
    [0, 30, 14, 8], [0, 50, 18, 8], [0, 90, 14, 8], [-20, 112, 10, 8], [-15, 125, 10, 8],
    [-30, 145, 10, 8], [-30, 160, 12, 8], [-18, 180, 10, 8], [-30, 210, 12, 8], [-45, 245, 10, 8], [-60, 280, 14, 8],
    [-60, 290, 9, 8], [-60, 308, 18, 8], [-62, 322, 8, 8], [-70, 330, 4, 2], [-60, 355, 14, 8],
  ],
  "custom:summit-shrine-run": [
    [0, 40, 14, 8], [0, 90, 14, 8], [15, 125, 10, 8], [18, 150, 10, 8], [30, 160, 12, 8],
    [42, 180, 10, 8], [30, 210, 12, 8], [45, 245, 12, 8], [60, 280, 14, 8], [60, 290, 18, 8],
    [63, 324, 14, 6], [70, 345, 14, 3], [60, 355, 10, 8],
  ],
};

/** Drive one Sakura Springs race level to completion. Returns elapsed sim seconds. */
export function driveSakuraLevelToCompletion(id: `custom:${string}`): {
  elapsed: number;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  const route = SAKURA_ROUTES[id];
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

const DREAM_ID = "custom:sakura-springs-dream";
/** Driven route as [x, z, speed, reach] waypoints with a flight segment. */
export const SAKURA_DREAM_ROUTE = [
  [0, 60, 14, 8], [-8, 120, 12, 8], [8, 180, 12, 8],
  [0, 250, 14, 8], [0, 330, 14, 8], [55, 380, 10, 9],
  [0, 430, 12, 8], [0, 480, 16, 8], [10, 535, 20, 10],
  [0, 600, 14, 10], [0, 665, 14, 8],
];

/** Tour the festival, take wing and fly the gap to the shrine finish. */
export function driveSakuraDreamToCompletion(): {
  elapsed: number;
  wingsAt: number | null;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === DREAM_ID)!);
  const sim = new Simulation();
  const route = SAKURA_DREAM_ROUTE;
  let next = 0;
  let out = { elapsed: 0, wingsAt: null as number | null, stars: [] as string[], destroyed: [] as string[] };
  try {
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
      if (sim.flying) {
        // Attitude-aware flight: cruise mid-band over the gap,
        // then dive early to land before the post-gap gate.
        const targetY = p.z < 545 ? 11 : 3;
        const forwardY = 2 * (q.y * q.z - q.w * q.x);
        const pitch = Math.asin(Math.max(-1, Math.min(1, forwardY)));
        const want = Math.max(-0.7, Math.min(0.45, (targetY - p.y) * 0.06));
        sim.step({
          throttle: pace < speed ? 1 : 0.2,
          steer: 0,
          airYaw: Math.max(-1, Math.min(1, error * 2)),
          airPitch: Math.max(-1, Math.min(1, (want - pitch) * 2.5)),
        });
        continue;
      }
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
    out = {
      elapsed: sim.trackRun!.elapsed,
      wingsAt: sim.trackRun!.wingsAt,
      stars: [...sim.trackRun!.stars],
      destroyed: sim.props.snapshot(sim.time).filter((p) => p.broken).map((p) => p.id),
    };
  } finally {
    sim.dispose();
  }
  return out;
}
