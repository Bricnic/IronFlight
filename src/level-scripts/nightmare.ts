import { Euler, Quaternion, Vector3, type Camera } from "three";
import { DT } from "../clock";
import type { Triggers } from "../contacts";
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
    this.last = undefined;
    this.distance = 26;
    this.lateral = 0;
  }
  drive(s: Simulation, input: Input): Input {
    if (this.frozen) return {};
    if (this.done || !this.roads.length || s.status !== "driving") return input;
    const car = new Vector3().copy(s.body.translation());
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
      right = new Vector3(f.z, 0, -f.x);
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
    const next = f
      .clone()
      .multiplyScalar(speed)
      .addScaledVector(right, this.lateral);
    next.y = v.y;
    s.body.setLinvel(next, true);
    if (this.last) {
      const advance = car.clone().sub(this.last).dot(f);
      // Gain on the car when a rock wall, rubble or a crash costs it speed.
      this.distance = Math.min(
        26,
        this.distance + advance - Math.max(min * 0.96, speed * 0.94) * DT,
      );
      if (this.distance <= 4) s.applyHazardDamage("nightmare-centipede", 1);
    }
    this.last = car;
    this.head.copy(car).addScaledVector(f, -this.distance);
    this.head.y -= 1.85;
    const target = this.scene.prefab("Sunstone");
    if (target) {
      this.star.set(target.x, target.y ?? 2, target.z);
      if (s.trackRun?.stars.has(target.id)) {
        this.cinematic = 0;
        s.previousPosition.copy(car);
        s.previousRotation.copy(s.body.rotation());
      } else if (
        car.clone().sub(this.star).dot(f) > 6 &&
        car.distanceTo(this.star) < 25
      ) {
        // The star is the only way to break the pursuit.
        s.applyHazardDamage("nightmare-centipede", 1);
      }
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
        .addScaledVector(f, -8)
        .addScaledVector(side, 3)
        .addScaledVector(up, 12);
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
        wide * Math.min(1, 0.55 + Math.max(0, t - 3.6) * 0.38),
      );
    const offset = side
      .multiplyScalar(4 + wide * 9)
      .addScaledVector(f, 16 - zoom * 11 + wide * 10)
      .addScaledVector(up, 2 + wide * 4);
    cam.position.copy(target).add(offset);
    cam.lookAt(target);
  }
}
