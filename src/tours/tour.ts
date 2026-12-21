import { Tomb } from "./tomb";
import { levelPrefabs, sceneModel, tombSolid } from "./prefabs";
import { prefabY, type CustomPrefab, type CustomSolid } from "../custom-level";
import catalog from "./catalog.json";
import type { Track } from "../tracks";
import type { Position } from "../track-run";

export type Theme = {
  landscape: string;
  palette: number[];
  landmark: string;
  verge: string;
  texture: string;
  sky: number[];
};
type Definition = {
  theme: string;
  line: number[][];
  events: string[];
  name: string;
  focus: string;
  scene: string;
  platform?: string;
};
export const themes: Record<string, Theme> = catalog.themes;
export const BAY_DEPTH = 8;
const courses: Record<string, Definition> = catalog.courses;
export type Frame = Position & { yaw: number };
export function offset(a: Frame, side: number, up = 0, along = 0): Frame {
  const c = Math.cos(a.yaw),
    s = Math.sin(a.yaw);
  return {
    x: a.x + side * c + along * s,
    y: a.y + up,
    z: a.z - side * s + along * c,
    yaw: a.yaw,
  };
}
export type PassingCar = {
  index: number;
  crash?: { time: number; x: number; direction: number };
};
export const trafficX = (car: PassingCar, time: number) =>
  ((time * 6 + car.index * 11) % 44) - 22;

export type Encounter = {
  size?: number;
  pose: Frame;
  asset: string;
  motion: string;
  side: number;
  period: number;
  time?: number;
  scene?: string;
  inactive?: boolean;
  disabled?: boolean;
  lethal?: boolean;
  pausedUntil?: number;
  approachTime?: number;
  success?: boolean;
  /** One blow per contact, independent of first-pass scoring. */
  touching?: boolean;
};
export function placementPose(p: CustomPrefab): Frame {
  return { x: p.x, y: prefabY(p), z: p.z, yaw: p.yaw ?? 0 };
}
export function placedEncounter(p: CustomPrefab): Encounter {
  const m = sceneModel(p.kind)!;
  return {
    asset: m.asset!,
    motion: m.motion!,
    scene: m.scene,
    pose: placementPose(p),
    side: p.variant?.side ?? 1,
    period: p.variant?.period ?? 5,
    size: p.resizeScale,
    disabled: p.enableHurtbox === false,
    lethal: m.lethal,
  };
}
export const wave = (time: number, period: number) =>
  Math.sin((2 * Math.PI * time) / period);
// Local displacement of the object the driver actually encounters. The view
// shares this function with the fixed-step scoring and contact tests.
export function impactAge(e: Encounter, time: number) {
  // The bottom of the drop is at phase 3/4. Negative time previews the next impact.
  return (((time / e.period + 0.75) % 1) - 0.5) * e.period;
}
export function movement(e: Encounter, time: number) {
  const a = wave(time, e.period),
    s = e.side;
  switch (e.motion) {
    case "sweep":
      return [9 * a, 1.6, 0];
    case "press":
      return [0, 1.5 + 9 * Math.max(0, a + 0.25), 0];
    case "impact": {
      const age = impactAge(e, time);
      return [
        s * (3 - Math.min(0, age) * 1.4),
        age < 0 ? 1 + 14 * age * age : age < 1.25 ? 1 : 40,
        0,
      ];
    }
    case "drop":
      return [s * 3, 1 + 15 * Math.pow(0.5 + 0.5 * a, 2), 0];
    case "pendulum":
      return [8 * a * (e.scene === "counter" ? e.side : 1), 1.7 + 4 * a * a, 0];
    case "rise":
      return [s * 3, -4 + 8 * Math.max(0, a + 0.2), 0];
    case "tide":
      return [s * (5 + 5 * a), 0.1, 0];
    case "chase": {
      const t =
        e.approachTime === undefined ? 0 : Math.max(0, time - e.approachTime);
      return [s * Math.max(0.5, 6 - t * 2.2), 1.7, Math.max(-17, 15 - 9 * t)];
    }
    case "dive":
      return [8 * a, 5 + 3 * wave(time * 2, e.period), 0];
    case "high":
      return [s * 2, 4.2 + 1.8 * a, 0];
    case "launch":
      return [s * 6, 0, 0];
    case "race": {
      const t =
        e.approachTime === undefined ? 0 : Math.max(0, time - e.approachTime);
      return [s * 5, 1.5, Math.min(26, -49 + 13.4112 * t)];
    }
    case "slalom":
      return [s * 4, 2.6, 0];
    case "catch":
      return [5 * a, 2.5, 0];
    case "jump":
      return [0, 3.5, 0];
    case "split":
      return [s * 4, 2.3, 0];
    case "guard":
      return [s * 4, 1.6, 0];
    default:
      return [0, 2.5, 0];
  }
}
export function isRisk(motion: string) {
  return [
    "sweep",
    "press",
    "drop",
    "impact",
    "pendulum",
    "rise",
    "tide",
    "chase",
    "dive",
    "guard",
  ].includes(motion);
}

// A folding deck uses the same deployment clock for collision and drawing.
// Keep the deck down when the driver brakes or reverses on it.
export class Platform {
  fraction = 0;
  trigger?: Frame;
  constructor(
    readonly skin: string,
    readonly pose: Frame,
    readonly launch: boolean,
  ) {}
  update(p: Position, dt: number, stars = 0) {
    if (this.skin === "chip") {
      if (stars > 0) this.fraction = Math.min(1, this.fraction + dt / 1.35);
      return;
    }
    const at = this.trigger ?? this.pose;
    const distance = Math.hypot(p.x - at.x, p.z - at.z);
    const direction = distance < 54 ? 1 : distance > 60 ? -1 : 0;
    this.fraction = Math.max(
      0,
      Math.min(1, this.fraction + (direction * dt) / 0.88),
    );
  }
  get id() {
    return this.launch ? "tour-lane-0" : "tour-lane-1";
  }
  get ready() {
    return this.fraction === 1;
  }
}
export class Tour {
  sinking = 0;
  readonly platforms = new Map<string, Platform>();
  readonly placed = new Map<string, Encounter>();
  readonly crossings = new Map<string, { pose: Frame; cars: PassingCar[] }>();
  local = false;
  tomb?: Tomb;
  readonly theme: Theme;
  readonly path: Frame[];
  readonly events: Encounter[] = [];
  crossing?: { pose: Frame; cars: PassingCar[] };
  trafficHit = false;
  readonly title: string;
  readonly platform?: Platform;
  readonly scene: string;
  reward?: Encounter;
  streak = 0;
  shield = false;
  clearUntil = 0;
  cleared = 0;
  message = "";
  until = 0;
  lastHit?: Encounter;
  static forTrack(track: Track) {
    const def = courses[track.id];
    if (!def || !themes[def.theme] || (track.custom && !track.sourceFile))
      return;
    const tour = new Tour(def);
    if (track.custom?.solids.some((s) => s.id === "tomb-ceiling")) {
      tour.events.length = 0;
    }
    if (tour.scene === "rails") {
      tour.events.length = 0;
    }
    if (
      track.legacy ||
      track.id === "custom:fairground" ||
      track.id === "custom:ring-chase"
    )
      tour.events.length = 0;
    tour.loadPrefabs(track);
    return tour;
  }
  /** A community level can use the same models without inheriting a tour's
   * driving line, weather, scoring script or generated environment. */
  static forPrefabs(track: Track) {
    if (!track.custom?.prefabs.some((p) => sceneModel(p.kind))) return;
    const tour = new Tour({
      name: "",
      theme: "park",
      line: [],
      events: [],
      focus: "",
      scene: "",
    });
    tour.local = true;
    tour.loadPrefabs(track);
    return tour;
  }
  private loadPrefabs(track: Track) {
    const prefabs = levelPrefabs(track);
    const tomb: CustomSolid[] = [];
    const scripted = this.events.slice();
    // Keep non-physical scoring cues in sequence. Only placed actors can hit.
    const slots = scripted.map((e) => (isRisk(e.motion) ? undefined : e));
    for (const p of prefabs) {
      const model = sceneModel(p.kind);
      if (!model) continue;
      if (model.skin) {
        const pose = placementPose(p);
        const platform =
          this.platform?.id === p.id
            ? this.platform
            : new Platform(model.skin, pose, model.skin === "chip");
        platform.trigger = pose;
        this.platforms.set(p.id, platform);
      }
      const solid = tombSolid(p);
      if (solid && p.enableHurtbox !== false) tomb.push(solid);
      if (model.model === "crossing") {
        const crossing = {
          pose: placementPose(p),
          cars: Array.from({ length: 4 }, (_, index) => ({ index })),
        };
        this.crossings.set(p.id, crossing);
        this.crossing ??= crossing;
      }
      if (model.model !== "actor") continue;
      const e = placedEncounter(p),
        i = p.variant?.slot;
      if (i !== undefined && scripted[i]?.asset === e.asset && !slots[i])
        slots[i] = e;
      else slots.push(e);
      this.placed.set(p.id, e);
    }
    for (const p of prefabs) {
      if (sceneModel(p.kind)?.model !== "set" || p.variant?.slot === undefined)
        continue;
      const e = slots[p.variant.slot];
      if (e && e.asset === sceneModel(p.kind)?.asset) this.placed.set(p.id, e);
    }
    this.events.length = 0;
    for (const e of slots) if (e) this.events.push(e);
    if (tomb.length) this.tomb = new Tomb(tomb, track.spawn);
  }
  constructor(def: Definition) {
    this.title = def.name;
    this.scene = def.scene;
    this.theme = themes[def.theme];
    this.path = def.line.map(([x, y, z], i, line) => {
      const a = line[Math.max(0, i - 1)],
        b = line[Math.min(line.length - 1, i + 1)];
      return { x, y, z, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) };
    });
    for (const spec of def.theme === "crypt" && def.scene === "chase"
      ? []
      : def.events) {
      const [asset, motion, pct, side, period] = spec.split(" ");
      const pose =
        this.path[Math.round(((this.path.length - 1) * Number(pct)) / 100)];
      this.events.push({
        pose,
        asset,
        motion,
        scene: asset === def.focus ? def.scene : undefined,
        side: Number(side),
        period: Number(period),
      });
    }
    const focus = this.events.find(
      (e) => e.scene && (def.platform !== "chip" || e.motion === "split"),
    );
    if (def.platform && focus)
      this.platform = new Platform(
        def.platform,
        focus.pose,
        this.scene === "launch" || def.platform === "chip",
      );
  }
  step(p: Position, q: Position, time: number, dt = 1 / 120) {
    this.lastHit = this.reward = undefined;
    this.tomb?.step(q, time, dt);
    this.trafficHit = false;
    for (const { pose, cars } of this.crossings.values()) {
      const dx = q.x - pose.x,
        dz = q.z - pose.z;
      const c = Math.cos(pose.yaw),
        s = Math.sin(pose.yaw);
      if (Math.abs(q.y - pose.y) < 3 && Math.abs(dx * s + dz * c) < 4) {
        for (const car of cars) {
          const x = trafficX(car, time);
          if (!car.crash && Math.abs(dx * c - dz * s - x) < 3.65) {
            car.crash = {
              time,
              x,
              direction: (q.x - p.x) * s + (q.z - p.z) * c < 0 ? -1 : 1,
            };
            this.trafficHit = true;
          }
        }
      }
    }
    for (const e of this.events) {
      const danger = isRisk(e.motion);
      if (e.disabled || e.inactive || (!danger && e.time !== undefined))
        continue;
      if (
        !danger &&
        !["launch", "race"].includes(e.motion) &&
        this.scene !== "jam"
      )
        continue;
      const a = e.pose,
        size = e.size ?? 1,
        dx = (q.x - a.x) / size,
        dz = (q.z - a.z) / size;
      if (
        e.approachTime === undefined &&
        Math.hypot(dx, dz) < 49 &&
        Math.abs(q.y - a.y) < 16
      )
        e.approachTime = time;
      if (Math.abs(dx) > 32 || Math.abs(dz) > 32) {
        e.touching = false;
        continue;
      }
      const c = Math.cos(a.yaw),
        s = Math.sin(a.yaw),
        side = dx * c - dz * s;
      const [x, y, z] = movement(e, time);
      const race = e.motion === "race";
      const before =
        ((p.x - a.x) * s + (p.z - a.z) * c) / size -
        (race ? 0 : movement(e, time - dt)[2]);
      const after = dx * s + dz * c - (race ? 0 : z);
      const forward = before <= 0 && after > 0;
      const crossing = forward || (before >= 0 && after < 0);
      const stamp = e.motion === "press" || e.motion === "drop";
      // A driver can stop under a raised stamp and get caught on its descent.
      // Other encounters retain their existing crossing plane.
      const inReach = crossing || (stamp && Math.abs(after) < 2.6);
      if (!inReach || Math.abs(side) > 13 || Math.abs(q.y - a.y) > 17) {
        e.touching = false;
        continue;
      }
      const height = (q.y - a.y) / size;
      const over = Math.abs(side - x) < (e.motion === "press" ? 4.5 : 3.3);
      // Lethal actors use the animated mesh sensors before this scoring pass.
      // Anyone still driving across their plane has cleared the actual shape.
      const hit =
        !e.lethal && (e.pausedUntil ?? 0) <= time &&
        over &&
        Math.abs(height + 1.53 - y) < (e.motion === "tide" ? 2.2 : 2.75);
      const newHit = danger && hit && !e.touching;
      e.touching = danger && hit;
      if (newHit) this.hit(e, time);
      // Only a first forward pass can score, unlock a puzzle or start a chain.
      if (e.time !== undefined || !forward) continue;
      const success = danger
        ? !hit
        : e.motion === "jump"
          ? height >= 1.25
          : e.motion === "race"
            ? time - (e.approachTime ?? 0) <= 49 / 13.4112
            : e.motion === "launch"
              ? Math.abs(side - x) < 2.6
              : hit;
      e.time = time;
      e.success = success;
      this.streak = success ? this.streak + 1 : 0;
      if (success) {
        this.reward = e;
        this.cleared++;
        const next = this.events[this.events.indexOf(e) + 1];
        if (
          next &&
          next.time === undefined &&
          ((this.scene === "coolant" &&
            e.asset === "core" &&
            next.asset === "furnace") ||
            (this.scene === "jam" &&
              e.asset === "tomato" &&
              next.asset === "pin"))
        ) {
          next.inactive = true;
          next.success = true;
          next.time = time;
          this.cleared++;
        }
      }
      if (this.scene === "fault" && !success && e.asset === "glitch") {
        const gate = this.events.find((a) => a.motion === "press");
        if (gate) gate.period *= 0.72;
      }
      if (danger && hit) continue;
      this.message = success
        ? this.streak > 1
          ? "CHAIN ×" + this.streak
          : "CLEAN PASS"
        : "MISSED";
      if (
        this.scene === "coolant" &&
        e.asset === "core" &&
        success &&
        this.events[this.events.indexOf(e) + 1]?.inactive
      )
        this.message = "FURNACE COOLED";
      if (
        this.scene === "jam" &&
        this.events[1]?.inactive &&
        e.asset === "tomato"
      )
        this.message = "ROLLING PIN JAMMED";
      this.until = time + 1.35;
    }
  }
  private hit(e: Encounter, time: number) {
    this.until = time + 1.35;
    if (this.shield) {
      this.shield = false;
      this.message = "SHIELD USED";
      return;
    }
    this.lastHit = e;
    this.message = "IMPACT";
    if (e.asset === "bumper" && this.scene === "pulse") {
      this.clearUntil = time + 3;
      for (const b of this.events)
        if (b.asset === "bumper" && isRisk(b.motion))
          b.pausedUntil = this.clearUntil;
      this.message = "ALL CLEAR";
    }
  }
  hint(pos: Position, time: number) {
    if (time < this.clearUntil)
      return "ALL CLEAR " + Math.ceil(this.clearUntil - time);
    if (this.until > time) return this.message;
    let best = 65,
      tip = "";
    for (const e of this.events) {
      if (e.time !== undefined || e.inactive) continue;
      const d = Math.hypot(e.pose.x - pos.x, e.pose.z - pos.z);
      if (d >= best) continue;
      best = d;
      tip = isRisk(e.motion)
        ? "DODGE"
        : e.motion === "race"
          ? "OUTRUN 30 MPH"
          : e.motion === "jump"
            ? "JUMP"
            : e.motion === "high"
              ? "FLY HIGH"
              : "";
    }
    return tip;
  }
}
