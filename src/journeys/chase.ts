import { Vector3, type Camera } from "three";
import { DT } from "../clock";
import type { Simulation } from "../simulation";
import type { CustomLevel } from "../custom-level";
import { MS_TO_GAME_MPH } from "../vehicles";
import { Capture } from "./capture";
import { Storms } from "./storms";

const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
export function ease(u: number) {
  const t = clamp(Math.max(0, u), 1);
  return t * t * (3 - 2 * t);
}

export const DROP_TIME = 4.52;
export const ERUPTION = 0.94;
export const PURSUIT_SPEED = 75 / MS_TO_GAME_MPH;
export const HEAD_START = PURSUIT_SPEED * 1.5;
export const PORTAL_SCALE = 3;
export const ESCAPE_RADIUS = 10.32 * PORTAL_SCALE;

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
    if (!level || !end || (!points && !wings)) return;
    return new Chase(
      !!points,
      new Vector3(end.x, end.y ?? 2, end.z),
      (wings?.z ?? 0) + 42,
      level.solids.filter((s) => s.id.startsWith("forest-")),
    );
  }
  gap: number;
  private lastZ?: number;
  capture?: Capture;
  readonly storms?: Storms;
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
    banks: CustomLevel["solids"] = [],
  ) {
    this.gap = HEAD_START;
    this.lead = -this.gap;
    if (!rail) this.storms = new Storms(this);
    for (const side of [-1, 1]) {
      const strips = banks
        .filter((s) => s.x * side > 0)
        .sort((a, b) => a.z - b.z);
      for (const s of strips) {
        const from = s.z - s.d / 2,
          to = s.z + s.d / 2;
        const prev = this.verges.at(-1);
        if (prev && prev.side === side && from - prev.to < 0.5)
          prev.to = Math.max(prev.to, to);
        else this.verges.push({ side, from, to });
      }
    }
  }
  get maxGap() {
    return this.rail ? 19 : 13;
  }
  reset(s: Simulation) {
    this.lastZ = undefined;
    this.gap = HEAD_START;
    this.lead = s.body.translation().z - this.gap;
    this.x = s.body.translation().x;
    this.capture = undefined;
    this.storms?.reset();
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
  get finishRadius() {
    return this.rail ? undefined : ESCAPE_RADIUS;
  }
  get eruptionZ() {
    return this.goal.z - 39;
  }
  relocate(car: Vector3) {
    this.lastZ = car.z;
    this.lead = car.z - this.gap;
    this.x = car.x;
    this.height = car.y;
  }
  get portalHead() {
    return new Vector3(
      0,
      this.rail ? 3.85 : 2.77,
      this.lead - (this.rail ? 14 : 4),
    );
  }
  // Span contiguous grass, including the tiny gaps between adjacent slabs.
  private verges: { side: number; from: number; to: number }[] = [];
  verge(side: number, z: number) {
    const strip = this.verges.find(
      (b) => b.side === side && z >= b.from && z <= b.to,
    );
    return strip ? ease(Math.min(z - strip.from, strip.to - z) / 44) : 0;
  }
  private canReachTruck(s: Simulation) {
    if (s.sinking) return false;
    // Straddling a seam between the road and grass still counts as supported.
    let contacts = 0;
    for (let i = 0; i < 4; i++) {
      if (
        s.vehicle.wheelIsInContact(i) &&
        (s.vehicle.wheelContactNormal(i)?.y ?? 0) > 0.5
      )
        contacts++;
    }
    if (contacts >= 2) return true;
    // Keep overturned trucks in reach. Only check for nearby dry terrain
    // when the pack draws level, so a fall or drowning can finish normally.
    const center = new Vector3().copy(s.body.translation());
    const below = center.clone();
    below.y -= 4;
    return s.groundSeparates(center, below);
  }
  before(s: Simulation) {
    if (this.capture) return this.capture.step(s);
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
    const advance = this.lastZ === undefined ? 0 : p.z - this.lastZ;
    this.lastZ = p.z;
    // The nose advances at 75 displayed mph from the first tick. Only close
    // the starting cushion once the player reaches that speed. Above it,
    // allow the player to regain a little distance, as in the mine chase.
    const speed = advance / DT;
    const gain =
      speed < PURSUIT_SPEED
        ? speed - PURSUIT_SPEED
        : Math.min(
            speed - PURSUIT_SPEED,
            speed * 0.08,
            Math.max(-8, (this.maxGap - this.gap) / DT),
          );
    this.gap += gain * DT;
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
    if (this.flight >= 0) {
      this.flight += DT;
      this.storms?.step(s, p);
      if (s.status !== "driving") return false;
    }
    // Allow a centimetre for suspension settling on a parked car.
    if (this.gap <= 0.01) {
      if (!this.rail && this.flight < 0 && !this.canReachTruck(s)) return false;
      this.capture = new Capture(s, this.rail, this.flight >= 0);
      return true;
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
    if (this.capture) return this.capture.camera(cam);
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
