import R from "@dimforge/rapier3d-compat";
import { Euler, Quaternion, Vector3 } from "three";
import { quarryStone } from "./quarry";
import { oreHull } from "./ore-cluster";
import { DT } from "./clock";
import type { Simulation } from "./simulation";
import { type CustomPrefab, type CustomLevel } from "./custom-level";
import { customHurtbox, touches } from "./contacts";
import { solidContainsXZ } from "./solid-clip";

// Shared by placed explosives and painted bombs. Launch before detaching
// parts so even a lethal blast carries the wreck.
export function detonate(s: Simulation, source: string, nitro=false, launch=true, damage=true) {
  if (launch) s.launchVehicle(nitro ? 6 : 3, damage && (nitro || s.integrity <= 0.5));
  if (damage) s.applyHazardDamage(source, nitro ? 1 : 0.5, nitro ? 0 : 2);
}

export type Burst = {
  x: number;
  y: number;
  z: number;
  at: number;
  yaw: number;
  kind: string;
};
type Bug = {
  source: CustomPrefab;
  position: Vector3;
  yaw: number;
  age: number;
  coast: number;
  dig: number;
};
export function moleRise(t: number, p: CustomPrefab) {
  return Math.max(0, Math.min(1, Math.sin(t * 2.8 + p.x) * 3));
}

export class MineHazards {
  readonly broken = new Set<string>();
  readonly bugs: Bug[] = [];
  bursts: Burst[] = [];
  private next = new Map<string, number>();
  private hazards: CustomPrefab[];
  private arches: { p: CustomPrefab; colliders: R.Collider[] }[] = [];
  constructor(world: R.World, private level?: CustomLevel) {
    let stones: ReturnType<typeof quarryStone>[] | undefined;
    for (const p of level?.prefabs ?? []) {
      if (p.enableHitbox === false || !["ore-cluster", "mine-arch", "mine-torch", "quarry-bluff"].includes(p.kind)) continue;
      const rotation = new Quaternion().setFromEuler(
        new Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
      );
      const scale = (p.scale ?? 1) * (p.resizeScale ?? 1);
      const place = (shape: R.ColliderDesc, x: number, y: number, z: number, local?: Euler) => {
        const at = new Vector3(x, y, z).multiplyScalar(scale).applyQuaternion(rotation);
        const q = local ? rotation.clone().multiply(new Quaternion().setFromEuler(local)) : rotation;
        return world.createCollider(shape.setTranslation(p.x + at.x, (p.y ?? 0) + at.y, p.z + at.z).setRotation(q));
      };
      const box = (x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) =>
        place(R.ColliderDesc.cuboid(w*scale/2, h*scale/2, d*scale/2), x, y, z, new Euler(0, 0, roll));
      if (p.kind === "ore-cluster") {
        place(R.ColliderDesc.convexHull(oreHull.map(v => v * scale))!, 0, 0, 0);
      } else if (p.kind === "mine-arch") {
        const colliders = [box(0, 17.2, 0, 30, 1.45, 1.6)];
        for (const side of [-1, 1]) {
          colliders.push(box(side * 14, 8, 0, 1.25, 18, 1.4));
          colliders.push(box(side * 10.9, 14, 0, 1.1, 9, 1.1, side * 0.78));
        }
        this.arches.push({ p, colliders });
      } else if (p.kind === "mine-torch") {
        box(0, 0, -0.37, 0.64, 1.45, 0.36);
        place(R.ColliderDesc.cylinder(0.325 * scale, 0.51 * scale), 0, 0.32, 0.83);
      } else {
        stones ??= Array.from({ length: 11 }, (_, i) => quarryStone(i, 1));
        for (const { geo, center, rotation: angles } of stones) {
          const points = geo.attributes.position.array as Float32Array;
          place(R.ColliderDesc.convexHull(points.map(v => v * scale))!, ...center, new Euler(...angles));
        }
      }
    }
    this.hazards =
      level?.prefabs.filter((p) =>
        [
          "tnt-pile",
          "nitro-barrel",
          "mine-rubble",
          "mole-hole",
          "millipede-wall",
          "warning-sign",
        ].includes(p.kind),
      ) ?? [];
  }
  private knock(s: Simulation, p: CustomPrefab, strength: number) {
    const yaw = p.yaw ?? 0,
      pos = s.body.translation(),
      sign =
        (pos.x - p.x) * Math.cos(yaw) - (pos.z - p.z) * Math.sin(yaw) > 0
          ? 1
          : -1;
    s.body.applyImpulse(
      new Vector3(
        Math.cos(yaw) * sign,
        0,
        -Math.sin(yaw) * sign,
      ).multiplyScalar(strength * s.body.mass()),
      true,
    );
    s.launchVehicle(1);
  }
  private burst(p: CustomPrefab, s: Simulation) {
    this.bursts.push({
      yaw: p.yaw ?? 0,
      x: p.x,
      y: p.y ?? 0,
      z: p.z,
      at: s.time,
      kind: p.kind,
    });
  }
  step(s: Simulation) {
    // The Nightmare chase hides timbers around the centipede's head.
    const nm = s.scripts.nightmare;
    if (nm) for (const { p, colliders } of this.arches) {
      const visible = nm.done || Math.hypot(p.x - nm.head.x, p.z - nm.head.z) >= 16;
      if (colliders[0].isEnabled() !== visible)
        for (const c of colliders) c.setEnabled(visible);
    }
    if (!this.hazards.length) return;
    if (this.bursts.length)
      this.bursts = this.bursts.filter((b) => s.time - b.at < 1.35);
    if (s.status !== "driving") return;
    const car = s.body.translation();
    for (const p of this.hazards) {
      if (this.broken.has(p.id)) continue;
      const y = p.y ?? 0,
        dist = Math.hypot(car.x - p.x, car.y - y, car.z - p.z);
      if (p.enableHitbox === false && p.enableHurtbox === false) continue;
      if (
        p.kind === "mole-hole" &&
        dist < 120 &&
        moleRise(s.time, p) > 0 &&
        moleRise(s.time - DT, p) === 0
      )
        this.burst(p, s);
      if (p.kind === "millipede-wall") {
        if (dist < 29) {
          this.broken.add(p.id);
          this.burst(p, s);
          this.bugs.push({
            source: p,
            position: new Vector3(p.x, y, p.z),
            yaw: p.yaw ?? 0,
            age: 0,
            coast: -1,
            dig: -1,
          });
        }
        continue;
      }
      const explosive = p.kind === "tnt-pile" || p.kind === "nitro-barrel";
      const remote =
        explosive &&
        p.enableHitbox !== false &&
        this.bugs.some((b) => b.dig < 0 && touches(p, b.position, true));
      const custom = customHurtbox(p);
      if (
        !remote &&
        !custom &&
        dist > 15 * Math.max(1, (p.resizeScale ?? 1) * (p.scale ?? 1))
      )
        continue;
      const overlap = touches(p, car, true);
      const hit = p.enableHitbox !== false && overlap;
      const hurt =
        p.enableHurtbox !== false && (custom ? touches(p, car) : overlap);
      if (!remote && !hit && !hurt) continue;
      if (p.kind === "mole-hole") {
        if (moleRise(s.time, p) < 0.4 || (this.next.get(p.id) ?? 0) > s.time)
          continue;
        this.next.set(p.id, s.time + 1.6);
        if (hit) this.knock(s, p, 6);
        if (hurt) s.applyHazardDamage(p.kind, 0.15, { random: 1 });
      } else {
        this.broken.add(p.id);
        if (explosive) {
          const nitro = p.kind === "nitro-barrel";
          const nearby = remote && dist < (nitro ? 11 : 7);
          const damage = hurt || (nearby && p.enableHurtbox !== false);
          detonate(s, p.kind, nitro, hit || nearby, damage);
        }
        if (p.kind === "mine-rubble") {
          if (hurt) s.applyHazardDamage(p.kind, 0.05);
          if (hit) {
            const v = s.body.linvel();
            s.body.setLinvel({ x: v.x * 0.76, y: v.y, z: v.z * 0.76 }, true);
          }
        }
      }
      this.burst(p, s);
      if (s.status !== "driving") return;
    }
    for (let i = this.bugs.length - 1; i >= 0; i--) {
      const b = this.bugs[i],
        v = b.position;
      b.age += DT;
      if (b.dig >= 0) {
        b.dig += DT;
        v.y -= DT * 13;
        if (b.dig > 0.85) this.bugs.splice(i, 1);
        continue;
      }
      if (b.coast < 0) {
        b.yaw = Math.atan2(car.x - v.x, car.z - v.z);
        v.y += Math.min(0.1, Math.max(-0.1, car.y - 1.85 - v.y));
        const head = { ...b.source, x: v.x, z: v.z, y: v.y, yaw: b.yaw };
        const hit = b.source.enableHitbox !== false && touches(head, car, true);
        const hurt = b.source.enableHurtbox !== false && touches(head, car);
        if (hit || hurt) {
          if (hit) {
            const q = s.body.rotation();
            const carYaw = Math.atan2(
              2 * (q.x * q.z + q.w * q.y),
              1 - 2 * (q.x * q.x + q.y * q.y),
            );
            this.knock(s, { ...b.source, x: v.x, z: v.z, yaw: carYaw }, 14.4);
          }
          if (hurt) s.applyHazardDamage("millipede", 0.33, { random: 2 });
          b.coast = 0;
        } else if (b.age >= 4) b.dig = 0;
      } else {
        b.coast += DT;
        if (
          b.coast >= 1 ||
          this.level?.solids.some(
            (w) =>
              w.kind === "barrier" &&
              Math.abs(v.y - w.y) < w.h / 2 + 2 &&
              solidContainsXZ(w, v),
          )
        )
          b.dig = 0;
      }
      v.x += ((Math.sin(b.yaw) * 70) / 3.6) * DT;
      v.z += ((Math.cos(b.yaw) * 70) / 3.6) * DT;
    }
  }
}
