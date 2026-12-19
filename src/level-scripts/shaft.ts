import { type Camera, Vector3 } from "three";
import type { CustomSolid } from "../custom-level";
import type { Simulation } from "../simulation";
export class Shaft {
  constructor(readonly trigger: CustomSolid) {}
  static canStart(trigger: CustomSolid, carY: number) {
    // A lower landing can sit inside the trigger. Wait for the car center
    // to clear it, keeping at least half of a shallow shaft for the fall.
    const top = trigger.y + trigger.h / 2;
    return carY <= top - Math.min(5, trigger.h / 2);
  }
  step(s: Simulation) {
    const v = s.body.linvel();
    // Brake horizontal drift inside the shaft. Gravity and the floor remain physical.
    s.body.setLinvel({ x: v.x * 0.82, z: v.z * 0.82, y: v.y }, true);
    const bottom = this.trigger.y - this.trigger.h / 2;
    if (s.body.translation().y <= bottom + 1.45)
      s.applyHazardDamage("shaft", 1);
  }
  camera(cam: Camera, position: Vector3) {
    cam.position.copy(position).add(new Vector3(0, 13, -1.8));
    cam.lookAt(position);
  }
}
