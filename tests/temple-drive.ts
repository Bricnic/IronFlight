import { expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation } from "../src/simulation";

/** Driven routes as [x, z, speed, reach] waypoints per Lost Temple level. */
export const TEMPLE_ROUTES: Record<string, number[][]> = {
  "custom:jungle-gate-run": [
    [0, 40, 14, 8], [6, 100, 12, 3], [11, 126, 12, 6],
    [0, 150, 10, 8], [-19, 184, 10, 8], [-40, 190, 10, 8],
    [-100, 190, 14, 8], [-160, 190, 14, 8], [-195, 190, 10, 8],
  ],
  "custom:boulder-alley": [
    [0, 30, 14, 8], [0, 32, 3, 3], [0, 66, 3, 3],
    [0, 80, 14, 8], [0, 92, 3, 3], [0, 126, 3, 3],
    [-7, 131, 14, 8], [-4, 150, 14, 3], [-1, 170, 14, 4],
    [0, 186, 3, 3], [0, 200, 14, 8], [0, 212, 3, 3],
    [0, 246, 3, 3], [0, 260, 14, 8], [0, 272, 3, 3],
    [0, 306, 3, 3], [0, 320, 14, 8], [0, 375, 10, 8],
  ],
  "custom:quicksand-crossing": [
    [0, 30, 14, 8], [0, 50, 3, 3], [0, 68, 3, 3],
    [0, 90, 14, 8], [0, 140, 12, 8], [0, 170, 10, 8], [0, 200, 12, 8],
    [6, 260, 10, 3], [0, 320, 14, 8], [0, 370, 14, 8], [0, 395, 10, 8],
  ],
  "custom:sunken-shrine": [
    [0, 40, 14, 8], [0, 45, 3, 3], [0, 73, 3, 3],
    [0, 90, 5, 8], [-4, 110, 14, 4], [0, 134, 14, 6],
    [20, 150, 10, 8], [60, 160, 12, 8], [68, 160, 2, 2], [98, 160, 2, 2],
    [120, 160, 12, 8], [168, 172, 10, 8], [180, 250, 14, 8], [180, 258, 2, 2],
    [180, 286, 2, 2], [180, 300, 14, 8], [180, 315, 2, 2], [180, 332, 2, 2], [180, 345, 10, 8],
  ],
};

/** Drive one Lost Temple race level to completion. Returns elapsed sim seconds. */
export function driveTempleLevelToCompletion(id: `custom:${string}`): {
  elapsed: number;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  const route = TEMPLE_ROUTES[id];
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

const DREAM_ID = "custom:lost-temple-expedition-dream";
/** Driven route as [x, z, speed, reach] waypoints with a flight segment. */
export const TEMPLE_DREAM_ROUTE = [
  [0, 60, 14, 8], [-8, 120, 12, 8], [8, 180, 12, 8],
  [0, 250, 14, 8], [0, 330, 14, 8],
  // Clip the idol totem on the way into the courtyard gate.
  [21, 360, 10, 4], [55, 380, 10, 9],
  [0, 430, 12, 8], [0, 480, 16, 8], [0, 535, 20, 12],
  [0, 600, 14, 10], [0, 665, 14, 8],
];

/** Fly the sand gorge to the shrine finish. Returns elapsed sim seconds. */
export function driveTempleDreamToCompletion(): {
  elapsed: number;
  wingsAt: number | null;
  stars: string[];
  destroyed: string[];
} {
  registerCustomTrack(officialFileTracks.find((t) => t.id === DREAM_ID)!);
  const sim = new Simulation();
  const route = TEMPLE_DREAM_ROUTE;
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
