import { isLiquid, slab, type Slab } from "../src/road-surface";
import { type Trap, touching } from "../src/prize-traps";
import { courseSolids } from "../src/course";
import { arenaSolids } from "../src/arena";
import { routeSolids } from "../src/routes";
import { DUNGEON_STRIKE } from "../src/dungeon-hazards";
import { PARTS } from "../src/damage";
import { touches, allowsDamage } from "../src/contacts";
import type { Track } from "../src/tracks";
import type { Position } from "../src/track-run";
import { GOLD_STAR_RADIUS } from "../src/track-run";
import { GOLD_GIFT_RADIUS } from "../src/race-gifts";
import { FRAGILE_ICE_SIZE } from "../src/fragile-ice";

const ride = -Math.min(...PARTS.map((p) => p.pos[1] - p.size[1] / 2));
export const truckHeight =
  ride + Math.max(...PARTS.map((p) => p.pos[1] + p.size[1] / 2));
const runup = 30;
const stride = 0.5;
type Pickup = Position & { resizeScale?: number };

// The first heading of a viable triple can be anywhere, including just before
// north. Taking the next eligible angle greedily leaves the most room for #3.
export function threeApproaches(headings: number[]) {
  for (const start of headings) {
    const second = headings.find((a) => a > start + 15);
    if (second === undefined) break;
    const third = headings.find((a) => a > second + 15 && a < start + 345);
    if (third !== undefined) return [start, second, third];
  }
}

export function approaches(
  track: Track,
  pickup: Pickup,
  kind: "gift" | "star",
  guards: Trap[] = [],
) {
  const surfaces: Slab[] = track.legacy
    ? [...routeSolids(), ...arenaSolids()]
    : [...courseSolids(track)];
  const permanentCount = surfaces.length;
  const near = (p: { x: number; z: number }, extra = 0) =>
    Math.hypot(p.x - pickup.x, p.z - pickup.z) <= runup + extra;
  const traps: ((p: Position) => boolean)[] = [];
  for (const trap of guards) {
    if (trap.damage > 0.2 && near(trap.origin, 24))
      traps.push((q) => touching(trap, q));
  }
  for (const p of track.custom?.prefabs ?? []) {
    const scale = p.resizeScale ?? 1;
    if (!near(p, 16 * scale)) continue;
    if (
      (p.kind === "rickety-plank" || p.kind === "fragile-ice") &&
      p.enableHitbox !== false
    )
      surfaces.push({
        ...p,
        y: (p.y ?? 0) - 0.13 * scale,
        w: FRAGILE_ICE_SIZE * scale,
        d: FRAGILE_ICE_SIZE * scale,
        h: 0.3 * scale,
      });
    if (p.enableHurtbox === false) continue;
    const strike = DUNGEON_STRIKE[p.kind as keyof typeof DUNGEON_STRIKE];
    if (strike && p.kind !== "kraken-tentacle")
      traps.push(
        (q) =>
          allowsDamage(p, q) &&
          Math.abs(q.y - (p.y ?? 0) - 1.5 * scale) <= 4 * scale &&
          (q.x - p.x) ** 2 + (q.z - p.z) ** 2 <= (strike.radius * scale) ** 2,
      );
    if (["gift-crusher", "nitro-barrel", "tnt-pile"].includes(p.kind))
      traps.push((q) => touches(p, q));
  }
  const floors: ReturnType<typeof slab>[] = [];
  const walls: ReturnType<typeof slab>[] = [];
  const unstable: ReturnType<typeof slab>[] = [];
  for (const [index, s] of surfaces.entries()) {
    if (!near(s, Math.hypot(s.w, s.d, s.h) / 2)) continue;
    const top = slab(s);
    if (s.kind === "lava" || isLiquid(s)) {
      if (s.enableHurtbox !== false)
        traps.push(
          (q) => top(q.x, q.z) >= q.y - ride - 0.05 && s.y - s.h / 2 < q.y + 1,
        );
    } else if (s.kind !== "trigger" && s.enableHitbox !== false) {
      floors.push(top);
      if (index >= permanentCount) unstable.push(top);
      if (["barrier", "container", "support", "grandstand"].includes(s.kind))
        walls.push((x, z) => {
          const y = top(x, z);
          return y - s.h < pickup.y + 1.4 ? y : -Infinity;
        });
    }
  }
  const floor = (x: number, z: number, ceiling: number) => {
    let y = -Infinity;
    for (const f of floors) {
      const h = f(x, z);
      if (h <= ceiling && h > y) y = h;
    }
    return y;
  };
  // A route that needs a collapsing plank above a drop or a breakable
  // ice sheet above freezing water isn't a safe straight approach. Keep
  // counting tiles backed by a driveable slab at the same elevation.
  if (unstable.length) {
    const permanent = floors.slice(0, floors.length - unstable.length);
    traps.push((q) => {
      const y = q.y - ride;
      return (
        unstable.some((top) => Math.abs(top(q.x, q.z) - y) < 0.01) &&
        !permanent.some((top) => Math.abs(top(q.x, q.z) - y) <= 0.7)
      );
    });
  }
  const base = floor(pickup.x, pickup.z, pickup.y + 0.1);
  const elevated =
    kind === "star" && Number.isFinite(base) && pickup.y >= base + truckHeight;
  const radius =
    kind === "star"
      ? GOLD_STAR_RADIUS * (pickup.resizeScale ?? 1)
      : GOLD_GIFT_RADIUS;
  const directions: number[] = [];
  if (!elevated) {
    // Search from the pickup out to a five-truck-length run-up. Work back
    // from the first possible collection point. A hazard beyond pickup is
    // no protection. Count a timed trap's footprint even when it can be timed.
    const q = { x: 0, y: 0, z: 0 };
    next: for (let angle = 0; angle < 360; angle++) {
      const dx = Math.sin((angle * Math.PI) / 180),
        dz = Math.cos((angle * Math.PI) / 180);
      // A car at the lip of a jump may be in range without ever driving
      // under the pickup. Find the outermost collectable patch first.
      let last = base,
        first = -1;
      for (let d = radius; d >= -1e-6; d -= 0.25) {
        const y = floor(pickup.x + dx * d, pickup.z + dz * d, pickup.y + 0.25);
        if (d * d + (y + ride - pickup.y) ** 2 <= radius * radius) {
          first = Math.sqrt(radius * radius - (y + ride - pickup.y) ** 2);
          last = y;
          break;
        }
      }
      if (first < 0) continue;
      for (let d = first; d <= runup; d += stride) {
        q.x = pickup.x + d * dx;
        q.z = pickup.z + d * dz;
        const y = floor(q.x, q.z, last + 0.7);
        if (!Number.isFinite(y) || Math.abs(y - last) > 0.7) continue next;
        q.y = y + ride;
        last = y;
        for (const wall of walls) if (wall(q.x, q.z) > y + 0.7) continue next;
        for (const hazard of traps) if (hazard(q)) continue next;
      }
      directions.push(angle);
    }
  }
  return { elevated, base, directions, triple: threeApproaches(directions) };
}
