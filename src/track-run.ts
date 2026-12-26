import { prizeTraps, type Trap } from "./prize-traps";
import { RaceGifts, GIFT_RADIUS, GOLD_GIFT_RADIUS } from "./race-gifts";
import { Tour } from "./tours/tour";
import type { Track, Point, Checkpoint } from "./tracks";
export const DEFAULT_FALL_Y = -15;
export type Position = Point & { y: number };
export type Medal = "bronze" | "silver" | "gold";
export function medalFor(time: number, medals: Track["medals"]): Medal | null {
  if (!Number.isFinite(time) || time < 0) return null;
  return time <= medals.gold
    ? "gold"
    : time <= medals.silver
      ? "silver"
      : time <= medals.bronze
        ? "bronze"
        : null;
}
export function crossesGate(a: Position, b: Position, g: Checkpoint, radius?: number) {
  const before = (a.x - g.x) * g.nx + (a.z - g.z) * g.nz,
    after = (b.x - g.x) * g.nx + (b.z - g.z) * g.nz;
  if (before >= 0 || after < 0) return false;
  const t = -before / (after - before),
    x = a.x + (b.x - a.x) * t - g.x,
    z = a.z + (b.z - a.z) * t - g.z,
    y = a.y + (b.y - a.y) * t - g.y;
  if (radius !== undefined) return Math.hypot(x, z, y) <= radius;
  return (
    Math.abs(-x * g.nz + z * g.nx) <= g.width / 2 &&
    Math.abs(y) <= g.height / 2
  );
}
export function segmentDistance(a: Position, b: Position, p: Position) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    length = dx * dx + dy * dy + dz * dz;
  const t = length
    ? Math.max(
        0,
        Math.min(
          1,
          ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / length,
        ),
      )
    : 0;
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y, a.z + dz * t - p.z);
}
/** Swept collect radius for gold stars, shared by the run and the views. */
export const GOLD_STAR_RADIUS = 4;
/** Swept collect radius for wings pickups. */
export const WINGS_RADIUS = 5;
export type Lives = number | "unlimited";
/** Invalid settings fall back to one life. */
export function clampLives(lives: unknown): Lives {
  if (lives === "unlimited") return lives;
  if (typeof lives !== "number" || !Number.isInteger(lives)) return 1;
  return Math.max(1, Math.min(5, lives));
}
/**
 * Death-to-respawn pacing, in run seconds: the destruction animation plays
 * out uninterrupted first, then LIFE LOST fades in with the countdown.
 */
export const DEATH_ANIMATION = 0.5;
export const RESPAWN_COUNTDOWN = 3;
/** Respawn transform: last crossed gate, or spawn with none crossed. */
export function respawnPose(
  track: Track,
  checkpointsCrossed: number,
): Position & { yaw: number } {
  const gate = track.checkpoints[checkpointsCrossed - 1];
  if (!gate) {
    const s = track.spawn;
    return { x: s.x, y: s.y, z: s.z, yaw: s.yaw };
  }
  return { x: gate.x, y: gate.y, z: gate.z, yaw: gate.yaw ?? Math.atan2(gate.nx, gate.nz) };
}
export class TrackRun {
  readonly tour?: Tour;
  readonly gifts: RaceGifts;
  readonly traps: Trap[];
  status: "running" | "completed" | "failed" = "running";
  reason: "timeout" | "wrecked" | null = null;
  elapsed = 0;
  checkpoint = 0;
  /** Elapsed time at each checkpoint crossing, one entry per checkpoint. */
  splits: number[] = [];
  collected = new Set<string>();
  /** Elapsed time of the most recent arena collection. */
  collectElapsed = 0;
  /** Gold-star ids banked this run; stars never gate completion. */
  stars = new Set<string>();
  /** Wings equipped this run; wingsAt stamps the collect time. */
  wings = false;
  wingsAt: number | null = null;
  destroyed = new Set<string>();
  bounced = false;
  ringDone = false;
  ringsDone = new Set<number>();
  lives: Lives;
  /** Lives spent so far this run. */
  respawns = 0;
  /** Set on a survived wreck/fall; the sim consumes it by respawning. */
  respawnRequested = false;
  /** Run elapsed at a survived wreck; null while driving or after respawn. */
  diedAt: number | null = null;
  /** Run elapsed when the delayed respawn fires; null while driving. */
  respawnAt: number | null = null;
  /** True between a survived wreck and its respawn. */
  get awaitingRespawn(): boolean {
    return this.diedAt !== null;
  }
  /** Seconds until respawn, or null while driving. */
  respawnIn(): number | null {
    if (this.diedAt === null || this.respawnAt === null) return null;
    return Math.max(0, this.respawnAt - this.elapsed);
  }
  constructor(
    readonly track: Track,
    readonly variant = "default",
    lives: Lives = 1,
  ) {
    this.lives = clampLives(lives);
    this.gifts = new RaceGifts(track, variant);
    this.traps = prizeTraps(track, this.gifts.bonus);
    this.tour = Tour.forTrack(track) ?? Tour.forPrefabs(track);
  }
  step(
    dt: number,
    previous: Position,
    current: Position,
    integrity: number,
    flags: {
      holdFinish?: boolean;
      finishRadius?: number;
      landed?: boolean;
      sinking?: boolean;
      liquidBelow?: boolean;
      loopCompleted?: boolean;
      bounced?: boolean;
      destroyed?: string[];
    } = {},
  ) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.status !== "running") {
      // Freeze the result while the wreck camera follows the aftermath.
      if (this.reason === "wrecked") this.tour?.tomb?.stepMummies(this.elapsed, dt);
      return;
    }
    this.elapsed += dt;
    if (this.tour) this.tour.lastHit = this.tour.reward = undefined;
    if (this.diedAt !== null) {
      // Death window: the world keeps simulating, but the wreck banks
      // nothing until the countdown runs out and the sim respawns it.
      this.tour?.tomb?.stepMummies(this.elapsed, dt);
      if (this.respawnAt !== null && this.elapsed >= this.respawnAt) {
        this.respawnRequested = true;
        this.diedAt = null;
        this.respawnAt = null;
      }
      return;
    }
    const belowCourse = current.y < (this.track.custom?.fallY ?? DEFAULT_FALL_Y);
    if (integrity <= 0 || (belowCourse && !flags.sinking && !flags.liquidBelow)) {
      this.tour?.tomb?.onDeath(respawnPose(this.track, this.checkpoint));
      if (this.lives === "unlimited" || this.lives > 1) {
        if (this.lives !== "unlimited") this.lives--;
        this.respawns++;
        this.diedAt = this.elapsed;
        this.respawnAt = this.elapsed + DEATH_ANIMATION + RESPAWN_COUNTDOWN;
        return;
      }
      this.status = "failed";
      this.reason = "wrecked";
      return;
    }
    if (this.track.limit && this.elapsed > this.track.limit + 1e-6) {
      this.status = "failed";
      this.reason = "timeout";
      return;
    }
    if (flags.sinking) return;
    // The extra life belongs to this run. Respawning keeps the gift spent.
    for (const bonus of this.gifts.bonuses) {
      if (!bonus.taken && segmentDistance(previous, current, bonus) <= GOLD_GIFT_RADIUS * (bonus.size ?? 1)) {
        bonus.taken = true;
        if (this.lives !== "unlimited") this.lives++;
      }
    }
    if (this.elapsed > 5) for(const box of this.gifts.boxes){
      if(!box.taken && segmentDistance(previous,current,box)<=GIFT_RADIUS * (box.size ?? 1)){
        box.taken=true;
        this.gifts.count++;
        if(this.tour?.scene==="delivery"){
          const crate=this.tour.events.find(e=>e.asset==="crate" && !e.success);
          if(crate){crate.success=true;crate.time=this.elapsed;}
        }
      }
    }
    this.tour?.step(previous, current, this.elapsed, dt);
    if (flags.bounced) this.bounced = true;
    if (flags.destroyed)
      for (const id of flags.destroyed) this.destroyed.add(id);
    // Stars collect in every mode but never gate completion.
    for (const s of this.track.goldStars ?? [])
      if (
        !this.stars.has(s.id) &&
        segmentDistance(previous, current, s) <= GOLD_STAR_RADIUS * (s.resizeScale ?? 1)
      )
        this.stars.add(s.id);
    // First wings pickup equips flight for the rest of the run.
    if (!this.wings)
      for (const w of this.track.wings ?? [])
        if (segmentDistance(previous, current, w) <= WINGS_RADIUS * (w.scale ?? 1)) {
          this.wings = true;
          this.wingsAt = this.elapsed;
          break;
        }
    if (this.track.ring && this.bounced && !this.ringDone) {
      const r = this.track.ring;
      if (previous.z < r.z && current.z >= r.z) {
        const t = (r.z - previous.z) / (current.z - previous.z);
        const x = previous.x + (current.x - previous.x) * t;
        const y = previous.y + (current.y - previous.y) * t;
        if (Math.hypot(x - r.x, y - r.y) <= r.radius) this.ringDone = true;
      }
    }
    const customRings = this.track.rings ?? [];
    customRings.forEach((r, i) => {
      if (this.ringsDone.has(i)) return;
      if (previous.z < r.z && current.z >= r.z) {
        const t = (r.z - previous.z) / (current.z - previous.z);
        const x = previous.x + (current.x - previous.x) * t;
        const y = previous.y + (current.y - previous.y) * t;
        if (Math.hypot(x - r.x, y - r.y) <= r.radius) {
          this.ringsDone.add(i);
          this.collectElapsed = this.elapsed;
        }
      }
    });
    if (this.track.mode === "arena") {
      for (const p of this.track.collectibles)
        if (
          !this.collected.has(p.id) &&
          segmentDistance(previous, current, p) <= p.radius
        ) {
          this.collected.add(p.id);
          this.collectElapsed = this.elapsed;
        }
      if (this.collected.size === this.track.collectibles.length)
        this.status = "completed";
    } else if (this.track.mode === "demolition") {
      const targets = this.track.demolish ?? [];
      if (targets.length && targets.every((t) => this.destroyed.has(t.id)))
        this.status = "completed";
    } else {
      for (const p of this.track.collectibles)
        if (
          !this.collected.has(p.id) &&
          segmentDistance(previous, current, p) <= p.radius
        ) {
          this.collected.add(p.id);
          this.collectElapsed = this.elapsed;
        }
      while (this.checkpoint < this.track.checkpoints.length) {
        if (
          this.track.legacy &&
          ((!this.checkpoint && !flags.landed) ||
            (this.checkpoint === 2 && !flags.loopCompleted))
        )
          break;
        if (
          !crossesGate(
            previous,
            current,
            this.track.checkpoints[this.checkpoint],
            this.checkpoint === this.track.checkpoints.length - 1 ? flags.finishRadius : undefined,
          )
        )
          break;
        // Truncate first: live gate edits can rewind the checkpoint count.
        this.splits.length = Math.min(this.splits.length, this.checkpoint);
        this.checkpoint++;
        this.splits.push(this.elapsed);
      }
      if (
        !flags.holdFinish &&
        this.checkpoint === this.track.checkpoints.length &&
        (!this.track.ring || this.ringDone) &&
        customRings.every((r, i) => !r.goal || this.ringsDone.has(i))
      )
        this.status = "completed";
    }
    if (
      this.status === "running" &&
      this.track.limit &&
      this.elapsed >= this.track.limit - 1e-6
    ) {
      this.status = "failed";
      this.reason = "timeout";
    }
  }
  snapshot() {
    return {
      trackId: this.track.id,
      variant: this.variant,
      status: this.status,
      reason: this.reason,
      elapsed: this.elapsed,
      checkpoint: this.checkpoint,
      checkpointCount: this.track.checkpoints.length,
      splits: [...this.splits],
      collected: [...this.collected],
      collectibleCount: this.track.collectibles.length,
      collectElapsed: this.collectElapsed,
      stars: [...this.stars],
      starCount: (this.track.goldStars ?? []).length,
      wings: this.wings,
      wingsAt: this.wingsAt,
      destroyed: [...this.destroyed],
      demolishCount: this.track.demolish?.length ?? 0,
      bounced: this.bounced,
      lives: this.lives,
      respawns: this.respawns,
      diedAt: this.diedAt,
      respawnAt: this.respawnAt,
      respawnIn: this.respawnIn(),
      ringDone: this.ringDone,
      ringsDone: [...this.ringsDone],
      ringCount: (this.track.rings ?? []).length,
      remaining: this.track.limit
        ? Math.max(0, this.track.limit - this.elapsed)
        : null,
      medal:
        this.status === "completed"
          ? medalFor(this.elapsed, this.track.medals)
          : null,
    };
  }
}
