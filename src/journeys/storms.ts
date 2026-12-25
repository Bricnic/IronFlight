import { Vector3 } from "three";
import { DT } from "../clock";
import { vehicleLength, PARTS } from "../damage";
import type { Position } from "../track-run";
import type { Simulation } from "../simulation";
import type { Chase } from "./chase";

export const STORM_RADIUS = 3 * vehicleLength(PARTS);
export const FLOCK_SIZE = 7;
const delay = () => Math.ceil((0.3 + 0.7 * Math.random()) / DT);
const { sin, cos } = Math;

export function stormCells(cliff: number, goal: Vector3) {
  // Leave room for takeoff and the final approach, weaving between the roosts.
  return [1, -1, 1, -1, 1].map(
    (side, i) =>
      new Vector3(
        side * 11,
        goal.y + i - 2,
        cliff + (goal.z - cliff) * (0.16 + i * 0.16),
      ),
  );
}
export type Strike = { cell: Vector3; point: Vector3; at: number };
type Fallen = { start: Vector3; at: number };

// The view and bolt selection share the same winged formation. Only birds
// physically inside a cell can be struck. Each slot returns behind the flock.
export class Storms {
  readonly cells: Vector3[];
  readonly fallen = new Map<number, Fallen>();
  readonly birds = Array.from({ length: FLOCK_SIZE }, () => new Vector3());
  playerStrike?: Strike;
  birdStrike?: Strike;
  inside?: Vector3;
  private playerTicks = 0;
  private flockTicks = 0;
  private candidates: number[] = [];
  constructor(readonly chase: Chase) {
    this.cells = stormCells(chase.cliff, chase.goal);
  }
  reset() {
    this.playerTicks = this.flockTicks = 0;
    this.inside = this.birdStrike = this.playerStrike = undefined;
    this.fallen.clear();
  }
  private contact(p: Position) {
    return this.cells.find((v) => v.distanceToSquared(p) <= STORM_RADIUS ** 2);
  }
  formation(i: number, out: Vector3, time: number) {
    const c = this.chase;
    const side = i % 2 ? 1 : -1;
    const a = Math.min(1, c.flight / 2.2);
    const incoming = 1 - a * a * (3 - 2 * a);
    return out.set(
      c.x * 0.9 +
        side * (8 + 4 * (i % 3) + incoming * 12) +
        sin(time * 1.5 + i) * 3,
      c.height - 1 + 2 * cos(i + time * 2) + incoming * 9,
      c.lead - i * 4 - incoming * 14,
    );
  }
  step(s: Simulation, car: Position) {
    const now = this.chase.elapsed;
    this.inside = this.contact(car);
    if (!this.inside) this.playerTicks = 0;
    else {
      if (!this.playerTicks) this.playerTicks = delay();
      if (--this.playerTicks === 0) {
        this.playerStrike = {
          cell: this.inside,
          point: new Vector3().copy(car),
          at: now,
        };
        s.applyHazardDamage("thundercloud", 0.3, { random: 1 });
      }
    }
    this.candidates.length = 0;
    this.birds.forEach((pos, i) => {
      this.formation(i, pos, now);
      const hit = this.fallen.get(i);
      if (hit && now - hit.at >= 3.75) this.fallen.delete(i);
      if (!this.fallen.has(i) && this.contact(pos)) this.candidates.push(i);
    });
    if (!this.candidates.length) this.flockTicks = 0;
    else {
      if (!this.flockTicks) this.flockTicks = delay();
      if (--this.flockTicks === 0) {
        const index =
          this.candidates[Math.floor(Math.random() * this.candidates.length)];
        const point = this.birds[index].clone();
        this.fallen.set(index, { start: point, at: now });
        this.birdStrike = { cell: this.contact(point)!, point, at: now };
      }
    }
  }
}
