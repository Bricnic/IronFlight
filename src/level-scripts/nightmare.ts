import { Euler, Quaternion, Vector3, type Camera } from "three";
import { DT } from "../clock";
import { customHurtbox, touches, type Triggers } from "../contacts";
import type { Input, Simulation } from "../simulation";
import type { CustomSolid } from "../custom-level";

const up = new Vector3(0, 1, 0);
const forward = (yaw: number) => new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Follow ordered road pieces, including the short unpaved jump intervals.
 * Only yaw and lateral movement are guided. The wheels, landings and motor
 * remain live and solid obstacles can hold the car in place. */
export class Nightmare {
  private roads: CustomSolid[];
  private index = 0;
  private distance = 26;
  private last?: Vector3;
  private lateral = 0;
  private turn = 0;
  yaw = 0;
  head = new Vector3();
  star = new Vector3();
  cinematic = -1;
  done = false;
  constructor(private scene: Triggers) {
    this.roads =
      scene.level?.solids.filter(
        (s) => s.kind === "road" || s.kind === "ramp",
      ) ?? [];
    this.yaw = this.roads[0]?.yaw ?? 0;
  }
  reset() {
    this.index = 0;
    this.last = undefined;
    this.distance = 26;
    this.lateral = 0;
  }
  relocate(car: Vector3, yaw: number) {
    // Reacquire the road on the next step without changing the pursuit gap.
    this.last = undefined;
    this.lateral = 0;
    this.yaw = yaw;
    this.head.copy(car).addScaledVector(forward(yaw), -this.distance);
    this.head.y -= 1.85;
  }
  drive(s: Simulation, input: Input): Input {
    if (this.frozen) return {};
    if (this.done || !this.roads.length || s.status !== "driving") return input;
    const car = new Vector3().copy(s.body.translation());
    if (!this.last) {
      // Reacquire the nearest lane on checkpoint respawn or editor play-here.
      let best = Infinity;
      for (const [i, r] of this.roads.entries()) {
        const f = forward(r.yaw ?? 0),
          dx = car.x - r.x,
          dz = car.z - r.z;
        const along = dx * f.x + dz * f.z;
        const err = Math.hypot(
          dx * f.z - dz * f.x,
          Math.max(0, Math.abs(along) - (r.d * Math.cos(r.angle ?? 0)) / 2),
          car.y - r.y + along * Math.tan(r.angle ?? 0) - 2.5,
        );
        if (err < best) {
          this.index = i;
          best = err;
        }
      }
      this.yaw = this.roads[this.index].yaw ?? 0;
    }
    let road = this.roads[this.index];
    while (this.index + 1 < this.roads.length) {
      const u = forward(road.yaw ?? 0);
      const remaining =
        (road.d * Math.cos(road.angle ?? 0)) / 2 -
        (car.x - road.x) * u.x -
        (car.z - road.z) * u.z;
      if (remaining > 0) break;
      road = this.roads[++this.index];
    }
    this.turn = wrap((road.yaw ?? 0) - this.yaw);
    this.yaw += this.turn * 0.18;
    const f = forward(this.yaw),
      left = new Vector3(f.z, 0, -f.x);
    const v = new Vector3().copy(s.body.linvel());
    const e = new Euler().setFromQuaternion(
      new Quaternion().copy(s.body.rotation()),
      "YXZ",
    );
    e.y = this.yaw;
    s.body.setRotation(new Quaternion().setFromEuler(e), true);
    const spin = s.body.angvel();
    s.body.setAngvel({ ...spin, y: 0 }, true);
    const min = 30 / 3.6;
    const speed = Math.max(min, v.dot(f));
    this.lateral += ((input.steer ?? 0) * 12 - this.lateral) * 0.1;
    const target = this.scene.prefab("Sunstone");
    if (target) {
      this.star.set(target.x, target.y ?? 2, target.z);
      // Guide the last stretch into the pickup even at full opposite strafe.
      // The normal pickup sweep still banks it and starts the cinematic.
      const delta = this.star.clone().sub(car);
      const ahead = delta.dot(f);
      if (
        ahead >= 0 &&
        ahead <= 60 &&
        Math.abs(delta.dot(left)) < 30 &&
        Math.abs(delta.y) < 15
      ) {
        this.lateral = Math.max(
          -16,
          Math.min(16, (delta.dot(left) * speed) / Math.max(8, ahead - 6)),
        );
      }
    }
    const next = f
      .clone()
      .multiplyScalar(speed)
      .addScaledVector(left, this.lateral);
    next.y = v.y;
    s.body.setLinvel(next, true);
    if (this.last) {
      const advance = car.clone().sub(this.last).dot(f);
      // Forward progress, not lateral strafing or a spinning wheel against
      // a wall, sets the pace. At speed the gap can reopen up to 26 units.
      const pace = advance / DT;
      const change = pace < 40 / 3.6 ? -10 / 3.6 : pace * 0.06;
      this.distance = Math.min(26, Math.max(1, this.distance + change * DT));
    }
    this.last = car;
    this.head.copy(car).addScaledVector(f, -this.distance);
    // Keep the shoulder camera and the creature inside the gallery on lateral dodges.
    const offset = (car.x - road.x) * left.x + (car.z - road.z) * left.z;
    this.head.addScaledVector(left, -offset * 0.68);
    this.head.y -= 1.85;
    if (target && s.trackRun) {
      // A late entry, jump or impact can bypass the normal pickup sphere.
      // Treat the Sunstone plane as a full-width pickup on the final approach.
      const delta = car.clone().sub(this.star);
      const past = delta.dot(f);
      if (
        past >= 0 &&
        past < 4 &&
        Math.abs(delta.dot(left)) <= 30 &&
        Math.abs(delta.y) <= 18
      )
        s.trackRun.stars.add(target.id);
      if (s.trackRun.stars.has(target.id)) {
        this.cinematic = 0;
        s.previousPosition.copy(car);
        s.previousRotation.copy(s.body.rotation());
        return {};
      }
    }
    const pursuer = this.scene.prefab("Pursuer");
    const caught =
      pursuer && customHurtbox(pursuer)
        ? touches(
            {
              ...pursuer,
              x: this.head.x,
              y: this.head.y,
              z: this.head.z,
              yaw: this.yaw,
            },
            car,
          )
        : this.distance <= 9;
    if (caught && pursuer?.enableHurtbox !== false) {
      s.applyHazardDamage("nightmare-centipede", 1);
      return {};
    }
    return { throttle: Math.max(0, input.throttle ?? 0) };
  }
  get frozen() {
    return this.cinematic >= 0 && !this.done;
  }
  advance() {
    this.cinematic += DT;
    if (this.cinematic >= 5.5) this.done = true;
  }
  get lightPosition() {
    return this.star
      .clone()
      .addScaledVector(up, Math.min(1, this.cinematic / 0.85) * 5);
  }
  camera(cam: Camera, car: Vector3) {
    const f = forward(this.yaw),
      side = new Vector3(f.z, 0, -f.x);
    if (!this.frozen) {
      cam.position
        .copy(this.head)
        .addScaledVector(f, -4)
        .addScaledVector(side, -5)
        .addScaledVector(up, 15.6);
      cam.lookAt(car.clone().addScaledVector(f, 12));
      return;
    }
    const t = this.cinematic,
      focus = this.lightPosition;
    const zoom = Math.min(1, t / 1.35),
      wide = Math.min(1, Math.max(0, (t - 2.55) / 0.68));
    const target = focus
      .clone()
      .lerp(
        this.head.clone().addScaledVector(up, 4),
        wide * Math.min(1, 0.4 + Math.max(0, t - 3.35) * 0.57),
      );
    const settle = Math.min(1, Math.max(0, (t - 3.35) / 1.1));
    const offset = side
      .multiplyScalar(-4 - wide * 11 + settle * 7)
      .addScaledVector(f, 16 - zoom * 11 + wide * 15 - settle * 8)
      .addScaledVector(up, 2 + wide * 4);
    cam.position.copy(target).add(offset);
    cam.lookAt(target);
  }
}
