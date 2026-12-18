import { Vector3, Quaternion, type Camera } from "three";
import { DT } from "../clock";
import type { Triggers } from "../contacts";
import type { Simulation } from "../simulation";

/** The freight flatbed follows a line from the named train to the finish gate. */
export class MineTrain {
  elapsed = 0;
  fade = 0;
  position = new Vector3();
  yaw = 0;
  pitch = 0;
  constructor(private scene: Triggers) {}
  advance(s: Simulation) {
    const train = this.scene.prefab("Lift"),
      end = s.trackRun?.track.checkpoints.at(-1);
    if (!train || !end) return false;
    this.elapsed += DT;
    s.weather.night = true;
    const t = Math.min(1, this.elapsed / 6);
    this.fade = Math.min(1, Math.max(0, (this.elapsed - 4.7) / 0.9));
    const from = new Vector3(train.x, train.y ?? 0, train.z);
    this.yaw = train.yaw ?? 0;
    const forward = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const target = new Vector3(end.x, end.y - 2, end.z).addScaledVector(
      forward,
      0.3,
    );
    this.position.lerpVectors(from, target, t * t);
    this.pitch =
      Math.min(1, t * 6) *
      Math.atan2(
        from.y - target.y,
        Math.hypot(from.x - target.x, from.z - target.z),
      );
    s.previousPosition.copy(s.body.translation());
    s.previousRotation.copy(s.body.rotation());
    s.body.setTranslation(
      this.position.clone().add(new Vector3(0, 2.01 / Math.cos(this.pitch), 0)),
      true,
    );
    s.body.setRotation(
      new Quaternion()
        .setFromAxisAngle(new Vector3(0, 1, 0), this.yaw)
        .multiply(
          new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), this.pitch),
        ),
      true,
    );
    s.body.setLinvel(new Vector3(), true);
    s.body.setAngvel(new Vector3(), true);
    s.time = ++s.ticks * DT;
    s.trackRun!.step(DT, s.previousPosition, s.body.translation(), 1);
    return true;
  }
  camera(cam: Camera) {
    const f = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    cam.position
      .copy(this.position)
      .addScaledVector(f, -13)
      .addScaledVector(new Vector3(f.z, 0, -f.x), 6);
    cam.position.y += 10 + 8 * Math.sin(this.pitch);
    cam.lookAt(this.position.clone().addScaledVector(f, 4));
  }
}
