import { Euler, Quaternion, Vector3, MathUtils } from "three";
import type { CustomLevel, CustomPrefab } from "./custom-level";
import type { Simulation } from "./simulation";
import { DT } from "./clock";

const rotation = (p: CustomPrefab) =>
  new Quaternion().setFromEuler(
    new Euler(p.angle ?? 0, p.yaw ?? 0, p.roll ?? 0, "YXZ"),
  );
const origin = (p: CustomPrefab) => new Vector3(p.x, p.y ?? 0, p.z);
const scale = (p: CustomPrefab) => (p.resizeScale ?? 1) * (p.scale ?? 1);

const smooth = MathUtils.smoothstep;

// Cutscene time advances in fixed ticks while the race and physics are paused.
export class PortalTrip {
  age = 0;
  arrived = false;
  constructor(
    readonly entry: CustomPrefab,
    readonly exit: CustomPrefab,
    readonly pursuer?: Vector3,
    readonly swarm = false,
  ) {}
  get transferTime() {
    return this.pursuer ? 1.85 : 0.88;
  }
  get exitTime() {
    return this.age - this.transferTime;
  }
  get duration() {
    return this.transferTime + (this.pursuer ? 1.85 : 1.05);
  }
  get portal() {
    return this.arrived ? this.exit : this.entry;
  }
  get rotation() {
    return rotation(this.portal);
  }
  get center() {
    return new Vector3(0, 4.6 * scale(this.portal), 0)
      .applyQuaternion(this.rotation)
      .add(origin(this.portal));
  }
  get flash() {
    return 1 - smooth(Math.abs(this.exitTime), 0.03, 0.24);
  }
  get carScale() {
    return this.arrived
      ? smooth(this.exitTime, 0.07, 0.48)
      : 1 - smooth(this.age, 0.08, 0.64);
  }
  get creatureScale() {
    return this.arrived
      ? smooth(this.exitTime, 0.88, 1.2)
      : 1 - smooth(this.age, 1.04, 1.64);
  }
  // Stagger a pack across the aperture so the player can see it follow.
  packMember(index: number) {
    const delay = (index % 7) * 0.056;
    const size = this.arrived
      ? smooth(this.exitTime - delay, 0.76, 1.39)
      : 1 - smooth(this.age - delay, 0.62, 1.4);
    const pull = this.arrived ? 1 - size : smooth(this.age - delay, 0.21, 1.39);
    return { size, pull };
  }
  creaturePosition(head: Vector3) {
    if (!this.pursuer || this.arrived) return head;
    return this.pursuer.clone().lerp(this.center, smooth(this.age, 0.43, 1.58));
  }
}

export class MagicPortals {
  trip?: PortalTrip;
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
      const chase = s.scripts.nightmare;
      this.trip = new PortalTrip(
        p,
        exit,
        chase && !chase.done ? chase.head.clone() : s.journey.chase?.portalHead ?? s.journey.hornets?.head,
        !!s.journey.hornets,
      );
      s.previousPosition.copy(s.body.translation());
      s.previousRotation.copy(s.body.rotation());
      return true;
    }
    return false;
  }
  advance(s: Simulation) {
    const trip = this.trip!;
    trip.age += DT;
    if (trip.age >= trip.duration) {
      this.trip = undefined;
      return;
    }
    if (trip.arrived || trip.exitTime < 0) return;
    trip.arrived = true;
    const q = trip.rotation;
    const forward = new Vector3(0, 0, 1).applyQuaternion(q);
    const velocity = s.body.linvel();
    const speed = Math.hypot(velocity.x, velocity.z);
    const landing = new Vector3(0, 2, 0)
      .applyQuaternion(q)
      .add(origin(trip.exit));
    // Complete the entry tick with a short sweep across only the exit gate.
    s.previousPosition.copy(landing).addScaledVector(forward, -0.25);
    s.previousRotation.copy(q);
    landing.addScaledVector(forward, 0.25);
    s.body.setTranslation(landing, true);
    s.body.setRotation(q, true);
    s.body.setLinvel(forward.multiplyScalar(speed), true);
    s.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    s.scripts.nightmare?.relocate(landing, trip.exit.yaw ?? 0);
    s.journey.chase?.relocate(landing);
    s.journey.hornets?.relocate(landing);
    this.lastUse = s.time;
    s.trackRun?.step(DT, s.previousPosition, landing, s.integrity);
    s.previousPosition.copy(landing);
  }
}
