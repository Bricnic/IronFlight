import { Vector3 } from "three";
import type { RigidBody } from "@dimforge/rapier3d-compat";
import { DT } from "../clock";
import { touches } from "../contacts";
import type { CustomLevel } from "../custom-level";
import { vehicleLength } from "../damage";
import { GHOST_DRAIN, GHOST_RADIUS } from "../ghosts";
import { detonate } from "../mine-hazards";
import type { Simulation } from "../simulation";
import { PaperRoute } from "./paper-route";

export const paintings = [
  "plane",
  "tortoise",
  "hare",
  "ghost",
  "bomb",
  "gift",
] as const;
export type Painting = (typeof paintings)[number];
export const DRAW_TIME = 1.45;
const { min, max, cos, sin, abs, PI } = Math;
const ease = (x: number) => {
  const t = max(0, min(1, x));
  return t * t * (3 - 2 * t);
};
type Section = {
  start: number;
  end: number;
  side: number;
  name: string;
  paired: boolean;
};
export type Splash = { point: Vector3; age: number; size: number };
export class Drawing {
  age = -DRAW_TIME;
  readonly point: Vector3;
  readonly origin: Vector3;
  readonly velocity = new Vector3();
  yaw: number;
  pitch: number;
  rise = 0;
  action = 0;
  damage = 0;
  hit = false;
  constructor(
    readonly kind: Painting,
    readonly at: number,
    readonly lane: number,
    readonly frame: ReturnType<PaperRoute["frame"]>,
    readonly zone: Section,
  ) {
    this.point = frame.point.clone();
    this.origin = this.point.clone();
    this.yaw = frame.yaw;
    this.pitch = frame.pitch;
  }
  get progress() {
    return this.age + DRAW_TIME;
  }
}
export class Brush {
  age = 0;
  readonly tip = new Vector3();
  readonly from = new Vector3();
  yaw = 0;
  departing = 0;
  drawing?: Drawing;
  constructor(
    readonly zone: Section,
    public next: number,
    at: Vector3,
  ) {
    this.from.copy(at);
    this.tip.copy(at);
  }
}
export type Slick = {
  point: Vector3;
  pitch: number;
  yaw: number;
  age: number;
  at: number;
  lane: number;
};
export class Ink {
  static from(level?: CustomLevel) {
    if (!level?.prefabs.some((p) => p.kind === "paintbrush-start")) return;
    const ink = new Ink(level);
    if (ink.zones.length) return ink;
  }
  readonly route: PaperRoute;
  readonly zones: Section[] = [];
  readonly stolen = new WeakMap<RigidBody, { thief: Drawing; at: number }>();
  readonly brushes: Brush[] = [];
  readonly drawings: Drawing[] = [];
  readonly splashes: Splash[] = [];
  readonly slicks: Slick[] = [];
  private readonly clearance: Vector3[] = [];
  private last?: Vector3;
  progress = 0;
  time = 0;
  stained = 0;
  random = () => Math.random();
  constructor(level: CustomLevel) {
    const route = (this.route = new PaperRoute(level));
    if (!route.segments.length) return;
    for (const p of level.prefabs) {
      if (p.kind !== "paintbrush-start") continue;
      const end = level.prefabs.find(
        (q) =>
          q.kind === "paintbrush-end" && (q.name || q.id) === p.motion?.target,
      );
      if (!end) continue;
      const start = route.project(p),
        finish = route.project(end);
      if (finish <= start) continue;
      const twin = this.zones.find(
        (z) => abs(z.start - start) < 0.5 && abs(z.end - finish) < 0.5,
      );
      if (twin) twin.paired = true;
      this.zones.push({
        name: p.name || p.id,
        start,
        end: finish,
        side: twin ? -1 : 1,
        paired: !!twin,
      });
    }
    for (const p of [
      ...level.checkpoints,
      ...level.prefabs.filter((p) => !p.kind.startsWith("paintbrush-")),
    ]) {
      this.clearance.push(new Vector3(p.x, p.y ?? 0, p.z));
    }
  }
  reset() {
    this.brushes.length = this.splashes.length = this.slicks.length = 0;
    this.stained = 0;
    this.last = undefined;
    // Ink bombs stay on the road until struck, even across a respawn.
    for (let i = this.drawings.length - 1; i >= 0; i--) {
      const a = this.drawings[i];
      if (a.kind !== "bomb" || a.age < 0) this.drawings.splice(i, 1);
    }
  }
  private burst(point: Vector3, size = 1) {
    this.splashes.push({ point: point.clone(), age: 0, size });
  }
  private paint(brush: Brush, car: Vector3) {
    const zone = brush.zone;
    const kind = paintings[Math.floor(this.random() * paintings.length)];
    const sign = zone.paired ? zone.side : this.random() < 0.5 ? 1 : -1;
    const offset =
      kind === "tortoise" ? 11 : kind === "ghost" ? 3 : 6 + this.random() * 3;
    // A 31 m/s truck still has time to react after the drawing unfolds.
    // Try nearby patches of paper around pickups, narrow folds and presses.
    for (const delta of [72, 82, 62, 90, 54]) {
      const at = this.progress + delta;
      if (at > zone.end - 5) continue;
      const lane =
        sign * min(offset, max(0, this.route.frame(at).width / 2 - 3));
      const frame = this.route.frame(at, lane);
      const p = frame.point;
      if (
        frame.bridge ||
        p.distanceTo(car) < 46 ||
        this.clearance.some((q) => p.distanceToSquared(q) < 49) ||
        this.drawings.some((d) => p.distanceToSquared(d.point) < 64)
      )
        continue;
      const a = new Drawing(kind, at, lane, frame, zone);
      brush.drawing = a;
      this.drawings.push(a);
      return;
    }
  }
  private moveBrush(b: Brush, car: Vector3, lead: number) {
    b.age += DT;
    const { point, yaw } = this.route.frame(
      this.progress + lead,
      b.zone.side * 6,
    );
    point.y += 10 + sin(this.time * 3 + b.zone.side);
    b.yaw = yaw;
    if (b.departing) {
      b.departing += DT;
      b.tip.copy(b.from);
      b.tip.y += b.departing * 28;
      b.tip.x += sin(yaw + b.zone.side * 0.45) * b.departing * 82;
      b.tip.z += cos(yaw + b.zone.side * 0.45) * b.departing * 82;
      return;
    }
    if (b.age >= b.next) {
      this.paint(b, car);
      b.next = b.age + 3 + 2 * this.random();
    }
    const enter = ease(b.age / 1.25);
    b.tip.lerpVectors(b.from, point, enter);
    b.tip.y += sin(enter * PI) * 10;
    const a = b.drawing;
    if (!a) return;
    const t = a.progress;
    const stroke = max(0, min(1, (t - 0.28) / 0.65));
    const x = (stroke - 0.5) * 8,
      z = sin(stroke * PI * 5) * 1.6;
    const target = a.origin.clone();
    target.x += cos(a.frame.yaw) * x + sin(a.frame.yaw) * z;
    target.z += cos(a.frame.yaw) * z - sin(a.frame.yaw) * x;
    target.y += 0.13 - z * Math.tan(a.frame.pitch);
    b.tip.lerp(target, ease(t / 0.28) * (1 - ease((t - 0.93) / 0.55)));
    if (t >= 1.48) b.drawing = undefined;
  }
  step(s: Simulation) {
    if (
      s.status !== "driving" ||
      s.trackRun?.awaitingRespawn ||
      s.trackRun?.status !== "running" ||
      s.sinking
    )
      return;
    const car = new Vector3().copy(s.body.translation());
    if (this.last && car.distanceToSquared(this.last) > 100 ** 2) this.reset();
    this.last = car;
    this.progress = this.route.project(car);
    this.time += DT;
    this.stained = max(0, this.stained - DT);
    for (const zone of this.zones) {
      const active = this.progress >= zone.start && this.progress < zone.end;
      const b = this.brushes.find((v) => v.zone === zone && !v.departing);
      if (active && !b) {
        const behind = this.route.frame(this.progress - 19, zone.side * 10);
        behind.point.y += 7;
        this.brushes.push(new Brush(zone, 3 + 2 * this.random(), behind.point));
      } else if (!active && b) {
        b.departing = DT;
        b.from.copy(b.tip);
      }
    }
    if (this.brushes.length) {
      const lead = 20 * vehicleLength(s.partDefs);
      for (let i = this.brushes.length - 1; i >= 0; i--) {
        const b = this.brushes[i];
        this.moveBrush(b, car, lead);
        if (b.departing >= 1.7) this.brushes.splice(i, 1);
      }
    }
    for (let i = this.splashes.length - 1; i >= 0; i--)
      if ((this.splashes[i].age += DT) > 0.85) this.splashes.splice(i, 1);
    for (let i = this.slicks.length - 1; i >= 0; i--) {
      const puddle = this.slicks[i];
      puddle.age += DT;
      if (car.distanceToSquared(puddle.point) < 5.7 ** 2) this.stained = 2;
      else if (puddle.age > 10) this.slicks.splice(i, 1);
    }
    for (let i = this.drawings.length - 1; i >= 0; i--) {
      const a = this.drawings[i];
      a.age += DT;
      if (a.age < -1e-8) continue;
      if (a.age < 0) a.age = 0;
      if (a.age < DT) this.burst(a.point, 1.15);
      if (this.act(a, s, car)) this.drawings.splice(i, 1);
      if (s.status !== "driving") break;
    }
  }
  private act(a: Drawing, s: Simulation, car: Vector3) {
    const { age: t, point: p, kind } = a;
    const side = Math.sign(a.lane) || 1;
    const close = (radius: number) =>
      Math.hypot(car.x - p.x, car.z - p.z) < radius &&
      abs(car.y - p.y - 1.8) < 3.2;
    // Keep the bookends of a section quiet. Already painted bombs are
    // stationary and remain available if the driver returns.
    if (
      kind !== "bomb" &&
      a.zone.paired &&
      (this.progress >= a.zone.end || this.progress < a.zone.start)
    ) {
      this.burst(p);
      return true;
    }
    switch (kind) {
      case "bomb":
        if (
          close(6) &&
          touches(
            {
              kind: "tnt-pile",
              id: "ink-bomb",
              x: p.x,
              y: p.y,
              z: p.z,
              yaw: a.yaw,
              angle: a.pitch,
            },
            car,
            true,
          )
        ) {
          detonate(s, "ink-bomb");
          this.burst(p, 2.7);
          return true;
        }
        break;
      case "plane": {
        if (t + 1e-8 < 0.5) break;
        if (!a.action) {
          const v = s.body.linvel();
          // The future position is locked at launch. A change of course dodges it.
          a.velocity
            .set(car.x + v.x * 3, car.y - 1.5, car.z + v.z * 3)
            .sub(p)
            .divideScalar(3);
          a.yaw = Math.atan2(a.velocity.x, a.velocity.z);
          a.pitch = 0;
          a.action = 1;
        }
        const flight = t - 0.5;
        p.addScaledVector(a.velocity, DT);
        const rise =
          flight <= 3
            ? sin((PI * flight) / 3) * 3.5
            : min(1, (flight - 3) / 2) * 9;
        p.y += rise - a.rise;
        a.rise = rise;
        if (flight > 6) {
          a.pitch = ease((flight - 6) / 0.45) * 1.5;
          p.y -= (flight - 6) * 55 * DT;
        }
        if (!a.hit && close(3.1)) {
          s.applyHazardDamage("ink-plane", 0.08);
          a.hit = true;
          this.burst(p, 0.65);
        }
        if (flight >= 6.72) {
          this.burst(p);
          return true;
        }
        break;
      }
      case "tortoise": {
        const across = max(0, min(12, a.frame.width / 2 - 2));
        const x = a.lane - ((a.lane + side * across) * t) / 6;
        p.copy(this.route.frame(a.at + sin(t * 1.9) * 0.7, x).point);
        a.yaw = a.frame.yaw - (side * PI) / 2 + sin(t * 1.9) * 0.2;
        if (!a.hit && close(3.45)) {
          const v = s.body.linvel();
          s.body.setLinvel(
            {
              x: v.x * 0.73 - 4 * side * cos(a.frame.yaw),
              y: max(2, v.y),
              z: v.z * 0.73 + 4 * side * sin(a.frame.yaw),
            },
            true,
          );
          s.applyHazardDamage("ink-tortoise", 0.05);
          a.hit = true;
        }
        if (t >= 6) {
          this.burst(p);
          return true;
        }
        break;
      }
      case "hare": {
        const sprint = ease(t / 1.3),
          leap = ease((t - 4) / 1);
        const road = this.route.frame(this.progress);
        const lateral =
          (car.x - road.point.x) * cos(road.yaw) -
          (car.z - road.point.z) * sin(road.yaw);
        const beside = max(
          -road.width / 2 + 2,
          min(road.width / 2 - 2, lateral + side * 7),
        );
        let landing = this.progress + 42;
        while (landing > this.progress + 16 && this.route.frame(landing).bridge)
          landing -= 2;
        const at =
          a.at * (1 - sprint) +
          ((this.progress + 6) * (1 - leap) + landing * leap) * sprint;
        const lane =
          a.lane * (1 - sprint) + sprint * (beside * (1 - leap) + side * leap);
        const frame = this.route.frame(at, lane);
        p.copy(frame.point);
        p.y += abs(sin(PI * 3 * t)) * 1.9 * (1 - leap) + sin(leap * PI) * 7;
        a.yaw = frame.yaw;
        a.pitch = frame.pitch;
        if (close(2.5) && !a.hit) {
          a.hit = true;
          s.applyHazardDamage("ink-hare", 0.03);
        }
        if (t >= 5) {
          this.burst(p, 1.65);
          if (
            !frame.bridge &&
            at < a.zone.end &&
            !this.slicks.some((spot) => abs(spot.at - at) < 25)
          )
            this.slicks.push({
              point: frame.point,
              pitch: frame.pitch,
              yaw: a.yaw,
              age: 0,
              at,
              lane,
            });
          return true;
        }
        break;
      }
      case "ghost": {
        if (a.action > 0) {
          a.action += DT;
          return a.action >= 0.42;
        }
        const target = car.clone();
        target.y += 0.2;
        if (s.ghostsEnabled) {
          p.lerp(
            target,
            min(
              1,
              (DT * 2 * s.ghosts.speed) / max(0.001, p.distanceTo(target)),
            ),
          );
          a.yaw = Math.atan2(car.x - p.x, car.z - p.z);
          if (
            Math.hypot(car.x - p.x, car.y - p.y - 2, car.z - p.z) < GHOST_RADIUS
          ) {
            const before = s.integrity;
            const drain = min(0.2 - a.damage, GHOST_DRAIN * DT);
            for (const def of s.partDefs) s.damage(def.id, def.hp * drain);
            a.damage += before - s.integrity;
          }
        }
        if (t >= 8 || a.damage >= 0.2 - 1e-9) a.action = DT;
        break;
      }
      case "gift": {
        if (a.action === 0 && !close(19)) break;
        a.action += DT;
        if (!a.hit && a.action < 6) {
          a.yaw = Math.atan2(car.x - p.x, car.z - p.z);
          const target = car.clone();
          target.y -= 1.9;
          const speed = 22 * ease(a.action / 0.42);
          p.lerp(
            target,
            min(1, (DT * speed) / max(0.01, p.distanceTo(target))),
          );
          if (close(2.9)) {
            const part = s.breakRandomPart("ink-decoy");
            if (part && s.status === "driving") {
              part.setEnabled(false);
              this.stolen.set(part, { thief: a, at: this.time });
            }
            a.hit = true;
            this.burst(p, 0.65);
            a.action = 6;
          }
        } else {
          a.yaw = a.frame.yaw + side * 1.1;
          p.x += sin(a.yaw) * DT * 27;
          p.z += cos(a.yaw) * DT * 27;
          if (a.action > 7) {
            this.burst(p);
            return true;
          }
        }
        break;
      }
    }
    return false;
  }
}
