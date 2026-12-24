import { Vector3, type Camera } from "three";
import { DT } from "../clock";
import type { Simulation } from "../simulation";
import type { CustomLevel } from "../custom-level";

const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
export function ease(u: number) {
  const t = clamp(Math.max(0, u), 1);
  return t * t * (3 - 2 * t);
}

export const DROP_TIME = 4.52;
export const ERUPTION = 0.94;

// The named objects are also the editable anchors for both straight pursuit courses.
export class Chase {
  static from(level?: CustomLevel) {
    const points = level?.prefabs.find(
      (p) => p.kind === "brake-lever" && p.name === "Canyon points",
    );
    const wings = level?.prefabs.find(
      (p) => p.kind === "wings" && p.name === "Cliff wings",
    );
    const end = level?.checkpoints.at(-1);
    if (!end || (!points && !wings)) return;
    return new Chase(
      !!points,
      new Vector3(end.x, end.y ?? 2, end.z),
      (wings?.z ?? 0) + 42,
    );
  }
  gap: number;
  private lastZ?: number;
  private grace = 1.25;
  elapsed = 0;
  flight = -1;
  movie = -1;
  lead: number;
  x = 0;
  height = 0;
  constructor(
    readonly rail: boolean,
    readonly goal: Vector3,
    readonly cliff: number,
  ) {
    this.gap = this.maxGap;
    this.lead = -this.gap;
  }
  get maxGap() {
    return this.rail ? 19 : 13;
  }
  reset(s: Simulation) {
    this.lastZ = undefined;
    this.gap = this.maxGap;
    this.lead = s.body.translation().z - this.gap;
    this.x = s.body.translation().x;
    this.grace = 2;
    this.flight = this.movie = -1;
    this.elapsed = s.journey.time;
    if (!this.rail && s.trackRun) {
      s.trackRun.wings = false;
      s.trackRun.wingsAt = null;
    }
  }
  get escaping() {
    return this.movie >= 0;
  }
  get eruptionZ() {
    return this.goal.z - 39;
  }
  before(s: Simulation) {
    const run = s.trackRun!;
    const p = s.body.translation(),
      v = s.body.linvel();
    if (run.checkpoint === run.track.checkpoints.length && !this.escaping) {
      this.movie = 0;
      s.previousPosition.copy(p);
      s.previousRotation.copy(s.body.rotation());
      if (this.rail) {
        const switchRig = s.journey.rigs.find(
          (r) => r.p.name === "Canyon points",
        );
        if (switchRig)
          switchRig.started = Math.min(s.journey.time, switchRig.started);
        s.journey.cue++;
      }
    }
    if (this.escaping) {
      this.movie += DT;
      if (this.rail)
        for (const r of s.journey.rigs)
          if (r.p.name === "Canyon points") r.pose(s.journey.time + this.movie);
      if (this.movie >= (this.rail ? 7.3 : 5.8)) run.status = "completed";
      return true;
    }
    this.elapsed += DT;
    this.grace -= DT;
    const advance = this.lastZ === undefined ? 0 : p.z - this.lastZ;
    this.lastZ = p.z;
    // Use forward travel, never wheel speed. A portal relocates the pack at its current gap.
    if (this.grace <= 0 && Math.abs(advance) < 5) {
      const speed = advance / DT;
      const gain =
        speed < 40 / 3.6 ? Math.min(0, speed) - 10 / 3.6 : speed * 0.08;
      this.gap = Math.min(this.maxGap, this.gap + gain * DT);
    }
    this.lead = p.z - this.gap;
    this.x += clamp(p.x - this.x, 12) * DT * 3;
    this.height = p.y;
    if (!this.rail && p.z >= this.cliff && this.flight < 0) {
      if (!run.wings) {
        s.applyHazardDamage("lost-at-the-cliff", 1);
        return false;
      }
      this.flight = 0;
    }
    if (this.flight >= 0) this.flight += DT;
    if (this.gap < 4 && this.grace <= 0) {
      s.applyHazardDamage(
        this.rail
          ? "runaway-express"
          : this.flight < 0
            ? "velociraptors"
            : "pterodactyls",
        1,
      );
      return false;
    }
    // Full control through the obstacles. The apron guides even an outside
    // approach onto the points plate, or into the escape vortex in flight.
    const end = this.goal.z - p.z;
    if (run.checkpoint === run.track.checkpoints.length - 1 && end <= 105) {
      const air = !this.rail;
      if (
        end < 0 ||
        (air &&
          (!run.wings ||
            Math.abs(p.y - this.goal.y) > 42 ||
            Math.abs(p.x) > 47))
      ) {
        s.applyHazardDamage(air ? "missed-portal" : "buffers", 1);
        return false;
      }
      const k = Math.max(0, v.z) / Math.max(4, end - 12);
      s.body.setLinvel(
        {
          x: clamp(-p.x * k, 18),
          y: air ? clamp((this.goal.y - p.y) * k, 18) : v.y,
          z: v.z,
        },
        true,
      );
    }
    return false;
  }
  // The front axle travels through the points, then leaves the broken spur
  // tangent to the last rail. Gravity pulls the engine down to the scree.
  engine(t: number) {
    const d = -39 + (25 - this.gap) * (1 - ease(t / 1.8)) + 34 * t;
    const u = Math.max(0, Math.min(1, (d + 31) / 68));
    const slide = 44 * u * u,
      side = (u * 44) / 34;
    const air = Math.max(0, d - 37) / 34;
    return {
      position: new Vector3(
        slide + air * 27,
        3.85 - 10.45 * air * air,
        this.goal.z + Math.min(37, d) + air * 21,
      ),
      yaw: Math.atan(side),
      pitch: Math.atan(air * 0.72),
      roll: -0.22 * air,
    };
  }
  camera(cam: Camera, car: Vector3) {
    const t = this.movie;
    if (t < 0) {
      const air = ease(this.flight / 2);
      // Swing out as the pack goes over the lip, then follow the flock.
      const leap =
        ease(this.flight / 0.94) * (1 - ease((this.flight - 1.85) / 1.45));
      cam.position.set(
        car.x * 0.65 + (this.rail ? 14 : 4 + leap * 33),
        car.y + (this.rail ? 19 : 14 - air * 4 + leap * 6),
        car.z - (this.rail ? 44 : 37 - leap * 17),
      );
      cam.lookAt(
        car.x,
        car.y + 1 - leap * 8,
        car.z + (this.rail ? 3 : 4 - leap * 21),
      );
      return;
    }
    if (this.rail) {
      const k = this.engine(Math.min(t, DROP_TIME)).position;
      if (t < 1.55) {
        cam.position.set(-18, 10, this.goal.z + 14);
        cam.lookAt(4, 2, this.goal.z - 13 + 10 * t);
      } else {
        const out = ease((t - 2.35) / 2.72);
        cam.position.set(
          63 + out * 90,
          -24 + out * 36,
          this.goal.z + 66 + out * 112,
        );
        cam.lookAt(k.x, k.y - 2 + out * 13, k.z);
      }
    } else {
      const wide = ease((t - 0.34) / 2.65);
      cam.position.set(
        18 + wide * 61,
        this.goal.y + 7 + wide * 19,
        this.goal.z + 16 - wide * 19,
      );
      cam.lookAt(0, this.goal.y - wide * 13, this.goal.z - 6 - wide * 34);
    }
  }
}
