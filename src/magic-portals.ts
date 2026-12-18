import { Euler, Quaternion, Vector3 } from "three";
import type { CustomLevel, CustomPrefab } from "./custom-level";
import type { Simulation } from "./simulation";

const rotation = (p: CustomPrefab) =>
  new Quaternion().setFromEuler(
    new Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
  );
const origin = (p: CustomPrefab) => new Vector3(p.x, p.y ?? 0, p.z);
const scale = (p: CustomPrefab) => (p.resizeScale ?? 1) * (p.scale ?? 1);

export class MagicPortals {
  readonly entries: CustomPrefab[];
  readonly exits: CustomPrefab[];
  lastUse = -Infinity;
  constructor(level?: CustomLevel) {
    this.entries =
      level?.prefabs.filter(
        (p) => p.kind === "magic-portal" && p.enableHitbox !== false,
      ) ?? [];
    this.exits =
      level?.prefabs.filter((p) => p.kind === "magic-portal-exit") ?? [];
  }
  step(s: Simulation) {
    if (
      !this.entries.length ||
      !this.exits.length ||
      s.status !== "driving" ||
      s.trackRun?.status !== "running" ||
      s.trackRun.awaitingRespawn ||
      s.time - this.lastUse < 0.6
    )
      return false;
    for (const p of this.entries) {
      const at = origin(p),
        inverse = rotation(p).invert();
      const start = s.previousPosition.clone().sub(at).applyQuaternion(inverse);
      const end = new Vector3()
        .copy(s.body.translation())
        .sub(at)
        .applyQuaternion(inverse);
      if (Math.sign(start.z) === Math.sign(end.z)) continue;
      // Sweep only the aperture, in either direction, even at high speed.
      const point = start
        .lerp(end, start.z / (start.z - end.z))
        .divideScalar(scale(p));
      if (Math.hypot(point.x, point.y - 4.6) > 6) continue;
      const exit =
        !p.destination || p.destination === "random"
          ? this.exits[Math.floor(Math.random() * this.exits.length)]
          : this.exits.find((e) => (e.name || e.id) === p.destination);
      if (!exit) continue;
      const q = rotation(exit);
      const forward = new Vector3(0, 0, 1).applyQuaternion(q);
      const velocity = s.body.linvel();
      const speed = Math.hypot(velocity.x, velocity.z);
      const landing = new Vector3(0, 2, 0).applyQuaternion(q).add(origin(exit));
      // Only sweep the last half-unit across the exit gate. Nothing between
      // the portals (stars, gates, shaft triggers) should register as a hit.
      s.previousPosition.copy(landing).addScaledVector(forward, -0.25);
      s.previousRotation.copy(q);
      s.body.setTranslation(landing.addScaledVector(forward, 0.25), true);
      s.body.setRotation(q, true);
      s.body.setLinvel(forward.multiplyScalar(speed), true);
      s.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      s.scripts.nightmare?.relocate(landing, exit.yaw ?? 0);
      this.lastUse = s.time;
      return true;
    }
    return false;
  }
}
