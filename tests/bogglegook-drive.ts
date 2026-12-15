import { expect } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation } from "../src/simulation";

const id = "custom:bogglegook";
/** Driven route as [x, z, speed, reach] waypoints, shared with the coverage test. */
export const BOGGLEGOOK_ROUTE = [
  [0, 410, 14, 8], [0, 396, 16, 6], [0, 380, 14, 8], [0, 350, 14, 8],
  [11, 338, 10, 6], [30, 330, 14, 8], [55, 330, 14, 8], [66, 330, 10, 6],
  [70, 315, 10, 6], [70, 300, 8, 6], [70, 290, 6, 6], [70, 281, 5, 7],
  [73.9, 280.5, 5, 7], [77.5, 278, 5, 7], [80.6, 274.6, 5, 7], [83, 272.5, 5, 7],
  [84.5, 268.9, 5, 7], [85, 265, 5, 7], [84.5, 261.1, 5, 7], [83, 257.5, 5, 7],
  [80.6, 255.4, 5, 7], [77.5, 252, 5, 7], [73.9, 250.5, 5, 7], [70, 250, 5, 7],
  [70, 244, 8, 5], [70, 238, 8, 5], [70, 236, 10, 6],
  [70, 222, 12, 6], [70, 212, 20, 6],
  [70, 190, 20, 8], [70, 170, 14, 8], [70, 150, 14, 8], [70, 132, 15, 8],
  [70, 118, 12, 6], [70, 104, 10, 6], [68, 94, 8, 6], [60, 90, 8, 6],
  [45, 90, 12, 6], [30, 90, 14, 8], [5, 90, 16, 6], [-8, 90, 18, 6], [-22, 90, 18, 5],
  [-30, 90, 18, 5], [-42, 90, 14, 8],
];

/** Shared waypoint follower: drives `route` from spawn, returns the sim. */
export function driveRoute(
  route: number[][],
  sim?: Simulation,
): { sim: Simulation; next: number; trail: string[]; owned: boolean } {
  const owned = sim === undefined;
  sim ??= new Simulation();
  const s = sim;
  let next = 0;
  const trail: string[] = [];
  for (let i = 0; i < 240 / DT && s.trackRun!.status === "running"; i++) {
    const p = s.body.translation();
    if (i % 240 === 0)
      trail.push(
        `${s.trackRun!.elapsed.toFixed(0)}s:(${p.x.toFixed(0)},${p.y.toFixed(0)},${p.z.toFixed(0)})#${next}`,
      );
    if (next < route.length) {
      const [wx, wz, , reach] = route[next];
      if (Math.hypot(wx - p.x, wz - p.z) < reach) next++;
    }
    const [x, z, speed] = route[Math.min(next, route.length - 1)];
    const q = s.body.rotation();
    const forwardX = 2 * (q.x * q.z + q.w * q.y);
    const forwardZ = 1 - 2 * (q.x ** 2 + q.y ** 2);
    const aim = Math.atan2(x - p.x, z - p.z) - Math.atan2(forwardX, forwardZ);
    const error = Math.atan2(Math.sin(aim), Math.cos(aim));
    const v = s.body.linvel();
    const pace = Math.hypot(v.x, v.z);
    const cap = Math.abs(error) > 0.58 ? Math.min(6, speed) : speed;
    s.step({
      steer: Math.max(-1, Math.min(1, error * 2.5)),
      throttle: pace < cap ? 1 : 0,
      brake: pace > cap + 0.65 ? 0.65 : 0,
    });
  }
  return { sim: s, next, trail, owned };
}

/** Run Bogglegook to the finish. Returns elapsed sim seconds. */
export function driveBogglegookToCompletion(): number {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  let elapsed = 0;
  const sim = new Simulation();
  try {
    sim.startTrack(id);
    const { next, trail } = driveRoute(BOGGLEGOOK_ROUTE, sim);
    expect(
      sim.trackRun!.status,
      `Waypoint ${next}, position ${JSON.stringify(sim.body.translation())}, checkpoint ${sim.trackRun!.checkpoint}, reason ${sim.trackRun!.reason}, elapsed ${sim.trackRun!.elapsed.toFixed(1)}, trail ${trail.join(" ")}, events ${JSON.stringify(sim.damageEvents.slice(-3))}`,
    ).toBe("completed");
    expect(sim.trackRun!.checkpoint).toBe(3);
    expect(
      sim.props.props.filter((p) => p.definition.kind === "wall-piece" && p.broken).length,
      "wall smashed",
    ).toBeGreaterThan(0);
    expect(sim.snapshot().integrity, "hazards drew blood").toBeLessThan(1);
    expect(sim.snapshot().integrity, "truck survived").toBeGreaterThan(0);
    expect(sim.trackRun!.snapshot().stars, "star stays hidden").toEqual([]);
    expect(sim.trackRun!.elapsed).toBeLessThan(240);
    elapsed = sim.trackRun!.elapsed;
  } finally {
    sim.dispose();
  }
  return elapsed;
}

/** Detour drive proving the hidden star is collectible. */
export function driveBogglegookToStar(): void {
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  try {
    sim.startTrack(id);
    sim.body.setTranslation({ x: 78, y: 10.1, z: 212 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    const { next, trail } = driveRoute(
      [
        [80, 206, 8, 4],
        [83, 199, 6, 3],
      ],
      sim,
    );
    expect(
      sim.trackRun!.snapshot().stars,
      `Waypoint ${next}, position ${JSON.stringify(sim.body.translation())}, trail ${trail.join(" ")}`,
    ).toEqual(["gold-star-1"]);
  } finally {
    sim.dispose();
  }
}
