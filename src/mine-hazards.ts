import R from "@dimforge/rapier3d-compat";
import { Euler, Quaternion, Vector3 } from "three";
import { oreHull } from "./ore-cluster";
import { DT } from "./clock";
import type { Simulation } from "./simulation";
import { type CustomPrefab, type CustomLevel } from "./custom-level";
import { customHurtbox, touches } from "./contacts";
import { solidContainsXZ } from "./solid-clip";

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
  constructor(world: R.World, private level?: CustomLevel) {
    for (const p of level?.prefabs ?? []) {
      if (p.kind !== "ore-cluster" || p.enableHitbox === false) continue;
      const rotation = new Quaternion().setFromEuler(
        new Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
      );
      // Inverted clusters hang from the vault and stay decorative.
      if (new Vector3(0, 1, 0).applyQuaternion(rotation).y <= 0) continue;
      const scale = (p.scale ?? 1) * (p.resizeScale ?? 1);
      const hull = R.ColliderDesc.convexHull(oreHull.map((v) => v * scale))!;
      world.createCollider(
        hull.setTranslation(p.x, p.y ?? 0, p.z).setRotation(rotation),
      );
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
    this.launch(s, 1, false);
  }
  private launch(s: Simulation, heights: number, lethal: boolean) {
    // Measure the intact vehicle from tire bottoms to roof. Keep horizontal momentum.
    const top = Math.max(...s.partDefs.map((d) => d.pos[1] + d.size[1] / 2));
    const bottom = Math.min(...s.partDefs.map((d) => d.pos[1] - d.size[1] / 2));
    const rise = (top - bottom) * heights;
    const speed = Math.sqrt(2 * Math.abs(s.world.gravity.y) * rise);
    // First-order compensation for linear damping on the intact truck.
    const y = speed + (lethal ? 0 : (2 / 3) * s.body.linearDamping() * rise);
    s.body.setLinvel({ ...s.body.linvel(), y }, true);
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
          // Launch before detaching parts so even a lethal blast carries the wreck.
          if (hit || nearby)
            this.launch(
              s,
              nitro ? 6 : 3,
              damage && (nitro || s.integrity <= 0.5),
            );
          if (damage)
            s.applyHazardDamage(p.kind, nitro ? 1 : 0.5, nitro ? 0 : 2);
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
