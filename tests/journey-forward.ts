import { it, expect } from "vitest";
import { Quaternion, Vector3 } from "three";
import { Simulation } from "../src/simulation";
import { seedBrushes } from "./journey-driver";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { respawnPose } from "../src/track-run";
import type { officialFileTracks } from "../src/official-levels";

type Course = (typeof officialFileTracks)[number];
const cruise = 31;

// The checkpoint can be displaced or rotated relative to the road. Find
// the nearest authored road section independently of the respawn transform.
function centerLine(track: Course, start: ReturnType<typeof respawnPose>) {
  let best = Infinity,
    pose = start;
  for (const s of track.custom!.solids) {
    if (!/^(line|bend|lip)-/.test(s.id)) continue;
    const yaw = s.yaw ?? 0,
      angle = s.angle ?? 0,
      dx = start.x - s.x,
      dz = start.z - s.z;
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const half = (s.d * Math.cos(angle)) / 2;
    const d = Math.max(-half, Math.min(half, along));
    const x = s.x + d * Math.sin(yaw),
      z = s.z + d * Math.cos(yaw);
    const y = s.y + s.h / (2 * Math.cos(angle)) - d * Math.tan(angle) + 2;
    const score = Math.hypot(x - start.x, z - start.z, y - start.y);
    if (score < best) {
      best = score;
      pose = { x, y, z, yaw };
    }
  }
  expect(best, "Missing driving surface at checkpoint").toBeLessThan(18);
  return pose;
}
function driveStraight(
  track: Course,
  leg: number,
  speed: number,
  time: number,
) {
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 1);
    s.magicPortals = true;
    seedBrushes(s,leg * 100 + speed);
    const run = s.trackRun!;
    const start = respawnPose(track, leg);
    run.checkpoint = leg;
    s.journey.time = time;
    run.elapsed = time;
    if (leg) {
      run.respawnRequested = true;
      s.step();
      expect(run.respawnRequested).toBe(false);
      expect(run.status).toBe("running");
      expect(run.checkpoint).toBe(leg);
      expect(s.journey.time).toBeCloseTo(time, 3);
    }
    if (speed > 0) {
      const p = centerLine(track, start);
      const rotation = new Quaternion().setFromAxisAngle(
        new Vector3(0, 1, 0),
        p.yaw,
      );
      s.body.setTranslation(p, true);
      s.body.setRotation(rotation, true);
      s.body.setLinvel(
        new Vector3(0, 0, speed).applyQuaternion(rotation),
        true,
      );
      s.previousPosition.copy(p);
      s.previousRotation.copy(rotation);
      s.world.propagateModifiedBodyPositionsToColliders();
    }
    const anchor = new Vector3().copy(s.body.translation());
    let movedAt = run.elapsed;
    for (let tick = 0; tick < 90 / DT; tick++) {
      s.step({ throttle: 1 });
      if (run.checkpoint > leg || run.status === "completed") return "reached";
      if (run.reason === "timeout") return "inconclusive";
      if (
        run.status === "failed" ||
        run.awaitingRespawn ||
        s.status === "wrecked"
      )
        return "wrecked";
      // Allow a full hazard cycle to pass before calling a collision a block.
      const at = s.body.translation();
      if (anchor.distanceToSquared(at) > 36) {
        anchor.copy(at);
        movedAt = run.elapsed;
      }
      if (run.elapsed - movedAt > 16) return "blocked";
    }
    return "inconclusive";
  } finally {
    s.dispose();
  }
}

export function requireSteering(track: Course) {
  it(
    "requires steering on every leg of " + track.name,
    () => {
      registerCustomTrack(track);
      const failures: string[] = [];
      let time = 0;
      for (const [leg, target] of track.checkpoints.entries()) {
        const start = respawnPose(track, leg);
        const lateral =
          (target.x - start.x) * Math.cos(start.yaw) -
          (target.z - start.z) * Math.sin(start.yaw);
        // On straightaways try a different arrival in the stomp/tipping cycle.
        const approaches = [
          { speed: 0, time },
          { speed: cruise, time },
        ];
        if (Math.abs(lateral) < 1)
          approaches.push({ speed: 24, time: time + 3.75 });
        for (const approach of approaches) {
          const { speed } = approach;
          const outcome = driveStraight(track, leg, speed, approach.time);
          if (outcome === "reached" || outcome === "inconclusive")
            failures.push(
              `${leg} to ${leg + 1} (${speed ? `road center at ${speed} m/s` : "from rest"}): ${outcome}`,
            );
        }
        time += Math.hypot(start.x - target.x, start.z - target.z) / cruise;
      }
      expect(failures, track.name).toEqual([]);
    },
    180000,
  );
}
