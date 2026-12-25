import { Euler, Quaternion, Vector3, type Camera } from "three";
import { DT } from "../clock";
import type { Simulation } from "../simulation";
import type { RigidBody } from "@dimforge/rapier3d-compat";

const { max, min, sin, cos } = Math;
function blend(t: number) {
  const k = max(0, min(1, t));
  return k * k * (3 - 2 * k);
}

const bites = [0.54, 1.09, 1.64, 2.19];
type Piece = {
  piece: RigidBody;
  from: Vector3;
  rotation: Quaternion;
  velocity: Vector3;
  at: number;
};

// Keep the race clock and world still, as during a portal trip. Detached parts
// remain real debris and resume their trajectories when the chassis breaks.
export class Capture {
  readonly origin = new Vector3();
  private rotation = new Quaternion();
  private loose: Piece[] = [];
  private bitten = 0;
  age = 0;
  release = Infinity;
  constructor(
    s: Simulation,
    readonly rail: boolean,
    readonly air: boolean,
  ) {
    this.origin.copy(s.body.translation());
    this.rotation.copy(s.body.rotation());
    s.previousPosition.copy(this.origin);
    s.previousRotation.copy(this.rotation);
  }
  get source() {
    return this.rail
      ? "runaway-express"
      : this.air
        ? "pterodactyls"
        : "velociraptors";
  }
  get impact() {
    return max(0, this.age - 0.52);
  }
  get side() {
    return this.origin.x > 0 ? -1 : 1;
  }
  get engine() {
    const p = this.origin;
    const lunge = blend(this.age / 0.52);
    return new Vector3(
      p.x * lunge,
      3.85 + max(0, p.y - 2) * lunge,
      p.z - 24 + 7.4 * lunge + 10 * this.impact,
    );
  }
  // Alternate lunges, lining the muzzle up with the panel just as it releases.
  attacker(index: number) {
    const side = index % 2 ? -1 : 1;
    const delta = this.age - bites[index];
    const bite = blend(1 - Math.abs(delta) / 0.38);
    const advance = blend(this.age / (bites[index] - 0.05));
    const offset = this.air ? 10 : 5;
    const pos = this.origin.clone();
    pos.x += side * (offset - (offset - 3.4) * bite);
    pos.z += -9 + advance * (7.5 - index * 0.8) + bite * index * 0.8;
    pos.y += this.air
      ? 4.8 - 3.9 * bite
      : 0.95 + 0.22 * sin(this.age * 12 + index);
    return {
      pos,
      yaw: -side * (0.54 + 0.51 * bite),
      pitch: (this.air ? 0.42 : 0.23) + (this.air ? -0.23 : 0.28) * bite,
    };
  }
  step(s: Simulation) {
    this.age += DT;
    const t = this.impact;
    const p = this.origin.clone(),
      spin = new Euler();
    if (this.rail) {
      p.z += 16 * t;
      p.x += this.side * 2 * t;
      p.y += 14 * t - 9 * t * t;
      spin.set(4 * t, 1.7 * t, 1.4 * t);
    } else {
      if (this.bitten < bites.length && this.age >= bites[this.bitten]) {
        const sign = this.bitten++ % 2 ? -1 : 1;
        if (
          [...s.parts].some(
            ([id, state]) => !id.startsWith("chassis") && state.health > 0,
          )
        ) {
          const part = s.breakRandomPart(this.source + "-part");
          if (part)
            this.loose.push({
              piece: part,
              from: new Vector3().copy(part.translation()),
              rotation: new Quaternion().copy(part.rotation()),
              velocity: new Vector3(sign * 7, 7 + this.bitten, 3 - this.bitten),
              at: this.age,
            });
        }
      }
      for (const { piece, from, rotation, velocity, at } of this.loose) {
        const dt = this.age - at;
        const atNow = from.clone().addScaledVector(velocity, dt);
        atNow.y -= 6 * dt * dt;
        if (!this.air) atNow.y = max(atNow.y, this.origin.y - 1.2);
        piece.setTranslation(atNow, true);
        piece.setRotation(
          rotation
            .clone()
            .multiply(
              new Quaternion().setFromEuler(new Euler(5 * dt, 2 * dt, dt * 4)),
            ),
          true,
        );
        piece.setLinvel(
          { x: velocity.x, y: velocity.y - 12 * dt, z: velocity.z },
          true,
        );
        piece.setAngvel({ x: 5, y: 2, z: 4 }, true);
      }
      spin.z = 0.21 * sin(this.age * 6) * min(1, this.age * 3);
      p.y += 0.27 * Math.abs(sin(this.age * 6));
    }
    s.body.setTranslation(p, true);
    s.body.setRotation(
      this.rotation.clone().multiply(new Quaternion().setFromEuler(spin)),
      true,
    );
    s.previousPosition.copy(p);
    s.previousRotation.copy(s.body.rotation());
    if (this.age < (this.rail ? 1.48 : 2.66)) return true;
    this.release = s.time;
    s.body.setLinvel(
      { x: 0, y: this.rail ? 4 : 0, z: this.rail ? 18 : 0 },
      true,
    );
    s.applyHazardDamage(this.source, 1);
    let i = 0;
    for (const state of s.parts.values())
      if (state.body) {
        const body = state.body;
        body.applyImpulse(
          new Vector3(
            7 * sin(9 * i),
            5 + (i % 6),
            7 * cos(9 * i),
          ).multiplyScalar(body.mass()),
          true,
        );
        body.setAngvel({ x: 3 + (i % 4), y: 2, z: i % 2 ? 5 : -5 }, true);
        i++;
      }
    return false;
  }
  camera(cam: Camera) {
    const p = this.origin;
    const t = this.impact;
    const arc = this.age * 0.58;
    cam.position.set(
      p.x + this.side * (this.rail ? 18 + t * 4 : 13 * cos(arc - 0.54)),
      p.y + (this.rail ? 5 + 6 * t : 5 + 2 * sin(arc)),
      p.z + (this.rail ? 9 + 9 * t : 13 * sin(arc + 0.26)),
    );
    cam.lookAt(
      p.x,
      p.y + (this.rail ? 5 * t : 0.6),
      p.z + (this.rail ? 14 * t - 2 : 0),
    );
  }
}
