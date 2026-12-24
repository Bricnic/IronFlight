import { splashTargets } from "./canyon-hazards";
import type { Track } from "./tracks.ts";
import { DUNGEON_PREFAB_KINDS, type BayHazardKind, type CandyLethalKind, type ChristmasLethalKind, type ClockworkHazardKind, type DigitalHazardKind, type DinosaurKind, type EgyptHazardKind, type FarmHazardKind, type InsectHazardKind, type KitchenHazardKind, type SakuraHazardKind, type UnderwaterHazardKind } from "./custom-level.ts";
export type DungeonKind = (typeof DUNGEON_PREFAB_KINDS)[number];
export type DungeonHazard = {
  id: string;
  kind: DungeonKind;
  x: number;
  z: number;
  phase: number;
  y?: number;
  yaw?: number;
  scale?: number;
  spots?: { x: number; z: number }[];
  /** One stationary pair spanning the local X axis, instead of a drifting field. */
  beamWidth?: number;
  spillLength?: number;
  splashes?: { x: number; y: number; z: number }[];
  seed?: number;
  trigger?: number;
  delay?: number;
};
/** Custom levels serve whatever dungeon prefabs the author placed. */
export function dungeonHazards(track?: Track): DungeonHazard[] {
  if (!track?.custom) return [];
  return track.custom.prefabs
    .filter((p) =>
      (DUNGEON_PREFAB_KINDS as readonly string[]).includes(p.kind),
    )
    .map((p, i) => ({
      id: p.id,
      kind: p.kind as DungeonKind,
      x: p.x,
      z: p.z,
      ...(p.kind === "laser-storm" && p.variant?.width && { beamWidth: p.variant.width }),
      ...(p.kind === "waterfall" && p.variant?.depth && { spillLength: p.variant.depth }),
      ...(p.kind === "slime-volcano" && { splashes: splashTargets(p, track.custom!.solids) }),
      // Stagger neighbors so adjacent traps never snap in sync.
      phase: i * 1.7,
      ...(p.y === undefined ? {} : { y: p.y }),
      ...(p.yaw === undefined ? {} : { yaw: p.yaw }),
      ...(p.scale === undefined ? {} : { scale: p.scale }),
      ...(p.spots === undefined ? {} : { spots: p.spots.map((s) => ({ ...s })) }),
      ...(p.seed === undefined ? {} : { seed: p.seed }),
      ...(p.trigger === undefined ? {} : { trigger: p.trigger }),
      ...(p.delay === undefined ? {} : { delay: p.delay }),
    }));
}
/** Open crossing window, violent 0.2 s slam, shut hold, quick reopen. 3.2-second cycle. */
export const SNAP_CYCLE = 3.2;
const SLAM_START = 1.7;
const LIFT_START = 2.6;
function cycle(time: number) {
  return ((time % SNAP_CYCLE) + SNAP_CYCLE) % SNAP_CYCLE;
}
/** 1 while fully open, 0 while fully shut; shared by physics and views. */
export function snapOpenness(time: number) {
  const t = cycle(time);
  const slam = (v: number) => {
    v = Math.max(0, Math.min(1, v));
    return v * v;
  };
  if (t < SLAM_START) return 1;
  if (t < 1.9) return 1 - slam((t - SLAM_START) / 0.2);
  if (t < LIFT_START) return 0;
  if (t < 3.2) {
    const u = (t - LIFT_START) / 0.6;
    return 1 - (1 - u) * (1 - u);
  }
  return 1;
}
/** Cycle position where the slam starts striking. */
export const SNAP_STRIKE_START = 1.75;
/** True from mid-slam through the end of the hold. */
export function snapStriking(time: number) {
  const t = cycle(time);
  return t >= SNAP_STRIKE_START && t < LIFT_START;
}

/** Track while raised, commit before the downswing, then turn back as the arm lifts. */
export function krakenYaw(
  h: DungeonHazard, player: { x: number; z: number },
  time: number, dt: number, previous?: number,
) {
  const t = cycle(time + h.phase);
  if (previous !== undefined && t >= SLAM_START && t < LIFT_START) return previous;
  const dx = player.x - h.x, dz = player.z - h.z;
  if (dx * dx + dz * dz < 1e-8) return previous ?? h.yaw ?? 0;
  const target = Math.atan2(dx, dz);
  if (previous === undefined || t < LIFT_START) return target;
  // Take the shortest turn during recovery, even across the +/- pi seam.
  const delta = Math.atan2(Math.sin(target - previous), Math.cos(target - previous));
  const limit = Math.PI * dt / (SNAP_CYCLE - LIFT_START);
  return previous + Math.max(-limit, Math.min(limit, delta));
}
/** Strike-zone radius and downward slam per trap kind; the shut trap is instantly lethal. */
export const DUNGEON_STRIKE: Record<
  | "hands"
  | "scissors"
  | "clippers"
  | "cup"
  | "clip"
  | CandyLethalKind
  | ChristmasLethalKind
  | Extract<BayHazardKind, "kraken-tentacle">
  | Extract<SakuraHazardKind, "torii-slammer">
  | Extract<FarmHazardKind, "pitchfork-slammer">
  | Extract<UnderwaterHazardKind, "clam-snapper">
  | Extract<InsectHazardKind, "flytrap-snapper">
  | Extract<ClockworkHazardKind, "pendulum-swinger">
  | Extract<KitchenHazardKind, "rolling-pin">
  | Extract<DigitalHazardKind, "firewall-gate">
  | Extract<EgyptHazardKind, "sandstone-crusher">,
  { radius: number; slam: number }
> = {
  hands: { radius: 8, slam: 4 },
  scissors: { radius: 7, slam: 0 },
  clippers: { radius: 7.5, slam: 5 },
  cup: { radius: 7, slam: 6 },
  clip: { radius: 7, slam: 6 },
  "jawbreaker-crusher": { radius: 7.5, slam: 5 },
  "candy-snap-jaws": { radius: 7.5, slam: 4 },
  "gummy-vice": { radius: 7, slam: 0 },
  "peppermint-slammer": { radius: 7, slam: 6 },
  "taffy-snapper": { radius: 7, slam: 4 },
  "licorice-shears": { radius: 7, slam: 0 },
  "sugar-chomper": { radius: 8, slam: 4 },
  "caramel-crusher": { radius: 7, slam: 6 },
  "christmas-nutcracker": { radius: 7.5, slam: 5 },
  "christmas-ice-vice": { radius: 7, slam: 0 },
  "christmas-toy-chomper": { radius: 7.5, slam: 4 },
  "christmas-yeti-jaws": { radius: 8, slam: 4 },
  "christmas-ornament-slammer": { radius: 7, slam: 6 },
  "christmas-sleigh-crusher": { radius: 7, slam: 6 },
  "christmas-icicle-shears": { radius: 11, slam: 0 },
  "christmas-tinsel-snapper": { radius: 11, slam: 4 },
  "kraken-tentacle": { radius: 7, slam: 5 },
  "torii-slammer": { radius: 7, slam: 5 },
  "pitchfork-slammer": { radius: 7, slam: 5 },
  "clam-snapper": { radius: 7, slam: 5 },
  "flytrap-snapper": { radius: 7, slam: 5 },
  "pendulum-swinger": { radius: 7, slam: 5 },
  "rolling-pin": { radius: 7, slam: 5 },
  "firewall-gate": { radius: 7, slam: 5 },
  "sandstone-crusher": { radius: 7, slam: 5 },
};
/** Scrap-bot crushes the chassis during its stomp. The laser remains timed. */
export const ROBOT_STOMP_RADIUS = 6;
export const ROBOT_STOMP_DAMAGE = 10000;
/** Scrap-bot sweeping laser: periodic bursts, 30%/s exposure in 100ms ticks. */
export const ROBOT_LASER_RANGE = 18;
export const ROBOT_LASER_HALF_ANGLE = 0.09;
export const ROBOT_LASER_ARC = 1.1;
export const ROBOT_LASER_PERIOD = 4;
export const ROBOT_LASER_ON = 3;
export const ROBOT_LASER_CYCLE = 5;
export const ROBOT_LASER_DPS = 0.3;
export const ROBOT_LASER_TICK = 0.1;
export function robotLaserAngle(shifted: number) {
  return ROBOT_LASER_ARC * Math.sin((shifted / ROBOT_LASER_PERIOD) * Math.PI * 2);
}
export function robotLaserFiring(shifted: number) {
  const t = ((shifted % ROBOT_LASER_CYCLE) + ROBOT_LASER_CYCLE) % ROBOT_LASER_CYCLE;
  return t < ROBOT_LASER_ON;
}
/** Cage furniture dimensions, shared by the collider builder and the artist. */
export const CAGE = { w: 3, h: 4, d: 3 } as const;
/** Prickly-pear mound with saguaros; solid but never lethal, like candy decor. */
export const CACTI_PATCH = { w: 6, h: 2.5, d: 6 } as const;
/** Toybox road flames: drive-through burn patch, 40% of max integrity per second. */
export const ROAD_FLAMES = { radius: 5, dy: 3, dps: 0.4 } as const;
/** Seesaw deck: cars board the low entry end and rock it to drive off. Travels local +z. */
export const ROCKER = {
  w: 14, h: 0.6, d: 26, pivotY: 1.85, maxTilt: 0.16, restTilt: -0.16, rate: 1.0,
} as const;
/** Lethal rolling stone: triggers near the car, rolls along its yaw heading. */
export const BOULDER = { radius: 2, trigger: 16, speed: 18 } as const;
/** Candy-land decor furniture, shared by the collider builder and the artist. Solid but never lethal: candy kinds have no DUNGEON_STRIKE entry. */
export const CANDY_ARCH = { postW: 1.6, postH: 10, postD: 1.6, postX: 6 } as const;
export const CANDY_TRUNK = { w: 2, h: 4, d: 2 } as const;
export const CANDY_STAND = { w: 4, h: 1.5, d: 4 } as const;
export const CANDY_CHOCOLATE = { w: 12, h: 3, d: 1.6 } as const;
export const CANDY_STALL = { w: 6, h: 4, d: 5 } as const;
export const CANDY_LAMP = { w: 1.6, h: 7, d: 1.6 } as const;
/** Sweet-dream party decor, shared by the collider builder and the artist. Solid but never lethal. */
export const SWEET_BUNTING = { postW: 1, postH: 9, postD: 1, postX: 12 } as const;
export const SWEET_BALLOON_POLE = { w: 1, h: 9, d: 1 } as const;
export const SWEET_CUPCAKE = { w: 3.4, h: 4.2, d: 3.4 } as const;
export const SWEET_GIFT = { w: 3.2, h: 2.6, d: 3.2 } as const;
export const SWEET_HAT = { w: 3, h: 6.5, d: 3 } as const;
/** Winter-dream gingerbread decor, shared by the collider builder and the artist. Solid but never lethal. */
export const WINTER_HOUSE = { w: 10, h: 8, d: 9 } as const;
export const WINTER_CASTLE = { w: 16, h: 22, d: 14 } as const;
export const WINTER_PINE = { w: 2.4, h: 12, d: 2.4 } as const;
export const WINTER_BUOY = { w: 2.5, h: 3, d: 2.5 } as const;
export const WINTER_TOWER = { w: 2, h: 16, d: 2 } as const;
export const WINTER_SLED = { w: 3, h: 1.5, d: 5 } as const;
/** Spooky-dream haunted decor, shared by the collider builder and the artist. Solid but never lethal. */
export const SPOOKY_JACK = { w: 3, h: 5, d: 3 } as const;
export const SPOOKY_TREE = { w: 3, h: 14, d: 3 } as const;
export const SPOOKY_GARGOYLE = { w: 3.5, h: 5.5, d: 3.5 } as const;
export const SPOOKY_FENCE = { postW: 1, postH: 5, postD: 1, postX: 12, railH: 4, railD: 1 } as const;
export const SPOOKY_BUNTING = { postW: 1, postH: 9, postD: 1, postX: 12 } as const;
/** Toybox-dream tabletop toys, shared by the collider builder and the artist. Solid but never lethal. */
export const TOY_DUCK = { w: 4, h: 5, d: 5 } as const;
export const TOY_ARCH = { postW: 2, postH: 8, postD: 2, postX: 10 } as const;
export const TOY_DOMINO = { w: 3, h: 6, d: 1 } as const;
export const TOY_DIE = { w: 4, h: 4, d: 4 } as const;
export const TOY_BEAR = { w: 4, h: 7, d: 3 } as const;
export const TOY_TRAIN = { w: 4, h: 5, d: 9 } as const;
/** Stunt-dream fairground rides, shared by the collider builder and the artist. Solid but never lethal. */
export const STUNT_FERRIS = { w: 10, h: 6, d: 8 } as const;
export const STUNT_RING = { postW: 1.2, postH: 12, postD: 1.2, postX: 10 } as const;
export const STUNT_TOWER = { w: 6, h: 22, d: 6 } as const;
export const STUNT_BOOTH = { w: 7, h: 6, d: 6 } as const;
export const STUNT_STAR = { postW: 1, postH: 10, postD: 1, postX: 6 } as const;
/** Industrial-dream factory machinery, shared by the collider builder and the artist. Solid but never lethal. */
export const IND_STACK = { w: 5, h: 24, d: 5 } as const;
export const IND_PYLON = { w: 6, h: 20, d: 6 } as const;
export const IND_GEAR = { w: 10, h: 8, d: 3 } as const;
export const IND_SCRAP = { w: 8, h: 5, d: 8 } as const;
export const IND_PIPE = { postW: 1.5, postH: 12, postD: 1.5, postX: 10 } as const;
export const IND_TANK = { w: 6, h: 8, d: 6 } as const;
/** Outdoor-dream canyon scenery, shared by the collider builder and the artist. Solid but never lethal. */
export const OUT_PINE = { w: 3, h: 12, d: 3 } as const;
export const OUT_MESA = { w: 12, h: 10, d: 12 } as const;
export const OUT_TRAIL = { postW: 1.5, postH: 10, postD: 1.5, postX: 10 } as const;
export const OUT_FALLS = { w: 10, h: 14, d: 4 } as const;
export const OUT_RAFT = { w: 9, h: 2, d: 9 } as const;
export const OUT_COMPASS = { w: 3, h: 3, d: 3 } as const;
/** Lost-temple jungle-ruin decor, shared by the collider builder and the artist. Solid but never lethal. */
export const TEMPLE_PILLAR = { w: 3, h: 14, d: 3 } as const;
export const TEMPLE_ARCH = { postW: 2, postH: 12, postD: 2, postX: 8 } as const;
export const TEMPLE_WALL = { w: 14, h: 6, d: 2 } as const;
export const TEMPLE_IDOL = { w: 6, h: 8, d: 6 } as const;
export const TEMPLE_VINE = { postW: 1.5, postH: 10, postD: 1.5, postX: 7 } as const;
export const TEMPLE_SUN = { w: 4, h: 10, d: 4 } as const;
/** Wild-west frontier decor, shared by the collider builder and the artist. Solid but never lethal. */
export const WEST_ARCH = { postW: 2.5, postH: 13, postD: 2.5, postX: 8.5 } as const;
export const WEST_MINE = { w: 10, h: 8, d: 8 } as const;
export const WEST_TOWER = { w: 4, h: 14, d: 4 } as const;
export const WEST_SALOON = { w: 16, h: 9, d: 6 } as const;
export const WEST_CART = { w: 3, h: 2.5, d: 5 } as const;
export const WEST_WINDMILL = { w: 3, h: 16, d: 3 } as const;
/** Buccaneer decor furniture, shared by the collider builder and the artist. Solid but never lethal. */
export const BAY_PALM = { w: 2, h: 12, d: 2 } as const;
export const BAY_MAST = { w: 2.5, h: 22, d: 2.5 } as const;
export const BAY_CHEST = { w: 3, h: 2, d: 2.2 } as const;
export const BAY_HULL = { w: 26, h: 8, d: 10 } as const;
export const BAY_CRANE = { w: 3, h: 14, d: 3 } as const;
export const BAY_SKULL = { w: 8, h: 9, d: 8 } as const;
/** Cloud-island scenery is solid except for the dispersing puffs. */
export const CLOUD_PUFF = { w: 8, h: 5, d: 8 } as const;
// Render and touch the same seeded lobes, including the crown.
export const cloudLobes = (() => {
  const r = mulberry32(1001), { w, h } = CLOUD_PUFF;
  const lobes = Array.from({ length: 14 }, () => {
    const a = r() * Math.PI * 2, distance = r() * w * 0.32;
    return {
      radius: 1.1 + r() * 1.4,
      x: Math.cos(a) * distance, y: 1 + r() * (h - 2), z: Math.sin(a) * distance,
    };
  });
  lobes.push({ radius: 1.6, x: 0, y: h - 0.8, z: 0 });
  return lobes;
})();
export const CLOUD_RAINBOW = { postW: 2, postH: 12, postD: 2, postX: 9 } as const;
export const CLOUD_ROCK = { w: 6, h: 7, d: 6 } as const;
export const CLOUD_KEEL = { w: 4, h: 10, d: 4 } as const;
export const CLOUD_LANTERN = { w: 1.5, h: 7, d: 1.5 } as const;
export const CLOUD_FLAG = { w: 1, h: 11, d: 1 } as const;
/** Medieval castle decor, shared by the collider builder and the artist. Solid but never lethal. */
export const MED_WALL = { w: 18, h: 8, d: 3 } as const;
export const MED_GATE = { postW: 3, postH: 14, postD: 3, postX: 8 } as const;
export const MED_TOWER = { w: 7, h: 20, d: 7 } as const;
export const MED_DRAW = { postW: 2.5, postH: 12, postD: 2.5, postX: 8 } as const;
export const MED_BANNER = { w: 1.5, h: 10, d: 1.5 } as const;
export const MED_HUT = { w: 9, h: 6, d: 8 } as const;
/** Neon night-city decor, shared by the collider builder and the artist. Solid but never lethal. */
export const NEON_PYLON = { w: 2.5, h: 16, d: 2.5 } as const;
export const NEON_BILLBOARD = { w: 12, h: 9, d: 2 } as const;
export const NEON_VENT = { w: 5, h: 3.5, d: 5 } as const;
export const NEON_BRIDGE = { postW: 2.5, postH: 13, postD: 2.5, postX: 8.5 } as const;
export const NEON_SIGNAL = { w: 1.5, h: 9, d: 1.5 } as const;
export const NEON_SUN = { w: 10, h: 12, d: 2 } as const;
/** Security laser grid: beams cycle on a fixed period, lethal while lit. */
export const LASER_GRID = {
  postW: 2,
  postH: 10,
  postD: 2,
  postX: 8,
  period: 6,
  /** Beams burn during the first onTime seconds of each period. */
  onTime: 2,
  /** Lethal half-depth of the beam plane in local units. */
  halfDepth: 1.5,
  height: 8,
} as const;
/** True while the grid's beams burn for the given phase-shifted time. */
export function laserGridLit(shifted: number) {
  const t = ((shifted % LASER_GRID.period) + LASER_GRID.period) % LASER_GRID.period;
  return t < LASER_GRID.onTime;
}
/** Siege catapult: lobs a heavy stone in a high arc onto the field. */
export const CATAPULT = {
  baseW: 4,
  baseH: 3,
  baseD: 7,
  period: 7,
  ballSpeed: 12,
  upSpeed: 14,
  ballRadius: 1.2,
  /** Stones crumble this many seconds after landing. */
  fuse: 6,
} as const;
/** Storm cell: periodic lightning strike, heavy but survivable damage. */
export const STORM = {
  period: 5,
  radius: 8,
  damage: 0.15,
  /** The bolt mesh lingers this long after each strike. */
  flash: 0.45,
} as const;
/** Deck cannon: lobs an iron ball downrange on a fixed period. */
export const CANNON = {
  baseW: 3,
  baseH: 2.5,
  baseD: 4.5,
  period: 5,
  ballSpeed: 32,
  ballRadius: 0.9,
  /** Balls fizzle after this many seconds downrange. */
  fuse: 3.5,
} as const;
/** Oncoming train: waits off-road, launches once the truck nears the crossing. */
export const TRAIN = {
  length: 34,
  width: 4,
  height: 5,
  /** Sim seconds after a respawn during which trains hold their launch. */
  grace: 6,
  /** Start/finish offset along the travel axis from the crossing. */
  range: 70,
  /**
   * Launch when the truck comes within this distance of the crossing.
   * Full-speed runs arrive inside the danger window; slowing down or
   * crawling lets the consist thunder through first.
   */
  trigger: 65,
  /** Thunder across at this speed once launched. */
  speed: 24,
} as const;
/** Candy press-trap gantry posts; cars drive between them under the moving stamp. */
export const CANDY_PRESS = { postW: 1.8, postH: 9, postD: 1.8, postX: 6 } as const;
/** Christmas decor furniture, shared by the collider builder and the artist. Solid but never lethal: christmas kinds have no DUNGEON_STRIKE entry. */
export const CHRISTMAS_ARCH = { postW: 1.6, postH: 10, postD: 1.6, postX: 6.5 } as const;
export const CHRISTMAS_TRUNK = { w: 2, h: 4, d: 2 } as const;
export const CHRISTMAS_LANTERN = { w: 1.6, h: 7, d: 1.6 } as const;
export const CHRISTMAS_DEER = { w: 4, h: 1.5, d: 4 } as const;
/** Wooden statue above the plinth; together they stop the truck like a wall. */
export const CHRISTMAS_DEER_BODY = { w: 2.4, h: 4.2, d: 2.8 } as const;
/** Christmas press-trap gantry posts; cars drive between them under the moving stamp. */
export const CHRISTMAS_PRESS = { postW: 1.8, postH: 9, postD: 1.8, postX: 6.5 } as const;
/**
 * Clipper crusher furniture, shared by colliders and models. Hands and
 * scissors have no furniture: the truck drives straight through their
 * footprint and must time the crossing between slams. The clipper back
 * is a wall while its mouth stays open; the rails are low enough to
 * roll over, so only the back (`z` local offset) collides.
 */
export const CLIPPER_BACK = { w: 8.5, h: 3.5, d: 3.5, z: -3.0 } as const;
/** Revolving window gate furniture, shared by colliders and models. */
export const WINDOW_GATE = {
  lane: 5, height: 5, top: 6, depth: 1.6,
  postX: 6.5, postW: 2, postH: 6,
  wallX: 10.25, wallW: 5.5, wallH: 4,
  lintelY: 6.75, lintelH: 1.5, span: 13, gateD: 2.4,
} as const;

export const LIME_JAW = { halfWidth: 8.2, back: 8, tip: 24, hinge: 6 } as const;
export const LIME_JAW_PERIOD = 5.4;
export function limeJawPose(time: number) {
  const opening = 1.7;
  const snapStart = 4.05;
  const snapEnd = 4.22;
  const t = ((time % LIME_JAW_PERIOD) + LIME_JAW_PERIOD) % LIME_JAW_PERIOD;
  const rise = Math.min(1, t / opening);
  const snap = Math.max(0, Math.min(1, (t - snapStart) / (snapEnd - snapStart)));
  return {
    openness: rise * rise * (3 - 2 * rise) * (1 - snap ** 2),
    striking: t < 0.48 || t >= 4.17,
  };
}

/** Giant pelican: twice the truck, guards each perch 3 s, then flies the rotation. */
export const PELICAN = {
  guard: 3,
  takeoff: 0.8,
  land: 0.8,
  flyHeight: 12,
  flySpeed: 22,
  /** Aggro range, about one car length from the perch. */
  range: 5.5,
  /** Bill tip reach from the perch when the strike lands. */
  reach: 7,
  /** Kill radius around the bill tip. */
  kill: 3.5,
  cooldown: 2.2,
  /** Head height above the perch while guarding. */
  height: 5,
} as const;
/** Pelican bite: 1.1 s lunge, bill overlaps the truck through the strike window. */
export function pelicanPose(elapsed: number) {
  const open = Math.max(0, Math.min(1, elapsed / 0.28, (0.72 - elapsed) / 0.18));
  const lunge = Math.max(0, Math.min(1, (elapsed - 0.25) / 0.2, (0.95 - elapsed) / 0.3));
  const turn = Math.max(0, Math.min(1, elapsed / 0.25, (1.1 - elapsed) / 0.3));
  return { open, lunge, turn, striking: elapsed >= 0.45 && elapsed <= 0.6 };
}
/** Deck anchor: touch it or its chain and it hooks the truck, then dunks it. */
export const ANCHOR = {
  /** Ground chain reach toward the road. */
  chain: 12,
  /** Rope slack past the hook distance. */
  slack: 5,
  /** Winch rate reeling the truck in once hooked. */
  reel: 4,
  /** Drag velocity while the rope is taut; the engine cannot beat a velocity set. */
  dragSpeed: 16,
  rise: 0.7,
  flight: 2.2,
  plunge: 3.0,
  cruiseHeight: 14,
  /** Absolute sink depth when no liquid is found; otherwise dunkY is relative. */
  sinkDepth: -4,
  /** Dunk depth below the selected liquid surface; the head rides 2 under. */
  submerge: 6,
} as const;
/** Prefab liquids an anchor can dunk a hooked truck into. */
export const ANCHOR_LIQUID_PREFABS = ["water", "shark-pool", "ocean"] as const;
/** Solid liquids an anchor can dunk a hooked truck into. */
export const ANCHOR_LIQUID_SOLIDS = ["lava", "slime"] as const;

/**
 * Nearest liquid to (x, z) across liquid prefabs and solids, ranked by
 * center distance, with the surface height to dunk under. Null when the
 * level holds no liquid at all.
 */
export function nearestLiquid(
  prefabs: readonly { kind: string; x: number; z: number; y?: number }[],
  solids: readonly { kind: string; x: number; y: number; z: number; h: number }[],
  x: number,
  z: number,
): { x: number; z: number; surfaceY: number } | null {
  let best: { x: number; z: number; surfaceY: number } | null = null;
  let bd = Infinity;
  for (const pref of prefabs) {
    if (!(ANCHOR_LIQUID_PREFABS as readonly string[]).includes(pref.kind))
      continue;
    const d = Math.hypot(pref.x - x, pref.z - z);
    if (d < bd) {
      bd = d;
      // Top of the comic water kill-sensor (box 9 tall centered at -1.8).
      best = { x: pref.x, z: pref.z, surfaceY: (pref.y ?? 0) + 2.7 };
    }
  }
  for (const s of solids) {
    if (!(ANCHOR_LIQUID_SOLIDS as readonly string[]).includes(s.kind)) continue;
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bd) {
      bd = d;
      best = { x: s.x, z: s.z, surfaceY: s.y + s.h / 2 };
    }
  }
  return best;
}
/** Departing ship: sails the channel on its checkpoint trigger, then holds. */
export const SHIP = {
  w: 24,
  deckY: 4,
  deckH: 1.2,
  d: 56,
  railH: 1.1,
  railT: 0.8,
  speed: 3.5,
  distance: 70,
  /** Wheelhouse, offset to port so starboard stays a straight lane to the finish. */
  cabin: { x: -7, w: 8, h: 4, d: 6, z: 19 },
  /** Container rows flanking the lane, shared by colliders and models. */
  // Crate outer faces (x + w/2 = 11) stop 0.2 short of the rail inner faces
  // (w/2 - railT = 11.2): flush faces z-fight with the white side rails.
  cargo: { x: 8.5, w: 5, h: 3, d: 40, z: -4 },
} as const;
export function shipSailed(departedAt: number | undefined, time: number) {
  if (departedAt === undefined) return 0;
  return Math.min(SHIP.distance, Math.max(0, time - departedAt) * SHIP.speed);
}

/** Straight speed tube: no steering inside, 1.5x cruise, shot out the end. */
export const SPEED_TUBE = {
  length: 40,
  radius: 4,
  boost: 1.5,
  minCruise: 15,
  exitBurst: 25,
} as const;
/** Automated teeter-totter: motorized sine rocking over the mailbox pit. */
export const TEETER = {
  w: 16,
  h: 0.8,
  d: 30,
  pivotY: -0.2,
  restTilt: 0,
  // ±26°: the raised end bottom clears 5.9, so a truck (~4 tall) fits
  // underneath to visit the mailbox; the low end still clears the pit floor.
  // The 12 s period keeps the sweep gentle: enter at low, ride up, exit flat.
  amp: 0.45,
  period: 12,
} as const;
/** Birthday candle: standing decor; knocked over, its tip burns like dragon fire. */
export const BIRTHDAY_CANDLE = {
  height: 2.4,
  radius: 0.35,
  /** Flame damage rate: 100% of max integrity per second, like a dragon jet. */
  dps: 1,
  /** Damage ticks, matching the 50 ms dragon-flame sampling. */
  tick: 0.05,
  /** Ignition reach around the fallen tip. */
  tipRadius: 2.6,
  tipDy: 3,
  /** Tipped past ~45 degrees counts as knocked over. */
  tiltCos: Math.SQRT1_2,
  /** Shoved this far from its base also counts as knocked over. */
  displace: 1.5,
  /** Every 20% of integrity lost to candle fire breaks another car part. */
  breakStep: 0.2,
} as const;
/** Helium balloon: hooks a random part, hauls the car up, pops, tumbles it. */
export const BALLOON = {
  floatHeight: 12,
  hookRadius: 3.2,
  /** Rope slack past the hook distance. */
  slack: 2,
  /** Haul rate; a velocity set the engine cannot beat, like the anchor winch. */
  dragSpeed: 26,
  /** Pop once the car rises this far above the hook point. */
  popHeight: 25,
  /** Control-loss tumble after the pop. */
  tumble: 1.4,
  /** Tumble spin; reads as rapid rotation against unit angular damping. */
  spin: 11,
} as const;
/** Birthday card: a chomp-book-style greeting card that jumps as it reopens.
 * 6 s cycle mirrored from the comic jaw traps: open dwell, 0.8 s snap shut,
 * closed dwell (the jump telegraph), reopen at the new spot. Every opening
 * first jumps to a uniform-disc random spot within 100 units of home. */
export const BIRTHDAY_CARD = {
  cycle: 6,
  /** Snap-shut window: overlap at ground level here is squashed. */
  shutStart: 2,
  shutEnd: 2.8,
  /** Jump moment: reopening starts from the new spot. */
  jumpAt: 3.6,
  openAt: 4.6,
  /** Base plate footprint; the lid is visual only so riders can board. */
  w: 12,
  d: 12,
  baseH: 0.5,
  lidH: 0.6,
  /** Jump disc radius around the starting location. */
  jumpRadius: 100,
  /** Landing and close squash radius around the card center. */
  kill: 7,
  /** Boarding box half-size: driving onto the closed card arms the launch. */
  rideHalf: 6.5,
  /** Riders sit this high above the base; higher is flying over, not riding. */
  rideTop: 3.5,
  /** Landing squash vertical gate around base + 1.5. */
  landDy: 2.5,
  /** Launch upward velocity; horizontal momentum is kept. */
  launch: 30,
} as const;
/** Cycle position within the 6 s card rhythm. */
export function birthdayCardLocal(shifted: number) {
  return ((shifted % BIRTHDAY_CARD.cycle) + BIRTHDAY_CARD.cycle) % BIRTHDAY_CARD.cycle;
}
/** Jump/destination index for the current cycle. */
export function birthdayCardCycle(shifted: number) {
  return Math.floor(shifted / BIRTHDAY_CARD.cycle);
}
/** 1 while fully open, 0 while fully shut; same easing as the comic jaw. */
export function birthdayCardOpenness(shifted: number) {
  const t = birthdayCardLocal(shifted);
  const smooth = (v: number) => {
    v = Math.max(0, Math.min(1, v));
    return v * v * (3 - 2 * v);
  };
  if (t < BIRTHDAY_CARD.shutStart) return 1;
  if (t < BIRTHDAY_CARD.shutEnd) return 1 - smooth((t - BIRTHDAY_CARD.shutStart) / 0.8);
  if (t < BIRTHDAY_CARD.jumpAt) return 0;
  if (t < BIRTHDAY_CARD.openAt) return smooth(t - BIRTHDAY_CARD.jumpAt);
  return 1;
}
/** True while the lid snaps shut: it squashes ground-level overlap. */
export function birthdayCardStriking(shifted: number) {
  const t = birthdayCardLocal(shifted);
  return t >= BIRTHDAY_CARD.shutStart && t < BIRTHDAY_CARD.shutEnd;
}
/** True during the closed dwell: the next landing spot telegraphs. */
export function birthdayCardTelegraphing(shifted: number) {
  const t = birthdayCardLocal(shifted);
  return t >= BIRTHDAY_CARD.shutEnd && t < BIRTHDAY_CARD.jumpAt;
}
/** Deterministic per-level seed: same level and prefab id, same jumps. */
export function birthdayCardSeed(level: string, id: string) {
  let h = 2166136261 >>> 0;
  for (const c of `${level}${id}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** Uniform-disc landing spot within 100 units of home for one jump. */
export function birthdayCardDestination(homeX: number, homeZ: number, seed: number, cycle: number) {
  const rng = mulberry32((seed ^ Math.imul(cycle + 0x9e37, 0x85ebca6b)) >>> 0);
  const r = Math.sqrt(rng()) * BIRTHDAY_CARD.jumpRadius;
  const a = rng() * Math.PI * 2;
  return { x: homeX + Math.cos(a) * r, z: homeZ + Math.sin(a) * r };
}
/** Birthday cake centerpiece tiers, stacked from y=0 upward. Radius and
 * height per tier in world units; the collider builder and the shared cake
 * artist in birthday-view.ts both read this spec, so colliders match the
 * visuals exactly. Tops stay at the historic box-tier heights (Circuit
 * 10/20/30, Table 8/16) so ramps and jumps tuned against them still land. */
export type BirthdayCakeTier = { r: number; h: number };
export type BirthdayCakeKind = "birthday-cake-grand" | "birthday-cake-table";
export type BirthdayCakeSpec = {
  tiers: BirthdayCakeTier[];
  /** Cherry-topper stem: the only furniture above the top tier. */
  stemR: number;
  stemH: number;
};
export const BIRTHDAY_CAKES: Record<BirthdayCakeKind, BirthdayCakeSpec> = {
  "birthday-cake-grand": {
    tiers: [
      { r: 70, h: 10 },
      { r: 50, h: 10 },
      { r: 30, h: 10 },
    ],
    stemR: 1.2,
    stemH: 7,
  },
  "birthday-cake-table": {
    tiers: [
      { r: 50, h: 8 },
      { r: 30, h: 8 },
    ],
    stemR: 1.2,
    stemH: 7,
  },
};
export function isBirthdayCake(kind: string): kind is BirthdayCakeKind {
  return kind === "birthday-cake-grand" || kind === "birthday-cake-table";
}
/** Cumulative top Y of every tier, from the ground up. */
export function birthdayCakeTops(kind: BirthdayCakeKind): number[] {
  const tops: number[] = [];
  let y = 0;
  for (const tier of BIRTHDAY_CAKES[kind].tiers) {
    y += tier.h;
    tops.push(y);
  }
  return tops;
}
/** Bouncy castle: a trampoline pad that also shakes one car part loose per
 * bounce. Same 30 u/s launch, 5 u/s arm gate and 1 s cooldown as the slide
 * trampolines; scale stretches the 10x10 footprint to tile a bouncy floor. */
export const BOUNCY_CASTLE = {
  size: 10,
  halfH: 2,
  bounce: 30,
  armVy: 5,
  cooldown: 1,
} as const;
/** Killer mailbox: shrink, parcel, post, wait, explode. Timeline in seconds. */
export const MAILBOX = {
  sensorR: 18,
  sensorBase: 0,
  sensorTop: 2.5,
  shrink: 0.9,
  fly: 1.5,
  explode: 2.5,
  burst: 10,
} as const;
/** Hollow spider: a giant sticky web; slow trucks inside get run down. */
export const SPIDER = {
  /** Web radius; the spider nests at the center. */
  webRadius: 20,
  /** Silken drag applied per second inside the web. */
  drag: 5,
  /** Nothing crosses silk faster than this. */
  maxSpeed: 8,
  /** Below this speed inside the web, the truck counts as stuck. */
  stuckSpeed: 5,
  /** Spider sprint; outruns the silk crawl, so only edge-grazers escape. */
  runSpeed: 6,
  /** Contact kill radius around the spider. */
  kill: 3.2,
  /** The hunt breaks off past the web plus this leash. */
  leash: 12,
} as const;
/** Giant caterpillar: crawls to random destinations within 100u of home;
 * touch poisons the truck. */
export const CATERPILLAR = {
  /** Wander disc radius around the spawn location. */
  wanderRadius: 100,
  /** Crawl speed; slow enough to dodge, fast enough to menace. */
  speed: 4,
  /** Ground footprint, including the head and tail, in unscaled prefab units. */
  front: 7,
  back: 5.7,
  halfWidth: 1.25,
  /** Allow authored ground offsets, but reject drops to lower floors. */
  maxDrop: 2,
  maxStepUp: 0.75,
  /** Touch distance that poisons. */
  touch: 3.4,
  /** Vertical gate around the caterpillar's height. */
  dy: 3,
} as const;
/** Dust moth: pelican-like flyer sprinkling poisonous green dust. */
export const MOTH = {
  /** Cruise height above its placed y. */
  cruiseHeight: 10,
  /** Flight speed between waypoints within 100u of home. */
  speed: 14,
  /** Waypoint disc radius around the spawn location. */
  wanderRadius: 100,
  /** Sprinkle cadence while flying. */
  sprinklePeriod: 1.2,
  /** Falling mote descent speed. */
  fallSpeed: 3,
  /** Touch radius of a falling mote or ground pile. */
  dustTouch: 2.6,
  /** Ground piles linger this long before fading. */
  pileLife: 3,
  /** Direct body-crash distance that poisons. */
  crash: 4,
} as const;
/** World-space flight path shared by the visible light and its contact sensor. */
export function glowPosition(
  kind: "firefly" | "cave-fairy",
  h: { x: number; y?: number; z: number; phase: number },
  now: number,
) {
  if (kind === "firefly") return {
    x: h.x + Math.sin(now * 0.7 + h.phase) * 4 + Math.sin(now * 2.1) * 0.6,
    y: Math.max(0.5, (h.y ?? 0) + Math.sin(now * 1.1 + h.phase * 1.7) * 1.5),
    z: h.z + Math.cos(now * 0.55 + h.phase) * 4,
  };
  return {
    x: h.x + Math.sin(now * 0.5 + h.phase) * 3 + Math.sin(now * 1.3 + h.phase * 2) * 0.5,
    y: (h.y ?? 0) + Math.sin(now * 1.7 + h.phase) * 0.8,
    z: h.z + Math.cos(now * 0.4 + h.phase) * 3,
  };
}

/** Perched clusters flee when the truck nears. */
export const BAT = {
  /** Flee trigger radius around the perch. */
  fleeRadius: 18,
  /** Escape flight speed. */
  fleeSpeed: 16,
} as const;
/** Mystic poison: 25% of original integrity over 3s + 1 lost part. */
export const POISON = {
  duration: 3,
  fraction: 0.25,
} as const;
/** Alien confusion: inverted steering plus a wobble, no direct damage. */
export const CONFUSION = {
  duration: 4,
} as const;
/** Space-station decor furniture, shared by the collider builder and the artist. Solid but never lethal. */
export const SPACE_PILLAR = { w: 3, h: 14, d: 3 } as const;
export const SPACE_SOLAR = { w: 10, h: 6, d: 1.2 } as const;
export const SPACE_DISH = { w: 4, h: 6, d: 4 } as const;
export const SPACE_ROCK = { w: 5, h: 4, d: 5 } as const;
export const SPACE_CRATE = { w: 3, h: 3, d: 3 } as const;
export const SPACE_TOWER = { w: 10, h: 26, d: 10 } as const;
export const SPACE_DOME = { w: 16, h: 11, d: 16 } as const;
/** Asteroid: tumbling flyby along a lane past the course; lethal on touch. */
export const ASTEROID = {
  speed: 14,
  laneLength: 220,
  touch: 4.5,
} as const;
/** Meteor: spawns high, crashes into the moon, then respawns; lethal on touch. */
export const METEOR = {
  fallSpeed: 32,
  spawnHeight: 60,
  touch: 4,
  respawn: 6,
} as const;
/** Walking alien: wanders near home; touch confuses. */
export const ALIEN = {
  speed: 6,
  touch: 3.2,
  dy: 3,
  wanderRadius: 60,
} as const;
/** Flying UFO: cruises waypoints and zaps the truck in range. */
export const UFO = {
  speed: 10,
  cruiseHeight: 14,
  wanderRadius: 80,
  laserRange: 42,
  laserPeriod: 3,
  laserDuration: 0.5,
  laserFraction: 0.4,
  laserParts: 2,
} as const;
/** Uniform-disc destination within a radius of home for one trip. */
export function wanderDestination(homeX: number, homeZ: number, seed: number, trip: number, radius: number) {
  const rng = mulberry32((seed ^ Math.imul(trip + 0x9e37, 0x85ebca6b)) >>> 0);
  const r = Math.sqrt(rng()) * radius;
  const a = rng() * Math.PI * 2;
  return { x: homeX + Math.cos(a) * r, z: homeZ + Math.sin(a) * r };
}
/** Deterministic RNG for seeded prefabs (pelican spots in tests). */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DINOSAUR_BITE: Record<DinosaurKind, { height: number; reach: number }> = {
  raptor: { height: 3.5, reach: 4.3 },
  pterosaur: { height: 3, reach: 4.8 },
  spinosaurus: { height: 1.9, reach: 5 },
  "ember-wyvern": { height: 3, reach: 4.8 },
};
export const DINOSAUR_COOLDOWN = 1.8;
export const DINOSAUR_LUNGE = 1.4;
export function dinosaurPose(elapsed: number) {
  // The jaw gapes as the head dives and snaps shut through the strike window.
  const open = Math.max(0, Math.min(1, elapsed / 0.3, (0.62 - elapsed) / 0.15));
  const lunge = Math.max(0, Math.min(1, (elapsed - 0.24) / 0.19, (0.82 - elapsed) / 0.27));
  const turn = Math.max(0, Math.min(1, elapsed / 0.24, (1 - elapsed) / 0.28));
  return { open, lunge, turn, striking: elapsed >= 0.43 && elapsed <= 0.55 };
}
/** Sakura decor furniture, shared by the collider builder and the artist. */
export const SAKURA_TREE = { trunkW: 1.6, trunkH: 7, canopyR: 5.5, canopyY: 8 } as const;
export const SAKURA_TORII = { postW: 1.8, postH: 11, postD: 1.8, postX: 7.5 } as const;
export const SAKURA_LANTERN = { w: 2.2, h: 4.5, d: 2.2 } as const;
export const SAKURA_POND = { r: 7, rimW: 1 } as const;
export const SAKURA_BAMBOO = { w: 5, h: 12, d: 5 } as const;
/**
 * Leaping koi: a giant carp arcs across the road on a fixed period, lethal
 * on contact. Leap axis is local +X rotated by yaw (matching the collider
 * builder's yaw convention); yaw 0 leaps along world +X.
 */
export const LEAPING_KOI = {
  period: 7,
  /** Airborne seconds per leap; the koi rests out of sight otherwise. */
  leap: 1.8,
  /** Leap span in local X (from -span/2 to +span/2). */
  span: 20,
  /** Arc apex height above the prefab origin. */
  height: 6,
  /** Lethal contact radius around the koi body. */
  radius: 2.4,
} as const;
/** Koi position for phase-shifted time; active only mid-leap. */
export function koiLeapPose(shifted: number) {
  const t = ((shifted % LEAPING_KOI.period) + LEAPING_KOI.period) % LEAPING_KOI.period;
  if (t >= LEAPING_KOI.leap) return { active: false, s: 0, y: 0 };
  const f = t / LEAPING_KOI.leap;
  return {
    active: true,
    s: (f - 0.5) * LEAPING_KOI.span,
    y: Math.sin(f * Math.PI) * LEAPING_KOI.height,
  };
}
/**
 * Hanabi mortar: lobs a firework shell onto a fixed target on a fixed
 * period; the blast is lethal inside its radius. The shell lands at the
 * mortar position plus range along its aim (yaw 0 aims +Z, like cannons).
 */
export const HANABI = {
  period: 6,
  /** Shell flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Hanabi mortar tube furniture, shared by the collider builder and the artist. */
export const HANABI_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Shells currently airborne for phase-shifted time (at most one per mortar). */
export function hanabiFlight(shifted: number) {
  const t = ((shifted % HANABI.period) + HANABI.period) % HANABI.period;
  // Shells launch at period start and land `fuse` seconds later.
  if (t >= HANABI.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / HANABI.fuse };
}
/**
 * Petal gust: a periodic directional shove inside a ground zone. The push
 * runs along the aim (yaw 0 pushes +Z); petals stream while it blows.
 * Kinematic (tire grip eats velocity shoves), capped by the zone bounds.
 */
export const PETAL_GUST = {
  period: 5,
  onTime: 2.5,
  /** Zone half-extents in local units (x across, z along). */
  halfW: 8,
  halfD: 10,
  /** Lateral shove speed in units per second while blowing. */
  shove: 4,
} as const;
/** True while the gust blows for the given phase-shifted time. */
export function petalGustBlowing(shifted: number) {
  const t = ((shifted % PETAL_GUST.period) + PETAL_GUST.period) % PETAL_GUST.period;
  return t < PETAL_GUST.onTime;
}
/** Farm decor furniture, shared by the collider builder and the artist. */
export const FORK_POST = { w: 2, h: 10, d: 2, x: 7.5 } as const;
export const FARM_BARN = { w: 18, h: 10, d: 14 } as const;
export const FARM_CORN = { w: 12, h: 5, d: 4 } as const;
export const FARM_FENCE = { w: 16, h: 1.6, d: 0.8 } as const;
export const FARM_TOWER = { w: 5, h: 14, d: 5 } as const;
export const FARM_SCARE = { w: 1.6, h: 4.5, d: 1.6 } as const;
/**
 * Windmill sweeper: tower with sweeping blades, lethal when a blade crosses
 * the truck. Blades spin in the local XY plane (facing local +Z, down-road);
 * yaw 0 faces a +Z road. Blade angle advances 2*PI per period from phase 0.
 */
export const WINDMILL = {
  towerW: 3,
  towerH: 14,
  hubY: 12,
  /** Blade tip radius; the kill annulus spans [inner, reach]. */
  reach: 11.5,
  inner: 3,
  period: 4,
  /** Half-angle of the blade chord that counts as contact. */
  bite: 0.32,
  blades: 4,
} as const;
/** Blade angle (radians, 0 = pointing down) for phase-shifted time. */
export function sweeperAngle(shifted: number) {
  const t = ((shifted % WINDMILL.period) + WINDMILL.period) % WINDMILL.period;
  return (t / WINDMILL.period) * Math.PI * 2;
}
/** True while any blade points near straight down (the road threat pose). */
export function sweeperBladeDown(shifted: number) {
  const step = (Math.PI * 2) / WINDMILL.blades;
  let d = sweeperAngle(shifted) % step;
  if (d > step / 2) d -= step;
  if (d < -step / 2) d += step;
  return Math.abs(d) < WINDMILL.bite;
}
/**
 * Combine harvester: patrols a straight lane ping-pong, lethal on contact.
 * The lane runs along local X rotated by yaw (matching the collider
 * builder); yaw 0 patrols world X across a +Z road.
 */
export const HARVESTER = {
  period: 9,
  /** Patrol span in local X (from -span/2 to +span/2). */
  span: 26,
  /** Lethal contact radius around the header. */
  radius: 3.2,
} as const;
/** Harvester lane offset for phase-shifted time (triangle ping-pong). */
export function harvesterLane(shifted: number) {
  const t = ((shifted % HARVESTER.period) + HARVESTER.period) % HARVESTER.period;
  const f = t / HARVESTER.period;
  return (f < 0.5 ? f * 2 - 0.5 : 0.5 - (f - 0.5) * 2) * HARVESTER.span;
}
/**
 * Farm tractor: the draft interaction. Patrols a straight lane ping-pong;
 * trucks tucked in the slipstream behind it gain speed, while touching
 * the tractor itself costs heavy (non-lethal) damage with a 1s cooldown.
 */
export const TRACTOR = {
  period: 12,
  span: 40,
  /** Slipstream box behind the nose (local units, extends -Z). */
  draftW: 5,
  draftL: 14,
  /** Kinematic slipstream shove in units per second inside the draft box. */
  boost: 9,
  damage: 10000,
  /** Minimum seconds between contact hits. */
  cooldown: 1,
  /** Tractor body half-extents for the contact check. */
  bodyR: 2.6,
} as const;
/** Tractor lane offset for phase-shifted time (triangle ping-pong). */
export function tractorLane(shifted: number) {
  const t = ((shifted % TRACTOR.period) + TRACTOR.period) % TRACTOR.period;
  const f = t / TRACTOR.period;
  return (f < 0.5 ? f * 2 - 0.5 : 0.5 - (f - 0.5) * 2) * TRACTOR.span;
}
/** Clam-snapper bed rocks; cars drive between them under the snapping shell. */
export const CLAM_BED = { w: 3, h: 3, d: 6, x: 6.5 } as const;
export const UW_CORAL = { w: 10, h: 7, d: 10 } as const;
export const UW_HULL = { w: 22, h: 9, d: 8 } as const;
export const UW_BIOLUM = { w: 4, h: 6, d: 4 } as const;
export const UW_COLUMN = { w: 4, h: 14, d: 4 } as const;
export const UW_TUNNEL = { postW: 2, postH: 9, postD: 16, postX: 6 } as const;
/**
 * Eel arc: a lurking moray discharges a radial shock on a fixed period,
 * lethal inside its radius. Flanked off the drive line like a storm cell.
 */
export const EEL_ARC = {
  period: 6,
  radius: 6,
  damage: 10000,
  /** The arc mesh lingers this long after each discharge. */
  flash: 0.45,
} as const;
/**
 * Bubble geyser: vents a bursting bubble shell onto a fixed target on a
 * fixed period; the burst is lethal inside its radius. The shell lands at
 * the vent position plus range along its aim (yaw 0 aims +Z, like hanabi).
 */
export const BUBBLE_GEYSER = {
  period: 7,
  /** Shell flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Geyser vent furniture, shared by the collider builder and the artist. */
export const GEYSER_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Shells currently airborne for phase-shifted time (at most one per vent). */
export function geyserFlight(shifted: number) {
  const t = ((shifted % BUBBLE_GEYSER.period) + BUBBLE_GEYSER.period) % BUBBLE_GEYSER.period;
  // Shells launch at period start and land `fuse` seconds later.
  if (t >= BUBBLE_GEYSER.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / BUBBLE_GEYSER.fuse };
}
/** Flytrap-snapper soil mounds; cars drive between them under the snapping jaws. */
export const FLYTRAP_BED = { w: 3, h: 4, d: 6, x: 6.5 } as const;
export const IN_GRASS = { w: 6, h: 18, d: 6 } as const;
export const IN_HONEY = { w: 14, h: 8, d: 3 } as const;
export const IN_FLOWER = { w: 4, h: 22, d: 4 } as const;
export const IN_TWIG = { w: 4, h: 6, d: 4 } as const;
export const IN_LILY = { postW: 2, postH: 12, postD: 16, postX: 6 } as const;
/**
 * Frog gulp: a lurking bullfrog snaps its tongue out on a fixed period,
 * lethal inside its radius. Flanked off the drive line like a storm cell.
 */
export const FROG_GULP = {
  period: 6,
  radius: 6,
  damage: 10000,
  /** The tongue mesh lingers this long after each gulp. */
  flash: 0.45,
} as const;
/**
 * Centipede patrol: a giant centipede crawls a straight lane ping-pong;
 * touching it costs heavy (non-lethal) damage with a 1s cooldown.
 * Yaw 0 patrols world X across a +Z road; yaw PI/2 patrols world Z.
 */
export const CENTIPEDE = {
  period: 10,
  /** Patrol span in local X (from -span/2 to +span/2). */
  span: 24,
  damage: 10000,
  /** Minimum seconds between contact hits. */
  cooldown: 1,
  /** Centipede body half-extents for the contact check. */
  bodyR: 2.6,
} as const;
/** Centipede lane offset for phase-shifted time (triangle ping-pong). */
export function centipedeLane(shifted: number) {
  const t = ((shifted % CENTIPEDE.period) + CENTIPEDE.period) % CENTIPEDE.period;
  const f = t / CENTIPEDE.period;
  return (f < 0.5 ? f * 2 - 0.5 : 0.5 - (f - 0.5) * 2) * CENTIPEDE.span;
}
/** Pendulum-swinger gate posts; cars drive between them under the sweeping bob. */
export const PENDULUM_BED = { w: 3, h: 12, d: 3, x: 6.5 } as const;
export const CW_GEAR = { w: 6, h: 10, d: 6 } as const;
export const CW_FRAME = { w: 4, h: 12, d: 4 } as const;
export const CW_PISTON = { w: 14, h: 8, d: 3 } as const;
export const CW_FACE = { postW: 2, postH: 12, postD: 16, postX: 6 } as const;
export const CW_PIPE = { w: 4, h: 14, d: 4 } as const;
/**
 * Clockhand sweeper: tower with sweeping clock hands, lethal when a hand
 * crosses the truck. Hands spin in the local XY plane (facing local +Z,
 * down-road); yaw 0 faces a +Z road. Hand angle advances 2*PI per period.
 */
export const CLOCKHAND = {
  towerW: 3,
  towerH: 14,
  hubY: 12,
  /** Hand tip radius; the kill annulus spans [inner, reach]. */
  reach: 11.5,
  inner: 3,
  period: 4,
  /** Half-angle of the hand chord that counts as contact. */
  bite: 0.4,
  blades: 2,
} as const;
/** Hand angle (radians, 0 = pointing down) for phase-shifted time. */
export function clockhandAngle(shifted: number) {
  const t = ((shifted % CLOCKHAND.period) + CLOCKHAND.period) % CLOCKHAND.period;
  return (t / CLOCKHAND.period) * Math.PI * 2;
}
/** True while any hand points near straight down (the road threat pose). */
export function clockhandBladeDown(shifted: number) {
  const step = (Math.PI * 2) / CLOCKHAND.blades;
  let d = clockhandAngle(shifted) % step;
  if (d > step / 2) d -= step;
  if (d < -step / 2) d += step;
  return Math.abs(d) < CLOCKHAND.bite;
}
/**
 * Spring launcher: winds up and lobs a cog shell onto a fixed target on a
 * fixed period; the burst is lethal inside its radius. The shell lands at
 * the vent position plus range along its aim (yaw 0 aims +Z, like hanabi).
 */
export const SPRING_LAUNCHER = {
  period: 7,
  /** Shell flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Launcher housing furniture, shared by the collider builder and the artist. */
export const LAUNCHER_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Shells currently airborne for phase-shifted time (at most one per vent). */
export function springFlight(shifted: number) {
  const t = ((shifted % SPRING_LAUNCHER.period) + SPRING_LAUNCHER.period) % SPRING_LAUNCHER.period;
  // Shells launch at period start and land `fuse` seconds later.
  if (t >= SPRING_LAUNCHER.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / SPRING_LAUNCHER.fuse };
}
/** Rolling-pin gate posts; cars drive between them under the sweeping pin. */
export const ROLLING_BED = { w: 3, h: 12, d: 3, x: 6.5 } as const;
export const KT_POT = { w: 8, h: 9, d: 8 } as const;
export const KT_IRON = { w: 10, h: 7, d: 8 } as const;
export const KT_MEATBALL = { w: 6, h: 6, d: 6 } as const;
export const KT_CEREAL = { w: 7, h: 12, d: 4 } as const;
export const KT_SPOON = { w: 4, h: 13, d: 4 } as const;
/**
 * Mixer blade: stand mixer with spinning beaters, lethal when a blade
 * crosses the truck. Blades spin in the local XY plane (facing local +Z,
 * down-road); yaw 0 faces a +Z road. Blade angle advances 2*PI per period.
 */
export const MIXER = {
  towerW: 3,
  towerH: 14,
  hubY: 12,
  /** Blade tip radius; the kill annulus spans [inner, reach]. */
  reach: 11.5,
  inner: 3,
  period: 4,
  /** Half-angle of the blade chord that counts as contact. */
  bite: 0.4,
  blades: 2,
} as const;
/** Blade angle (radians, 0 = pointing down) for phase-shifted time. */
export function mixerAngle(shifted: number) {
  const t = ((shifted % MIXER.period) + MIXER.period) % MIXER.period;
  return (t / MIXER.period) * Math.PI * 2;
}
/** True while any blade points near straight down (the road threat pose). */
export function mixerBladeDown(shifted: number) {
  const step = (Math.PI * 2) / MIXER.blades;
  let d = mixerAngle(shifted) % step;
  if (d > step / 2) d -= step;
  if (d < -step / 2) d += step;
  return Math.abs(d) < MIXER.bite;
}
/**
 * Toaster launcher: pops up and launches a toast slice onto a fixed target
 * on a fixed period; the burst is lethal inside its radius. The toast lands
 * at the toaster position plus range along its aim (yaw 0 aims +Z, like hanabi).
 */
export const TOASTER_LAUNCHER = {
  period: 7,
  /** Toast flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Toaster housing furniture, shared by the collider builder and the artist. */
export const TOASTER_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Toasts currently airborne for phase-shifted time (at most one per vent). */
export function toasterFlight(shifted: number) {
  const t = ((shifted % TOASTER_LAUNCHER.period) + TOASTER_LAUNCHER.period) % TOASTER_LAUNCHER.period;
  // Toasts launch at period start and land `fuse` seconds later.
  if (t >= TOASTER_LAUNCHER.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / TOASTER_LAUNCHER.fuse };
}
/** Firewall-gate posts; cars drive between them under the sweeping firewall. */
export const FIREWALL_GATE = { w: 3, h: 12, d: 3, x: 6.5 } as const;
export const DG_RACK = { w: 8, h: 10, d: 6 } as const;
export const DG_CAPACITOR = { w: 8, h: 9, d: 8 } as const;
export const DG_PYLON = { w: 6, h: 14, d: 6 } as const;
export const DG_COIL = { w: 9, h: 6, d: 9 } as const;
export const DG_OBELISK = { w: 5, h: 13, d: 5 } as const;
/**
 * Antivirus sweeper: a scanner tower with spinning sensor arms, lethal when
 * an arm crosses the truck. Arms spin in the local XY plane (facing local
 * +Z, down-road); yaw 0 faces a +Z road. Arm angle advances 2*PI per period.
 */
export const ANTIVIRUS = {
  towerW: 3,
  towerH: 14,
  hubY: 12,
  /** Arm tip radius; the kill annulus spans [inner, reach]. */
  reach: 11.5,
  inner: 3,
  period: 4,
  /** Half-angle of the arm chord that counts as contact. */
  bite: 0.4,
  blades: 2,
} as const;
/** Arm angle (radians, 0 = pointing down) for phase-shifted time. */
export function antivirusAngle(shifted: number) {
  const t = ((shifted % ANTIVIRUS.period) + ANTIVIRUS.period) % ANTIVIRUS.period;
  return (t / ANTIVIRUS.period) * Math.PI * 2;
}
/** True while any arm points near straight down (the road threat pose). */
export function antivirusBladeDown(shifted: number) {
  const step = (Math.PI * 2) / ANTIVIRUS.blades;
  let d = antivirusAngle(shifted) % step;
  if (d > step / 2) d -= step;
  if (d < -step / 2) d += step;
  return Math.abs(d) < ANTIVIRUS.bite;
}
/**
 * Glitch mortar: compiles and launches a glitch packet onto a fixed target
 * on a fixed period; the burst is lethal inside its radius. The packet lands
 * at the mortar position plus range along its aim (yaw 0 aims +Z, like hanabi).
 */
export const GLITCH_LAUNCHER = {
  period: 7,
  /** Packet flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Mortar housing furniture, shared by the collider builder and the artist. */
export const GLITCH_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Packets currently airborne for phase-shifted time (at most one per vent). */
export function glitchFlight(shifted: number) {
  const t = ((shifted % GLITCH_LAUNCHER.period) + GLITCH_LAUNCHER.period) % GLITCH_LAUNCHER.period;
  // Packets launch at period start and land `fuse` seconds later.
  if (t >= GLITCH_LAUNCHER.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / GLITCH_LAUNCHER.fuse };
}
/** Sandstone-crusher jambs; cars drive between them under the crushing slab. */
export const SANDSTONE_CRUSHER = { w: 3, h: 12, d: 3, x: 6.5 } as const;
export const EG_COLUMN = { w: 6, h: 14, d: 6 } as const;
export const EG_OBELISK = { w: 5, h: 15, d: 5 } as const;
export const EG_STATUE = { w: 8, h: 13, d: 7 } as const;
export const EG_PALM = { w: 6, h: 13, d: 6 } as const;
export const EG_SARCOPHAGUS = { w: 5, h: 5, d: 10 } as const;
/**
 * Anubis sweeper: a jackal statue with sweeping khopesh arms, lethal when
 * a blade crosses the truck. Arms spin in the local XY plane (facing local
 * +Z, down-road); yaw 0 faces a +Z road. Arm angle advances 2*PI per period.
 */
export const ANUBIS = {
  towerW: 3,
  towerH: 14,
  hubY: 12,
  /** Blade tip radius; the kill annulus spans [inner, reach]. */
  reach: 11.5,
  inner: 3,
  period: 4,
  /** Half-angle of the blade chord that counts as contact. */
  bite: 0.4,
  blades: 2,
} as const;
/** Blade angle (radians, 0 = pointing down) for phase-shifted time. */
export function anubisAngle(shifted: number) {
  const t = ((shifted % ANUBIS.period) + ANUBIS.period) % ANUBIS.period;
  return (t / ANUBIS.period) * Math.PI * 2;
}
/** True while any blade points near straight down (the road threat pose). */
export function anubisBladeDown(shifted: number) {
  const step = (Math.PI * 2) / ANUBIS.blades;
  let d = anubisAngle(shifted) % step;
  if (d > step / 2) d -= step;
  if (d < -step / 2) d += step;
  return Math.abs(d) < ANUBIS.bite;
}
/**
 * Scarab mortar: hurls a live scarab swarm onto a fixed target on a fixed
 * period; the burst is lethal inside its radius. The swarm lands at the
 * mortar position plus range along its aim (yaw 0 aims +Z, like hanabi).
 */
export const SCARAB_LAUNCHER = {
  period: 7,
  /** Swarm flight seconds; the target ring pulses while one is airborne. */
  fuse: 2,
  range: 14,
  radius: 5,
} as const;
/** Mortar housing furniture, shared by the collider builder and the artist. */
export const SCARAB_BASE = { w: 2.4, h: 3, d: 2.4 } as const;
/** Swarms currently airborne for phase-shifted time (at most one per vent). */
export function scarabFlight(shifted: number) {
  const t = ((shifted % SCARAB_LAUNCHER.period) + SCARAB_LAUNCHER.period) % SCARAB_LAUNCHER.period;
  // Swarms launch at period start and land `fuse` seconds later.
  if (t >= SCARAB_LAUNCHER.fuse) return { flying: false, f: 0 };
  return { flying: true, f: t / SCARAB_LAUNCHER.fuse };
}
