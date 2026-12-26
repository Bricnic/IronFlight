import { Vector3, type Camera } from "three";
import type { Simulation } from "../simulation";
import type { CustomLevel } from "../custom-level";
import { MS_TO_GAME_MPH } from "../vehicles";
import { DT } from "../clock";
import { ease } from "./chase";
import { exhibit } from "./expeditions";
import { PaperRoute } from "./paper-route";
import type { Rig } from "./rig";

export const HORNET_SPEED = 70 / MS_TO_GAME_MPH;
export const STING = 1.25;
export const FEED = 0.86;
export const SNAP = FEED + 1;

export class Hornets {
  static from(level: CustomLevel | undefined, rigs: Rig[]) {
    const trap = rigs.find(
      (r) =>
        (r.p.kind === "snap-bloom" && r.p.name === "Queen of the Marsh") ||
        (r.p.name === "Finale" && exhibit(r.p.kind)?.index === 0),
    );
    if (level && trap) {
      const route = new PaperRoute(level);
      if (route.segments.length) return new Hornets(route, trap, level.spawn);
    }
  }
  get stage() {
    return exhibit(this.trap.p.kind)?.stage;
  }
  get duration() {
    return this.stage?.acid ? 2.6 : STING;
  }
  // The stream strikes at 38% of the shot. The coating keeps eating through
  // the truck for another second after the dragon closes its jaws.
  get corrosion() {
    return this.stage?.acid
      ? Math.min(1, Math.max(0, (this.sting / this.duration - 0.38) / 0.62))
      : 0;
  }
  rear = 2.8;
  private readonly finishAt: number;
  private readonly player = new Vector3();
  private readonly facing = new Vector3();
  lead = 0;
  gap = 0;
  side = 0;
  time = 0;
  sting = -1;
  release = Infinity;
  jump = -1;
  feast = -1;
  private launchHeight = 0;
  private launched = false;
  private readonly yaw: number;
  private cameraYaw = 0;
  private previousYaw = 0;

  constructor(
    readonly route: PaperRoute,
    readonly trap: Rig,
    start: CustomLevel["spawn"],
  ) {
    this.yaw = trap.p.yaw ?? 0;
    this.finishAt = route.project(trap.origin);
    this.reset(start);
  }
  reset(p: { x: number; y?: number; z: number }) {
    this.launched = false;
    this.jump = this.feast = this.sting = -1;
    this.release = Infinity;
    this.side = this.time = 0;
    this.gap = 2 * HORNET_SPEED;
    this.relocate(p);
  }
  relocate(p: { x: number; y?: number; z: number }) {
    const at = this.route.project(p);
    this.lead = at - this.gap;
    this.cameraYaw = this.previousYaw = this.route.frame(at).yaw;
  }

  // Update on the physics clock. Ignore pitch and roll, and turn the short
  // way through +/- pi. Limit the orbit during spins and hard impacts.
  private follow(s: Simulation) {
    this.previousYaw = this.cameraYaw;
    const q = s.body.rotation();
    const x = 2 * (q.x * q.z + q.w * q.y);
    const z = 1 - 2 * (q.x * q.x + q.y * q.y);
    if (x * x + z * z < 0.09) return;
    const delta = Math.atan2(x, z) - this.cameraYaw;
    const step =
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-5 * DT));
    this.cameraYaw += Math.max(-2 * DT, Math.min(2 * DT, step));
  }
  get head() {
    const { point } = this.route.frame(this.lead, this.side);
    point.y += 4.2;
    return point;
  }
  private freeze(s: Simulation) {
    s.previousPosition.copy(s.body.translation());
    s.previousRotation.copy(s.body.rotation());
    return null;
  }

  // A null result advances only the cinematic clock, like a portal trip.
  before(s: Simulation) {
    const run = s.trackRun!,
      p = s.body.translation(),
      v = s.body.linvel();
    const at = this.route.project(p);
    this.time += DT;
    if (this.sting >= 0) {
      const last = this.corrosion;
      this.sting += DT;
      if (this.corrosion > last && this.sting < this.duration) {
        s.applyHazardDamage(
          "dragon-acid",
          (this.corrosion - last) * 1.8 * s.integrity,
        );
      }
      if (this.stage?.lift) {
        const height = this.stage.lift(Math.min(1, this.sting / STING));
        s.body.setTranslation(
          { x: p.x, y: this.launchHeight + height, z: p.z },
          true,
        );
      }
      if (this.sting >= this.duration) {
        this.release = s.time;
        s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        s.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        s.applyHazardDamage(this.stage?.id ?? "hornets", 1);
        // Fold the running gear outwards as the body drops onto the deck.
        for (const [id, part] of s.parts)
          if (part.body) {
            const wheel = id.startsWith("wheel");
            const offset = new Vector3().copy(part.body.translation()).sub(p);
            part.body.setLinvel(
              {
                x: offset.x * (wheel ? 2 : 0.32),
                y: wheel ? 0 : -3,
                z: offset.z * 0.45,
              },
              true,
            );
          }
        return {};
      }
      return this.freeze(s);
    }
    if (this.feast >= 0) {
      this.feast += DT;
      if (this.stage) {
        if (this.feast >= 3.65) run.status = "completed";
        return this.freeze(s);
      }
      this.trap.pose(s.journey.time + this.feast);
      if (this.feast >= SNAP + 1.48) run.status = "completed";
      return this.freeze(s);
    }
    if (s.sinking) return;
    this.follow(s);
    const stage = this.stage;
    if (stage?.direct && Math.abs(at - this.finishAt) < 92) {
      const q = this.player
        .copy(p)
        .sub(this.trap.origin)
        .applyQuaternion(this.trap.basis.clone().invert());
      // The entire striped deck is lethal, even between or above moving jaws.
      // Project the live truck footprint onto the trap axes when approaching
      // obliquely, so clipping a rail with a wheel also counts.
      if (Math.abs(q.z) < 16 && Math.abs(q.x) < 18 && q.y > -1) {
        const dir = this.facing
          .set(0, 0, 1)
          .applyQuaternion(s.body.rotation())
          .applyQuaternion(this.trap.basis.clone().invert());
        const fx = Math.abs(dir.x),
          fz = Math.abs(dir.z);
        let width = 0,
          length = 0;
        for (const part of s.partDefs) {
          width = Math.max(width, Math.abs(part.pos[0]) + part.size[0] / 2);
          length = Math.max(length, Math.abs(part.pos[2]) + part.size[2] / 2);
        }
        if (
          Math.abs(q.x) < 7 + width * fz + length * fx &&
          Math.abs(q.z) < 5.8 + width * fx + length * fz
        ) {
          s.applyHazardDamage(stage.id + "-finale", 1);
          return {};
        }
      }
    }
    if (stage && run.checkpoint === run.track.checkpoints.length) {
      this.feast = 0;
      return this.freeze(s);
    }
    if (!this.stage && run.checkpoint >= run.track.checkpoints.length - 1) {
      const q = new Vector3()
        .copy(p)
        .sub(this.trap.origin)
        .applyQuaternion(this.trap.basis.clone().invert());
      if (q.z > -16 && q.z < -9 && Math.abs(q.x) < 17 && q.y > 8 && v.y > 0)
        this.launched = true;
      if (q.z > -10 && q.z < 13 && q.y < 5 && Math.abs(q.x) < 17) {
        s.applyHazardDamage("venus-flytrap", 1);
        return {};
      }
      if (this.launched && q.z >= 0 && q.y > 7 && this.jump < 0) this.jump = 0;
      if (this.jump >= 0) {
        this.jump += DT;
        const landed =
          [0, 1, 2, 3].filter((i) => s.vehicle.wheelIsInContact(i)).length >= 2;
        if (
          landed &&
          q.z > 14 &&
          run.checkpoint === run.track.checkpoints.length
        ) {
          this.feast = 0;
          this.trap.started = s.journey.time + SNAP;
          return this.freeze(s);
        }
        // Coast through the real ballistic arc. A fall is still a fall.
        if (q.z > 14 && q.y < 1) return;
        return { throttle: 1, steer: 0 };
      }
    }
    // Project along the curved deck, not the world Z axis. The front edge
    // advances even while the driver reverses or waits at the start.
    this.lead += HORNET_SPEED * DT;
    this.gap = at - this.lead;
    if (this.gap > 13 && Math.hypot(v.x, v.z) >= HORNET_SPEED) {
      this.lead += Math.min(this.gap - 13, Math.max(0, this.gap - 13) * 2 * DT);
      this.gap = at - this.lead;
    }
    const frame = this.route.frame(at);
    const x =
      (p.x - frame.point.x) * Math.cos(frame.yaw) -
      (p.z - frame.point.z) * Math.sin(frame.yaw);
    this.side += (x - this.side) * Math.min(1, DT * 6);
    if (stage?.direct && run.checkpoint === run.track.checkpoints.length - 1) {
      // The pursuer commits to the center instead of following the outside
      // dodge. Keep it upstream until the car actually clears the finish.
      const commit = ease((at - this.finishAt + 50) / 38);
      this.side *= 1 - commit;
      this.lead = Math.min(this.lead, this.finishAt - 13);
      this.gap = at - this.lead;
    }
    if (this.gap <= (stage?.range ?? 0.01) && p.y > frame.point.y - 1) {
      const v = this.facing.set(0, 0, 1).applyQuaternion(s.body.rotation());
      const forward = v.z * Math.cos(frame.yaw) + v.x * Math.sin(frame.yaw);
      const side = v.x * Math.cos(frame.yaw) - v.z * Math.sin(frame.yaw);
      this.rear = Math.max(
        ...s.partDefs.map(
          (part) =>
            -part.pos[2] * forward +
            part.pos[0] * side +
            (part.size[2] * Math.abs(forward) + part.size[0] * Math.abs(side)) /
              2,
        ),
      );
      this.launchHeight = p.y;
      this.sting = 0;
      return this.freeze(s);
    }
  }
  camera(cam: Camera, car: Vector3, alpha = 1) {
    const axis = new Vector3(0, 1, 0);
    if (this.stage && this.feast >= 0) {
      const f = ease(this.feast / 3.65);
      cam.position
        .set(15 - 22 * f, 7 + 8 * f, 21 + 6 * f)
        .applyAxisAngle(axis, this.yaw + (this.stage.finaleAngle ?? 0))
        .add(this.trap.origin);
      cam.lookAt(this.trap.origin.clone().add(new Vector3(0, 5 + 1.6 * f, 0)));
      return;
    }
    const t = this.sting;
    if (t >= 0) {
      if (this.stage?.direct) {
        const range = this.stage.range ?? 9;
        const turn = ease(t / this.duration);
        const yaw = this.route.frame(this.lead).yaw;
        cam.position
          .set(13 + range * 0.57, 6 + 3 * turn, 8 - 15 * turn)
          .applyAxisAngle(axis, yaw)
          .add(car);
        cam.lookAt(
          new Vector3(0, 1.45, -range * 0.47)
            .applyAxisAngle(axis, yaw)
            .add(car),
        );
        return;
      }
      const arc = 0.38 + 0.83 * ease(t / STING);
      cam.position
        .set(Math.sin(arc) * 14, 7 + 2 * ease(t), -Math.cos(arc) * 14)
        .applyAxisAngle(axis, this.route.frame(this.lead).yaw)
        .add(car);
      cam.lookAt(car.x, car.y + 0.9, car.z);
      return;
    }
    if (this.jump >= 0) {
      const fly = ease(this.jump / 1.05);
      const turn = ease((this.feast + 0.05) / 1.18);
      const target = this.trap.origin.clone();
      target.y += 4 + 4 * ease((this.feast - SNAP) / 0.45);
      const eye = new Vector3(
        32 - 10 * turn,
        19 + 12 * turn,
        12 + 22 * fly - 12 * turn,
      )
        .applyAxisAngle(axis, this.yaw)
        .add(this.trap.origin);
      cam.position.copy(eye);
      cam.lookAt(target.lerp(car, (1 - turn) * 0.62));
      return;
    }
    // Keep the edge of the swarm visible behind the vehicle.
    const a = this.previousYaw + (this.cameraYaw - this.previousYaw) * alpha;
    cam.position
      .set(0, this.stage ? 21 : 14, this.stage ? -38 : -34)
      .applyAxisAngle(axis, a)
      .add(car);
    cam.lookAt(car.clone().add(new Vector3(0, 1, 6).applyAxisAngle(axis, a)));
  }
}
