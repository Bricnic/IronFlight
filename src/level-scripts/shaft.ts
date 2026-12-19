import { type Camera, Vector3 } from "three";
import type { CustomSolid } from "../custom-level";
import type { Position } from "../track-run";
import type { Simulation } from "../simulation";
export class Shaft {
  private tumbleUntil = 0;
  constructor(readonly trigger: CustomSolid) {}
  static canStart(trigger: CustomSolid, carY: number) {
    // A lower landing can sit inside the trigger. Wait for the car center
    // to clear it, keeping at least half of a shallow shaft for the fall.
    const top = trigger.y + trigger.h / 2;
    return carY <= top - Math.min(5, trigger.h / 2);
  }
  afterPhysics(s: Simulation) {
    if (s.status !== "driving") return;
    const bottom = this.trigger.y - this.trigger.h / 2;
    let landed = s.body.translation().y <= bottom;
    const away = new Vector3();
    const contact = (y: number, normal: Position, sign = 1) => {
      if (y <= bottom + 0.1 && normal.y * sign > 0.5) landed = true;
      else if (Math.abs(normal.y) < 0.5) {
        away.x += normal.x * sign;
        away.z += normal.z * sign;
      }
    };

    // Raycast wheels have no body colliders. Check both before regular
    // landing damage can detach the part that touched the floor.
    for (let i = 0; i < s.vehicle.numWheels(); i++) {
      if (
        !s.vehicle.wheelIsInContact(i) ||
        s.parts.get(s.partDefs[i + 2].id)!.body
      )
        continue;
      const point = s.vehicle.wheelContactPoint(i);
      const normal = s.vehicle.wheelContactNormal(i);
      if (point && normal) contact(point.y, normal);
    }
    for (const { collider } of s.parts.values()) {
      if (!collider) continue;
      s.world.contactPairsWith(collider, (surface) => {
        if (surface.parent() && !surface.parent()!.isFixed()) return;
        s.world.contactPair(surface, collider, (m, flipped) => {
          for (let i = 0; i < m.numSolverContacts(); i++)
            contact(m.solverContactPoint(i).y, m.normal(), flipped ? -1 : 1);
        });
      });
    }
    if (landed) {
      s.applyHazardDamage("shaft", 1);
      return;
    }

    // Give the kick time to clear the wall before braking horizontal drift.
    if (s.time < this.tumbleUntil) return;
    const v = s.body.linvel();
    if (away.lengthSq() > 0) {
      away.normalize();
      s.body.setLinvel(
        { x: away.x * 8, y: Math.min(v.y, -5), z: away.z * 8 },
        true,
      );
      s.body.setAngvel({ x: -away.z * 6, y: 0, z: away.x * 6 }, true);
      this.tumbleUntil = s.time + 0.35;
    } else {
      s.body.setLinvel({ x: v.x * 0.82, z: v.z * 0.82, y: v.y }, true);
    }
  }
  camera(cam: Camera, position: Vector3) {
    cam.position.copy(position).add(new Vector3(0, 13, -1.8));
    cam.lookAt(position);
  }
}
