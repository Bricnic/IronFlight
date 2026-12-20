import { arenaSolids } from "./arena";
import { courseSolids } from "./course";
import { routeSolids } from "./routes";
import { slab, type Slab } from "./road-surface";
import type { Track } from "./tracks";
import type { Position } from "./track-run";

// Bearings in degrees from +Z. Crossings need timing. Rails leave a
// straight driving lane, with staggered rows pinching alternate sides.
type Pattern = "rails" | "stagger" | "cross" | "shore";
type Layout = [
  bearing: number,
  pattern: Pattern,
  impact?: { damage: number; launchHeights: number },
];
const layouts: Record<string, { gift?: Layout; star?: Layout }> = {
  "triple-loop": { gift: [0, "cross"], star: [0, "rails"] },
  "foundry-run": { gift: [173, "cross"], star: [0, "cross"] },
  "skyline-circuit": { gift: [151, "cross"], star: [135, "cross"] },
  "scrapyard-sweep": { gift: [178, "cross"], star: [2, "stagger"] },
  "inferno-vault": { gift: [62, "cross"], star: [77, "cross"] },
  "canyon-plunge": { gift: [0, "cross"], star: [170, "cross"] },
  "haunted-hollow": { gift: [160, "cross"], star: [71, "rails"] },
  "sky-slide": { gift: [0, "cross"] },
  "custom:fairground": { star: [175, "cross"] },
  "custom:dungeon": { star: [171, "stagger"] },
  "custom:jurassic-junction": { gift: [90, "cross"], star: [111, "rails"] },
  "custom:emberfall-causeway": { gift: [168, "cross"], star: [93, "stagger"] },
  "custom:chompworks": { gift: [93, "cross"], star: [178, "rails"] },
  "custom:machine-gauntlet": { star: [3, "cross"] },
  "custom:amber-undertow": { gift: [6, "cross"], star: [163, "cross"] },
  "custom:fireside-sonata": { gift: [91, "cross"], star: [35, "stagger"] },
  "custom:booster-gap": { star: [18, "rails"] },
  "custom:evil-tube-run": { gift: [13, "cross"], star: [2, "stagger"] },
  "custom:slime-surge": { gift: [164, "cross"] },
  "custom:ring-chase": { star: [45, "cross"] },
  "custom:block-party": { gift: [0, "cross"], star: [0, "cross"] },
  "custom:volcano-loop": { star: [138, "stagger"] },
  "custom:toybox-road": { star: [91, "cross"] },
  "custom:gumdrop-meadows": { star: [0, "cross"] },
  "custom:lollipop-loop": { star: [33, "rails"] },
  "custom:peppermint-pass": { star: [0, "cross"] },
  "custom:chocolate-chasm": { star: [3, "cross"] },
  "custom:sugar-rush-summit": { star: [90, "stagger"] },
  "custom:tinsel-town": { star: [64, "cross"] },
  "custom:mistletoe-mile": { star: [6, "cross"] },
  "custom:nutcracker-run": { gift: [74, "cross"], star: [90, "rails"] },
  "custom:sleigh-bell-sprint": { gift: [0, "cross"], star: [0, "cross"] },
  "custom:north-pole-summit": { gift: [0, "shore"], star: [41, "cross"] },
  "custom:tabletop-brawl": { star: [165, "stagger"] },
  "custom:sharkbite-run": { star: [14, "cross"] },
  "custom:rock-and-roll": { star: [76, "cross"] },
  "custom:shipyard": { star: [73, "rails"] },
  "custom:spider-hollow": { star: [7, "cross"] },
  "custom:screwball-run": { star: [90, "rails"] },
  "custom:birthday-cake-circuit": { gift: [43, "cross"] },
  "custom:birthday-table-loop": { gift: [20, "cross"] },
  "custom:bouncy-house": { gift: [1, "rails"] },
  "custom:mystic-caverns": { star: [22, "rails"] },
  "custom:firefly-grotto": { gift: [86, "cross"], star: [64, "cross"] },
  "custom:lavabridge-abyss": { star: [85, "cross"] },
  "custom:airlock-approach": { star: [9, "rails"] },
  "custom:station-ring": { star: [63, "stagger"] },
  "custom:solar-array": { star: [86, "rails"] },
  "custom:reactor-core": { star: [0, "rails"] },
  "custom:docking-bay": { star: [177, "rails"] },
  "custom:crater-field": { star: [90, "stagger"] },
  "custom:meteor-storm": { star: [80, "rails"] },
  "custom:hot-heels": { gift: [1, "cross"], star: [87, "rails"] },
  "custom:peak-danger": { gift: [0, "cross"], star: [56, "cross"] },
  "custom:figure-eight-inferno": { star: [132, "rails"] },
  "custom:double-serpent": { star: [30, "stagger"] },
  "custom:spiral-ascent": { gift: [117, "cross"], star: [168, "rails"] },
  "custom:caldera-rim": { star: [176, "stagger"] },
  "custom:ember-falls": { star: [90, "rails"] },
  "custom:jungle-gate-run": { star: [11, "rails"] },
  "custom:boulder-alley": { star: [171, "stagger"] },
  "custom:quicksand-crossing": { star: [8, "rails"] },
  "custom:sunken-shrine": { star: [9, "stagger"] },
  "custom:canyon-dust-run": { star: [0, "stagger"] },
  "custom:gold-mine-gauntlet": { star: [3, "rails"] },
  "custom:train-crossing": { star: [14, "stagger"] },
  "custom:palm-shore-sprint": { star: [0, "rails"] },
  "custom:cannon-cove": { gift: [2, "cross"], star: [0, "stagger"] },
  "custom:kraken-wharf": { gift: [0, "cross"], star: [0, "rails"] },
  "custom:dead-mans-cay": { gift: [87, "cross"], star: [0, "stagger"] },
  "custom:buccaneer-bay-dream": { gift: [0, "cross"] },
  "custom:cirrus-sprint": { gift: [0, "cross"], star: [0, "stagger"] },
  "custom:rainbow-span": { gift: [0, "cross"], star: [0, "rails"] },
  "custom:thunderhead-alley": { gift: [1, "cross"], star: [1, "stagger"] },
  "custom:tempest-spire": { gift: [90, "cross"], star: [0, "rails"] },
  "custom:cloud-kingdom-dream": { gift: [33, "cross"] },
  "custom:castle-gate-sprint": { star: [0, "rails"] },
  "custom:catapult-field": { star: [173, "stagger"] },
  "custom:dragon-pass": { star: [15, "rails"] },
  "custom:drawbridge-keep": { star: [7, "stagger"] },
  "custom:synthwave-strip": { star: [1, "stagger"] },
  "custom:laser-grid-lockdown": { star: [178, "rails"] },
  "custom:rooftop-run": { star: [3, "stagger"] },
  "custom:midnight-overdrive": { star: [1, "rails"] },
  "custom:blossom-boulevard": { star: [119, "rails"] },
  "custom:torii-turnpike": { star: [26, "stagger"] },
  "custom:koi-pond-crossing": { star: [179, "rails"] },
  "custom:lantern-alley": { star: [63, "cross"] },
  "custom:petal-storm-pass": { star: [103, "rails"] },
  "custom:summit-shrine-run": { star: [162, "stagger"] },
  "custom:barnyard-dash": { star: [57, "stagger"] },
  "custom:corn-maze-chase": { star: [0, "cross"] },
  "custom:mud-pit-run": { star: [0, "cross"] },
  "custom:harvest-haul": { star: [71, "stagger"] },
  "custom:silo-summit-sprint": { star: [7, "rails"] },
  "custom:coral-causeway": { star: [125, "rails"] },
  "custom:electric-eel-alley": { star: [174, "stagger"] },
  "custom:sunken-palace": { star: [163, "rails"] },
  "custom:abyssal-descent": { star: [79, "rails"] },
  "custom:leviathan-lair": { star: [6, "stagger"] },
  "custom:backyard-blitz": { star: [55, "stagger"] },
  "custom:ant-colony-assault": { star: [9, "rails"] },
  "custom:lily-pad-leap": { star: [16, "stagger"] },
  "custom:mantis-meadow": { star: [101, "stagger"] },
  "custom:firefly-hollow": { star: [174, "rails"] },
  "custom:gearshift": { star: [56, "rails"] },
  "custom:pendulum-panic": { star: [9, "stagger"] },
  "custom:piston-passage": { star: [16, "rails"] },
  "custom:midnight-mechanism": { star: [101, "rails"] },
  "custom:mainspring-mile": { star: [173, "stagger"] },
  "custom:bogglegook": { gift: [6, "cross"], star: [134, "cross"] },
  "custom:countertop-chaos": { star: [32, "rails"] },
  "custom:blender-bend": { star: [164, "stagger"] },
  "custom:sink-or-swim": { star: [164, "rails"] },
  "custom:stovetop-sprint": { star: [101, "rails"] },
  "custom:the-final-course": { star: [1, "stagger"] },
  "custom:circuit-breaker": { star: [67, "stagger"] },
  "custom:memory-leak": { star: [135, "rails"] },
  "custom:firewall-frenzy": { star: [177, "stagger"] },
  "custom:fatal-exception": { star: [110, "stagger"] },
  "custom:kernel-panic": {
    star: [20, "rails", { damage: 0.5, launchHeights: 3 }],
  },
  "custom:pharaohs-freeway": { star: [113, "rails"] },
  "custom:scarab-sprint": { star: [46, "stagger"] },
  "custom:pyramid-panic": { gift: [90, "rails"], star: [90, "rails"] },
  "custom:curse-of-anubis": { gift: [90, "rails"] },
  "custom:tomb-of-the-sun": { star: [70, "rails"] },
  "custom:sphinx-sprint": { star: [160, "stagger"] },
  "custom:claim-jumper": { star: [6.5, "rails"] },
  "custom:gilded-fault": { star: [83.5, "rails"] },
  "custom:burrow-bend": { star: [-56.5, "rails"] },
  "custom:amethyst-drift": { gift: [41, "rails"], star: [27, "rails"] },
  "custom:powder-keg": { gift: [41, "cross"], star: [65.5, "rails"] },
  "custom:the-long-drop": { gift: [132, "rails"], star: [31, "rails"] },
  "custom:heart-of-the-mountain": {
    gift: [152, "cross"],
    star: [63.5, "rails"],
  },
  "custom:magical-mines-nightmare": { star: [-5.2, "rails"] },
};

export type Plate = Position & { phase: number };
export type Trap = {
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
  if (Math.abs(p.x - trap.origin.x) > 24 || Math.abs(p.z - trap.origin.z) > 24)
    return false;
  const c = Math.cos(trap.yaw),
    s = Math.sin(trap.yaw);
  for (const plate of trap.plates) {
    const dx = p.x - plate.x,
      dz = p.z - plate.z;
    // One two-metre square plus the footprint of the truck.
    if (
      Math.abs(dx * c - dz * s) > 2.55 ||
      Math.abs(dx * s + dz * c) > 3 ||
      p.y - plate.y > 3.25 ||
      p.y < plate.y - 0.25
    )
      continue;
    if (time === undefined || extension(time, trap.period, plate.phase) > 0.5)
      return true;
  }
  return false;
}

export function prizeTraps(track: Track, gift?: Position): Trap[] {
  const config = layouts[track.id];
  if (!config || !gift) return [];
  const surfaces: Slab[] = track.legacy
    ? [...routeSolids(), ...arenaSolids()]
    : courseSolids(track);
  const traps: Trap[] = [];
  const starts = [track.spawn, ...track.checkpoints];
  function build(
    origin: Position,
    [bearing, pattern, impact]: Layout,
    bonus: boolean,
  ) {
    const yaw = (bearing * Math.PI) / 180,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const plates: Plate[] = [];
    const floors = surfaces
      .filter(
        (t) =>
          t.enableHitbox !== false &&
          Math.min(t.w, t.d) > 1 &&
          ![
            "lava",
            "slime",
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
          const w = (track.custom?.underground && !bonus ? 4.96 : 4.25) * side + offset;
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
        damage: impact?.damage ?? (bonus ? 1 : 0.3),
        launchHeights: impact?.launchHeights,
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
