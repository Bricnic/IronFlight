import { arenaSolids } from "./arena";
import { courseSolids } from "./course";
import { routeSolids } from "./routes";
import { isLiquid, slab, type Slab } from "./road-surface";
import type { Track } from "./tracks";
import type { Position } from "./track-run";
import type { CustomPrefab } from "./custom-level";
import { isPrizeTrap } from "./tours/prefabs";

// Bearings in degrees from +Z. Crossings need timing. Rails leave a
// straight driving lane, with staggered rows pinching alternate sides.
type Pattern = "rails" | "stagger" | "cross" | "shore";
type Layout = [bearing: number, pattern: Pattern];
const layouts: Record<string, { gift?: Layout; star?: Layout }> = {
  "triple-loop": { gift: [0, "cross"], star: [0, "rails"] },
  "foundry-run": { gift: [173, "cross"], star: [0, "cross"] },
  "skyline-circuit": { gift: [151, "cross"], star: [135, "cross"] },
  "scrapyard-sweep": { gift: [178, "cross"], star: [2, "stagger"] },
  "inferno-vault": { gift: [62, "cross"], star: [77, "cross"] },
  "canyon-plunge": { gift: [0, "cross"], star: [170, "cross"] },
  "haunted-hollow": { gift: [160, "cross"], star: [71, "rails"] },
  "sky-slide": { gift: [0, "cross"] },
};

export type Plate = Position & { phase: number };
export type Trap = {
  size?: number;
  invisible?: boolean;
  origin: Position;
  yaw: number;
  plates: Plate[];
  damage: number;
  period: number;
  launchHeights?: number;
  latched: boolean;
  style: "ice" | "piston" | "teeth";
};

// The collision window and extension of the rendered teeth use the same clock.
export function extension(time: number, period: number, phase: number) {
  const t = (time + phase) % period;
  return Math.max(0, Math.min(1, (t - 1.55) / 0.18, (period - t) / 0.27));
}
export function touching(trap: Trap, p: Position, time?: number) {
  const size = trap.size ?? 1;
  if (
    Math.abs(p.x - trap.origin.x) > 24 * size ||
    Math.abs(p.z - trap.origin.z) > 24 * size
  )
    return false;
  const c = Math.cos(trap.yaw),
    s = Math.sin(trap.yaw);
  for (const plate of trap.plates) {
    const dx = p.x - plate.x,
      dz = p.z - plate.z;
    // One two-metre square plus the footprint of the truck.
    if (
      Math.abs(dx * c - dz * s) > 1.55 + size ||
      Math.abs(dx * s + dz * c) > 2 + size ||
      p.y - plate.y > 1.05 + 2.2 * size ||
      p.y < plate.y - 0.25
    )
      continue;
    if (time === undefined || extension(time, trap.period, plate.phase) > 0.5)
      return true;
  }
  return false;
}

export function placedTrap(
  p: CustomPrefab,
  origin: Position = { x: p.x, y: p.y ?? 1.9, z: p.z },
): Trap {
  const yaw = p.yaw ?? 0,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    size = p.resizeScale ?? 1;
  const style =
    p.kind === "prize-ice"
      ? "ice"
      : p.kind === "prize-piston"
        ? "piston"
        : "teeth";
  const plates = (p.variant?.plates ?? [[0, -1.9, 0, 0]]).map(
    ([x, y, z, phase]) => ({
      x: origin.x + size * (x * c + z * s),
      y: origin.y + size * y,
      z: origin.z + size * (z * c - x * s),
      phase,
    }),
  );
  return {
    origin,
    yaw,
    plates,
    size,
    style,
    period: p.variant?.period ?? 3.1,
    latched: false,
    invisible: p.invisible,
    damage: style === "piston" ? 0.5 : 1,
    launchHeights: style === "piston" ? 3 : undefined,
  };
}
export function prizeTraps(track: Track, gift?: Position): Trap[] {
  if (track.custom) {
    const prizes = [gift, ...(track.goldStars ?? [])];
    return track.custom.prefabs
      .filter((p) => isPrizeTrap(p.kind) && p.enableHurtbox !== false)
      .map((p) =>
        placedTrap(
          p,
          prizes.find((a) => a && p.x === a.x && p.z === a.z && p.y === a.y),
        ),
      );
  }
  const config = layouts[track.id];
  if (!config || !gift) return [];
  const surfaces: Slab[] = track.legacy
    ? [...routeSolids(), ...arenaSolids()]
    : courseSolids(track);
  const traps: Trap[] = [];
  const starts = [track.spawn, ...track.checkpoints];
  function build(origin: Position, [bearing, pattern]: Layout, bonus: boolean) {
    const yaw = (bearing * Math.PI) / 180,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const plates: Plate[] = [];
    const floors = surfaces
      .filter(
        (t) =>
          t.enableHitbox !== false &&
          Math.min(t.w, t.d) > 1 &&
          !isLiquid(t) &&
          ![
            "lava",
            "trigger",
            "barrier",
            "container",
            "lamp",
          ].includes(t.kind) &&
          Math.hypot(t.x - origin.x, t.z - origin.z) <
            24 + Math.hypot(t.w, t.d, t.h) / 2,
      )
      .map(slab);
    function put(w: number, d: number, phase: number) {
      const x = origin.x + w * c + d * s,
        z = origin.z - w * s + d * c;
      // Seat each section on the actual bank or ramp. Never bridge voids or
      // embed a trap in the storey below the prize.
      let y = -Infinity;
      for (const floor of floors) {
        const h = floor(x, z);
        if (h > y && h <= origin.y + 0.6) y = h;
      }
      if (!Number.isFinite(y) || y < origin.y - 4.5) return;
      // Never place teeth under a start or a checkpoint respawn.
      if (
        starts.some(
          (p) =>
            Math.abs(y + 1.9 - p.y) < 2.3 &&
            Math.abs((p.x - x) * c - (p.z - z) * s) < 2.85 &&
            Math.abs((p.x - x) * s + (p.z - z) * c) < 3.3,
        )
      )
        return;
      plates.push({ x, y, z, phase });
    }
    if (pattern === "shore") {
      // North Pole Summit's lake stays breakable. Seat the teeth on dry land.
      for (let j = -4; j <= 4; j++)
        for (const side of [-1, 1]) {
          put(j * 2 + 1.8, side * 9 + 1.8, 0.3);
          put(side * 9 + 1.8, j * 2 + 1.8, 0.6);
        }
    } else if (pattern === "cross") {
      for (let row = -1; row <= 1; row++)
        for (let i = bonus ? 0 : -3; i <= (bonus ? 0 : 3); i++)
          put(i * 2, row * 4, row * 0.18 + 0.2);
    } else {
      for (let j = -9; j <= 9; j++)
        for (const side of [-1, 1]) {
          const offset = pattern === "stagger" ? Math.sin(j * 0.62) * 0.62 : 0;
          const w =
            (track.custom?.underground && !bonus ? 4.96 : 4.25) * side + offset;
          const before = plates.length;
          put(
            w,
            2 * j,
            pattern === "stagger"
              ? (side === 1 ? 0.85 : 0) + 0.04 * (j + 9)
              : 0.65,
          );
          // If a checkpoint interrupts the row, continue it outside the gate.
          if (
            plates.length === before &&
            starts.some((p) => Math.hypot(origin.x - p.x, origin.z - p.z) < 9)
          ) {
            put(11 * side, 2 * j, 0.2);
          }
        }
    }
    const style =
      /winter|sleigh|tinsel|mistletoe|nutcracker|north-pole|sky-slide|cirrus|rainbow|tempest|thunderhead/.test(
        track.id,
      )
        ? "ice"
        : /space|airlock|solar|station|reactor|docking|crater|meteor|gear|piston|mechanism|spring|clock|grid|synth|rooftop|midnight|circuit|memory|firewall|sector|exception|kernel|foundry|machine|chompworks|scrapyard|shipyard|booster|blender|stove|sink|countertop/.test(
              track.id,
            )
          ? "piston"
          : "teeth";
    if (plates.length)
      traps.push({
        origin,
        yaw,
        plates,
        damage: style === "piston" ? 0.5 : 1,
        launchHeights: style === "piston" ? 3 : undefined,
        period: bonus ? 3.65 : 3.1,
        latched: false,
        style,
      });
  }
  if (config.gift) build(gift, config.gift, true);
  if (config.star)
    for (const star of track.goldStars ?? []) build(star, config.star, false);
  return traps;
}
