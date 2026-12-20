import type { CustomSolid } from "../custom-level";
import { PARTS, vehicleLength } from "../damage";
import type { Position } from "../track-run";
import type { Point } from "../tracks";

export const spikeHeight = (t: number) =>
  4.4 * Math.min(1, Math.max(0, Math.sin(t * 2.4) * 3));
export const ARROW_PERIOD = 2.6;
export const ARROW_FLIGHT = 0.4;
export const ARROW_LAUNCH = 1.8;

export function arrowFlight(time: number, trap: CustomSolid) {
  const volley = Math.floor(time / ARROW_PERIOD);
  const age = time - volley * ARROW_PERIOD - ARROW_LAUNCH;
  const direction = volley % 2 === 0 ? 1 : -1;
  return {
    volley,
    age,
    direction,
    x: trap.x + direction * (age / ARROW_FLIGHT - 0.5) * trap.w,
    flying: age >= 0 && age < ARROW_FLIGHT,
  };
}

export type ArrowHit = {
  volley: number;
  time: number;
  direction: number;
  x: number;
};
export const FADE_END = 2;
export function fallenArrow(hit: ArrowHit, age: number, lane: number) {
  // Solve the first arc to the floor, then one low bounce. The arrows
  // lose horizontal speed on contact and lie flat for the final fade.
  const floor = 0.37,
    g = 23,
    vy = 4 + lane * 0.75,
    lift = 2 + lane * 0.74 - floor;
  const landing = (vy + Math.sqrt(vy * vy + 2 * g * lift)) / g;
  const rebound = Math.max(0, age - landing);
  const air = Math.min(landing, age);
  const high =
    Math.max(0, lift + vy * air - (g * air * air) / 2) +
    Math.max(0, 2.65 * rebound - (g * rebound * rebound) / 2);
  const drift = air + Math.min(0.24, rebound) * 0.36;
  const pitch = Math.sin(air * (8 + lane)) * Math.min(1, high / 3);
  return {
    x: hit.x - hit.direction * drift * (7.5 + lane),
    y: floor + high,
    z: lane * drift * 3.8,
    yaw: (hit.direction > 0 ? 0 : Math.PI) + lane * 0.61 * drift,
    pitch,
    opacity: Math.max(0, Math.min(1, (FADE_END - age) / 0.55)),
  };
}

type Mummy = Point & {
  yaw: number;
  wake?: number;
  home: CustomSolid;
  trail: Point[];
  pathHome: Point[];
  returning: boolean;
  walked: number;
};

const CHASE_SPEED = 14;
const WALK_SPEED = CHASE_SPEED / 2;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

function advance(m: Mummy, goal: Point, step: number) {
  const gap = distance(m, goal);
  m.walked += Math.min(gap, step);
  if (gap > 0) m.yaw = Math.atan2(goal.x - m.x, goal.z - m.z);
  if (gap <= step) {
    m.x = goal.x;
    m.z = goal.z;
    return true;
  }
  m.x += Math.sin(m.yaw) * step;
  m.z += Math.cos(m.yaw) * step;
  return false;
}

export class Tomb {
  readonly mummies: Mummy[] = [];
  readonly traps: CustomSolid[] = [];
  private lastHit = new Map<string, number>();
  readonly impacts = new Map<string, ArrowHit>();
  arrowDirection = 0;
  arrowYaw = 0;
  damage = 0;
  carLength = vehicleLength(PARTS);

  constructor(
    solids: readonly CustomSolid[],
    private spawn?: Point,
  ) {
    for (const s of solids) {
      if (s.id.startsWith("coffin-"))
        this.mummies.push({
          home: s,
          x: s.x,
          z: s.z,
          yaw: s.yaw ?? 0,
          trail: [],
          pathHome: [],
          returning: false,
          walked: 0,
        });
      if (s.id.startsWith("arrows-") || s.id.startsWith("spikes-"))
        this.traps.push(s);
    }
  }

  onDeath(spawn: Point) {
    this.spawn = spawn;
    this.damage = this.arrowDirection = 0;
    for (const m of this.mummies) {
      if (m.wake === undefined) continue;
      // Discard the wreck's trail, keeping only passage turns already visited.
      m.trail.length = 0;
      m.returning = true;
      m.pathHome = m.pathHome.filter(
        (p) => distance(p, spawn) > 2 * this.carLength,
      );
    }
  }

  private walkHome(m: Mummy, dt: number) {
    let goal = m.pathHome.at(-1) ?? m.home;
    const spawn = this.spawn!;
    const dx = m.x - spawn.x,
      dz = m.z - spawn.z;
    const radius = 2 * this.carLength;
    const gap = distance(m, spawn);
    // When the way back crosses the checkpoint, walk around it. Keep the
    // detour as a waypoint so we don't alternate headings at the boundary.
    if (
      gap > 0 &&
      gap < radius &&
      distance(goal, spawn) >= radius &&
      dx * (goal.x - m.x) + dz * (goal.z - m.z) < 0
    ) {
      const side = dx * (goal.z - m.z) > dz * (goal.x - m.x) ? 1 : -1;
      const scale = (side * radius) / gap;
      goal = { x: m.x - scale * dz, z: m.z + scale * dx };
      m.pathHome.push(goal);
    }
    if (advance(m, goal, WALK_SPEED * dt)) {
      if (m.pathHome.length) m.pathHome.pop();
      else {
        m.yaw = m.home.yaw ?? 0;
        m.walked = 0;
      }
    }
  }

  // Both the respawn countdown and final wreck pass no chase target.
  stepMummies(time: number, dt: number, player?: Position) {
    const canStart =
      player && (!this.spawn || distance(player, this.spawn) >= this.carLength);
    for (const m of this.mummies) {
      if (m.wake === undefined) {
        const yaw = m.home.yaw ?? 0,
          size = m.home.h / 10;
        const dx = player ? player.x - m.home.x : 0,
          dz = player ? player.z - m.home.z : 0;
        if (
          canStart &&
          Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 10 * size &&
          Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < 40 * size
        )
          m.wake = time;
        continue;
      }
      if (m.returning) {
        if (!canStart || distance(m, player) > 2 * this.carLength) {
          this.walkHome(m, dt);
          continue;
        }
        m.returning = false;
      }
      if (!player) continue;
      const tail = m.trail.at(-1);
      if (!tail || distance(tail, player) > 3)
        m.trail.push({ x: player.x, z: player.z });
      if (time < m.wake + 0.5) continue;
      // Follow the driven line around corners, then retrace it on a lost life.
      const goal = m.trail[0];
      if (advance(m, goal, dt * CHASE_SPEED)) {
        m.trail.shift();
        if (distance(goal, m.pathHome.at(-1) ?? m.home) > 3)
          m.pathHome.push(goal);
      }
      if (
        distance(m, player) < (4 * m.home.h) / 10 &&
        player.y < m.home.y + 0.2 * m.home.h
      )
        this.damage = 1;
    }
  }

  step(p: Position, time: number, dt: number) {
    this.damage = 0;
    this.arrowDirection = 0;
    this.stepMummies(time, dt, p);
    for (const s of this.traps) {
      if ((this.lastHit.get(s.id) ?? -2) + 1.1 > time) continue;
      const arrows = s.id.startsWith("arrows-");
      const shot = arrows ? arrowFlight(time, s) : undefined;
      const height = shot ? 0 : spikeHeight(time);
      const a = s.yaw ?? 0,
        scale = s.h / 0.04,
        dx = p.x - s.x,
        dz = p.z - s.z;
      const x = dx * Math.cos(a) - dz * Math.sin(a),
        z = dx * Math.sin(a) + dz * Math.cos(a);
      const y = (p.y - s.y + s.h / 4) / scale;
      const hit = shot
        ? shot.flying &&
          Math.abs(z) < 2.75 * scale &&
          Math.abs(x - (shot.x - s.x)) < 4.5 * scale &&
          Math.abs(y - 2) < 2
        : Math.abs(x) < s.w / 2 + 1 &&
          Math.abs(z) < s.d / 2 + 1 &&
          height > 0 &&
          y < height + 1.4 &&
          y >= -1;
      if (hit) {
        if (shot) {
          this.arrowDirection = shot.direction;
          this.arrowYaw = s.yaw ?? 0;
          this.impacts.set(s.id, {
            volley: shot.volley,
            time,
            direction: shot.direction,
            x: (shot.x - s.x) / scale,
          });
        }
        this.lastHit.set(s.id, time);
        this.damage = Math.max(this.damage, arrows ? 0.5 : 1);
      }
    }
  }
}
