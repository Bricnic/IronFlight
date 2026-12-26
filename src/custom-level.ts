import { sceneKinds, sceneModel, pickupKinds, validVariant, type Variant } from "./tours/prefabs";
import { brushKinds, isBrush, journeyKinds, isJourney, validMotion, type Motion } from "./journeys/types";
export const mineKinds = [
  "tnt-pile",
  "nitro-barrel",
  "mine-rubble",
  "mole-hole",
  "millipede-wall",
  "warning-sign",
  "mine-torch",
  "ore-cluster",
  "mine-train",
  "magic-portal",
  "magic-portal-exit",
  "mine-arch",
  "quarry-bluff",
  "nightmare-centipede",
] as const;
export const isMine = (kind: string) =>
  (mineKinds as readonly string[]).includes(kind);
import { gates, type CustomTrackId, type Point, type Track } from "./tracks";
import { isConvexFootprint } from "./solid-clip";
import { PIANO_KEY_COUNT } from "./piano-keys";
export const TEXTURE_IDS = [
  "asphalt_02",
  "grass_ground",
  "green_metal_rust",
  "rock_06",
  "concrete_floor_02",
  "concrete_layers_02",
  "cracked_red_ground",
  "dark_rock_02",
  "coast_sand_rocks_02",
  "brown_mud_leaves_01",
  "monastery_stone_floor",
  "blue_plaster_wall",
  "bark_brown_01",
  "snow_01",
  "marble_01",
  "cave_wall_01",
  "glow_moss_01",
  "crystal_vein_01",
  "pink_frosting_01",
  "candy_cream_01",
  "pond_ice_01",
  "toy_table_wood",
  "station_deck_01",
  "moon_regolith_01",
  "temple_stone_01",
  "canyon_sand_01",
  "dock_planks_01",
  "sky_meadow_01",
  "castle_stone_01",
  "neon_asphalt_01",
  "mine_dirt",
  "mine_rock",
  "mine_gold",
  "mine_gems",
  "mine_fissure",
  "red_bricks",
  "paper_stock",
  "paper_gilt",
  "paper_cloth",
  "paper_chart",
  "paper_ink",
  "paper_brass",
  "herd_clay",
  "herd_mud",
  "herd_fern",
  "herd_basalt",
  "herd_wood",
  "herd_hide",
  "rail_teal",
  "rail_red",
  "rail_slate",
  "rail_tread",
  "rail_stone",
  "rail_glass",
  "concert_parquet",
  "concert_velvet",
  "cap_mosaic",
  "moss_tuft",
  "studio_asphalt",
  "stage_boards",
  "sidereal_brass",
  "celestial_tile",
  "reef_nacre",
  "coral_shale",
  "souk_weave",
  "souk_cobbles",
  "kite_silk",
  "kite_bamboo",
  "kiln_glaze",
  "kiln_brick",
  "polar_grid",
  "polar_ice",
] as const;
export type TextureId = (typeof TEXTURE_IDS)[number];
export const PROP_PREFAB_KINDS = [
  "sign",
  "trash",
  "barrel",
  "gravestone",
  "snowman",
  "snowball",
  "skull",
  "pumpkin",
  "candy-apple",
  "gumdrop-boulder",
  "peppermint-barrel",
  "chocolate-crate",
  "cotton-candy-cart",
  "lollipop-stand",
  "christmas-ornament",
  "christmas-snow-boulder",
  "christmas-cracker-barrel",
  "christmas-gift-wall",
  "christmas-market-stall",
  "christmas-gift-crate",
  "christmas-cocoa-cart",
  "cookie",
  "cracker",
  "fruit",
  "supply-crate",
  "oxygen-tank",
  "idol-totem",
  "torch-post",
  "tnt-crate",
  "wanted-sign",
  "powder-keg",
  "ball-stack",
  "kite",
  "wind-chime",
  "quintain",
  "hay-bale",
  "holo-sign",
  "parking-meter",
  "paper-lantern",
  "koi-nobori",
  "corn-stalk",
  "milk-churn",
  "pearl-orb",
  "kelp-bundle",
  "dew-drop",
  "pollen-puff",
  "loose-cog",
  "mainspring-coil",
  "wall-piece",
  "cookie-crumb",
  "sugar-cube",
  "data-chip",
  "pixel-cube",
  "canopic-jar",
  "scarab-idol",
] as const;
export const COMIC_PREFAB_KINDS = [
  "book",
  "teeth",
  "computer",
  "flippers",
  "donut",
  "hydrant",
  "burner",
  "water",
  "potion",
  "shark-pool",
  "ocean",
] as const;
/** Comic jaw traps: the chomping plate family, scalable like dinosaurs. */
export const JAW_PREFAB_KINDS = [
  "book",
  "teeth",
  "computer",
  "flippers",
  "donut",
] as const;
export const COURSE_PREFAB_KINDS = [
  "carousel",
  "bumper-arena",
  "bumper-arena-xl",
  "hot-air-balloon",
  "hammer",
  "axe",
  "trampoline",
  "ghost",
  "loop",
  "dragon",
  "lamp",
  "grandstand",
  "boost-pad",
] as const;
/** Space collection: station decor, moon rocks, and live hazards. */
export const SPACE_PREFAB_KINDS = [
  "station-pillar",
  "solar-panel",
  "satellite-dish",
  "moon-rock",
  "space-crate",
  "station-tower",
  "habitat-dome",
  "asteroid",
  "meteor",
  "alien",
  "ufo",
] as const;
export type SpaceKind = (typeof SPACE_PREFAB_KINDS)[number];
export function isSpace(kind: string): kind is SpaceKind {
  return (SPACE_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Triple-Loop-style booster footprint in world units, shared by sim and view. */
export const BOOST_PAD = { w: 10, d: 12 } as const;
export const DINOSAUR_PREFAB_KINDS = ["raptor", "pterosaur", "spinosaurus", "ember-wyvern"] as const;
export type DinosaurKind = (typeof DINOSAUR_PREFAB_KINDS)[number];
export function isDinosaur(kind: string): kind is DinosaurKind {
  return (DINOSAUR_PREFAB_KINDS as readonly string[]).includes(kind);
}
export const GAUNTLET_PREFAB_KINDS = [
  "start-gate", "screw-field", "volcano", "spike-gates", "drill-tank", "crusher-claw", "window-gate",
] as const;
export type GauntletKind = (typeof GAUNTLET_PREFAB_KINDS)[number];
export function isGauntletMachine(kind: string): kind is GauntletKind {
  return (GAUNTLET_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Candy-land decor: solid non-lethal scenery served through the dungeon pipeline. */
export const CANDY_PREFAB_KINDS = [
  "candy-cane-arch",
  "gumdrop-tree",
  "chocolate-barrier",
  "cotton-candy-stall",
  "gumball-lamp",
] as const;
export type CandyKind = (typeof CANDY_PREFAB_KINDS)[number];
export function isCandyDecor(kind: string): kind is CandyKind {
  return (CANDY_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Candy-land lethal traps: snap-cycle insta-kill hazards served through the dungeon pipeline. */
export const CANDY_LETHAL_PREFAB_KINDS = [
  "jawbreaker-crusher",
  "candy-snap-jaws",
  "gummy-vice",
  "peppermint-slammer",
  "taffy-snapper",
  "licorice-shears",
  "sugar-chomper",
  "caramel-crusher",
] as const;
export type CandyLethalKind = (typeof CANDY_LETHAL_PREFAB_KINDS)[number];
export function isCandyLethal(kind: string): kind is CandyLethalKind {
  return (CANDY_LETHAL_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Christmas decor: solid non-lethal scenery served through the dungeon pipeline. */
export const CHRISTMAS_PREFAB_KINDS = [
  "christmas-tree",
  "christmas-light-arch",
  "christmas-lantern",
  "christmas-reindeer",
] as const;
export type ChristmasKind = (typeof CHRISTMAS_PREFAB_KINDS)[number];
export function isChristmasDecor(kind: string): kind is ChristmasKind {
  return (CHRISTMAS_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Christmas lethal traps: snap-cycle insta-kill hazards served through the dungeon pipeline. */
export const CHRISTMAS_LETHAL_PREFAB_KINDS = [
  "christmas-nutcracker",
  "christmas-ice-vice",
  "christmas-toy-chomper",
  "christmas-yeti-jaws",
  "christmas-ornament-slammer",
  "christmas-sleigh-crusher",
  "christmas-icicle-shears",
  "christmas-tinsel-snapper",
] as const;
export type ChristmasLethalKind = (typeof CHRISTMAS_LETHAL_PREFAB_KINDS)[number];
export function isChristmasLethal(kind: string): kind is ChristmasLethalKind {
  return (CHRISTMAS_LETHAL_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Shipyard prefabs: the roaming pelican, the dragging anchor, the departing ship. */
export const SHIPYARD_PREFAB_KINDS = ["pelican", "anchor", "ship"] as const;
export type ShipyardKind = (typeof SHIPYARD_PREFAB_KINDS)[number];
export function isShipyard(kind: string): kind is ShipyardKind {
  return (SHIPYARD_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Toybox prefabs: the speed tube, the automated teeter-totter, the killer mailbox. */
export const TOYBOX_PREFAB_KINDS = ["speed-tube", "teeter-totter", "mailbox"] as const;
export type ToyboxKind = (typeof TOYBOX_PREFAB_KINDS)[number];
export function isToybox(kind: string): kind is ToyboxKind {
  return (TOYBOX_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Birthday prefabs: the toppling candle, the car-napping balloon, the jumping card, the part-shaking bouncy castle, the drivable cake centerpieces. */
export const BIRTHDAY_PREFAB_KINDS = ["birthday-candle", "helium-balloon", "birthday-card", "gift-crusher", "bouncy-castle", "birthday-cake-grand", "birthday-cake-table"] as const;
export type BirthdayKind = (typeof BIRTHDAY_PREFAB_KINDS)[number];
export function isBirthday(kind: string): kind is BirthdayKind {
  return (BIRTHDAY_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Mystic prefabs: cave crawlers, dust moths, fleeing bats and glow decor. */
export const MYSTIC_PREFAB_KINDS = ["cave-caterpillar", "cave-moth", "cave-bat", "glow-mushroom", "cave-fairy", "firefly"] as const;
export type MysticKind = (typeof MYSTIC_PREFAB_KINDS)[number];
export function isMystic(kind: string): kind is MysticKind {
  return (MYSTIC_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Hollow prefabs: the web-spinning spider that runs down stuck trucks. */
export const HOLLOW_PREFAB_KINDS = ["spider"] as const;
export type HollowKind = (typeof HOLLOW_PREFAB_KINDS)[number];
export function isHollow(kind: string): kind is HollowKind {
  return (HOLLOW_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Sweet-dream decor: solid non-lethal candy-party scenery. */
export const SWEET_DREAM_PREFAB_KINDS = [
  "bunting-string",
  "balloon-pole",
  "cupcake",
  "gift-box",
  "party-hat",
] as const;
export type SweetDreamKind = (typeof SWEET_DREAM_PREFAB_KINDS)[number];
export function isSweetDream(kind: string): kind is SweetDreamKind {
  return (SWEET_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Winter-dream decor: solid non-lethal gingerbread scenery. */
export const WINTER_DREAM_PREFAB_KINDS = [
  "gingerbread-house",
  "gingerbread-castle",
  "frosted-pine",
  "peppermint-buoy",
  "ski-lift-tower",
  "sled",
] as const;
export type WinterDreamKind = (typeof WINTER_DREAM_PREFAB_KINDS)[number];
export function isWinterDream(kind: string): kind is WinterDreamKind {
  return (WINTER_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Spooky-dream decor: solid non-lethal haunted scenery. */
export const SPOOKY_DREAM_PREFAB_KINDS = [
  "jack-o-lantern",
  "dead-tree",
  "gargoyle",
  "iron-fence",
  "spooky-bunting",
] as const;
export type SpookyDreamKind = (typeof SPOOKY_DREAM_PREFAB_KINDS)[number];
export function isSpookyDream(kind: string): kind is SpookyDreamKind {
  return (SPOOKY_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Toybox-dream decor: solid non-lethal tabletop toys. */
export const TOYBOX_DREAM_PREFAB_KINDS = [
  "rubber-duck",
  "brick-arch",
  "domino",
  "toy-die",
  "gummy-bear",
  "toy-train",
] as const;
export type ToyboxDreamKind = (typeof TOYBOX_DREAM_PREFAB_KINDS)[number];
export function isToyboxDream(kind: string): kind is ToyboxDreamKind {
  return (TOYBOX_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Stunt-dream decor: solid non-lethal fairground rides. */
export const STUNT_DREAM_PREFAB_KINDS = [
  "ferris-wheel",
  "ring-of-fire",
  "drop-tower",
  "ticket-booth",
  "marquee-star",
] as const;
export type StuntDreamKind = (typeof STUNT_DREAM_PREFAB_KINDS)[number];
export function isStuntDream(kind: string): kind is StuntDreamKind {
  return (STUNT_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Industrial-dream decor: solid non-lethal factory machinery. */
export const INDUSTRIAL_DREAM_PREFAB_KINDS = [
  "smokestack",
  "power-pylon",
  "gear-works",
  "scrap-pile",
  "pipe-arch",
  "slime-tank",
] as const;
export type IndustrialDreamKind = (typeof INDUSTRIAL_DREAM_PREFAB_KINDS)[number];
export function isIndustrialDream(kind: string): kind is IndustrialDreamKind {
  return (INDUSTRIAL_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Outdoor-dream decor: solid non-lethal canyon scenery. */
export const OUTDOOR_DREAM_PREFAB_KINDS = [
  "pine-tree",
  "mesa-rock",
  "trail-arch",
  "waterfall",
  "raft-pond",
  "compass-rock",
] as const;
export type OutdoorDreamKind = (typeof OUTDOOR_DREAM_PREFAB_KINDS)[number];
export function isOutdoorDream(kind: string): kind is OutdoorDreamKind {
  return (OUTDOOR_DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Lost-temple decor: solid non-lethal jungle-ruin scenery. */
export const TEMPLE_PREFAB_KINDS = [
  "temple-pillar",
  "jungle-arch",
  "ruin-wall",
  "idol-head",
  "vine-gate",
  "sun-disc",
] as const;
export type TempleKind = (typeof TEMPLE_PREFAB_KINDS)[number];
export function isTempleDecor(kind: string): kind is TempleKind {
  return (TEMPLE_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Wild-west decor: solid non-lethal frontier scenery. */
export const WEST_PREFAB_KINDS = [
  "canyon-arch",
  "mine-shaft",
  "water-tower",
  "saloon-facade",
  "gold-cart",
  "windmill-pump",
] as const;
export type WestKind = (typeof WEST_PREFAB_KINDS)[number];
export function isWestDecor(kind: string): kind is WestKind {
  return (WEST_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Wild-west hazards: the oncoming train, served through the dungeon pipeline. */
export const WEST_HAZARD_KINDS = ["train"] as const;
export type WestHazardKind = (typeof WEST_HAZARD_KINDS)[number];
export function isWestHazard(kind: string): kind is WestHazardKind {
  return (WEST_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Buccaneer decor: solid non-lethal pirate scenery. */
export const BAY_PREFAB_KINDS = [
  "palm-tree",
  "pirate-mast",
  "treasure-chest",
  "ship-hull",
  "dock-crane",
  "skull-rock",
] as const;
export type BayKind = (typeof BAY_PREFAB_KINDS)[number];
export function isBayDecor(kind: string): kind is BayKind {
  return (BAY_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Buccaneer hazards: cannons and kraken tentacles, served through the dungeon pipeline. */
export const BAY_HAZARD_KINDS = ["cannon", "kraken-tentacle"] as const;
export type BayHazardKind = (typeof BAY_HAZARD_KINDS)[number];
export function isBayHazard(kind: string): kind is BayHazardKind {
  return (BAY_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Cloud decor: solid non-lethal sky-island scenery. */
export const CLOUD_PREFAB_KINDS = [
  "cloud-puff",
  "rainbow-arch",
  "floating-rock",
  "island-keel",
  "sky-lantern",
  "zephyr-flag",
] as const;
export type CloudKind = (typeof CLOUD_PREFAB_KINDS)[number];
export function isCloudDecor(kind: string): kind is CloudKind {
  return (CLOUD_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Cloud hazards: the lightning storm cell, served through the dungeon pipeline. */
export const CLOUD_HAZARD_KINDS = ["storm-cloud"] as const;
export type CloudHazardKind = (typeof CLOUD_HAZARD_KINDS)[number];
export function isCloudHazard(kind: string): kind is CloudHazardKind {
  return (CLOUD_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Medieval decor: solid non-lethal castle scenery. */
export const MEDIEVAL_PREFAB_KINDS = [
  "castle-wall",
  "castle-gate",
  "guard-tower",
  "drawbridge",
  "banner-pole",
  "village-hut",
] as const;
export type MedievalKind = (typeof MEDIEVAL_PREFAB_KINDS)[number];
export function isMedievalDecor(kind: string): kind is MedievalKind {
  return (MEDIEVAL_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Medieval hazards: the stone-lobbing catapult, served through the dungeon pipeline. */
export const MEDIEVAL_HAZARD_KINDS = ["catapult"] as const;
export type MedievalHazardKind = (typeof MEDIEVAL_HAZARD_KINDS)[number];
export function isMedievalHazard(kind: string): kind is MedievalHazardKind {
  return (MEDIEVAL_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Neon decor: solid non-lethal night-city scenery. */
export const NEON_PREFAB_KINDS = [
  "neon-pylon",
  "holo-billboard",
  "rooftop-vent",
  "sky-bridge",
  "traffic-signal",
  "synth-sun",
] as const;
export type NeonKind = (typeof NEON_PREFAB_KINDS)[number];
export function isNeonDecor(kind: string): kind is NeonKind {
  return (NEON_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Neon hazards: the cycling laser grid, served through the dungeon pipeline. */
export const NEON_HAZARD_KINDS = ["laser-grid"] as const;
export type NeonHazardKind = (typeof NEON_HAZARD_KINDS)[number];
export function isNeonHazard(kind: string): kind is NeonHazardKind {
  return (NEON_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Sakura decor: solid non-lethal blossom-festival scenery. */
export const SAKURA_PREFAB_KINDS = [
  "sakura-tree",
  "torii-gate",
  "stone-lantern",
  "koi-pond",
  "bamboo-cluster",
] as const;
export type SakuraKind = (typeof SAKURA_PREFAB_KINDS)[number];
export function isSakuraDecor(kind: string): kind is SakuraKind {
  return (SAKURA_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Sakura hazards: leaping koi, firework mortars, slam beams, petal gusts. */
export const SAKURA_HAZARD_KINDS = [
  "leaping-koi",
  "hanabi-mortar",
  "torii-slammer",
  "petal-gust",
] as const;
export type SakuraHazardKind = (typeof SAKURA_HAZARD_KINDS)[number];
export function isSakuraHazard(kind: string): kind is SakuraHazardKind {
  return (SAKURA_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Farm decor: solid non-lethal barnyard scenery. */
export const FARM_PREFAB_KINDS = [
  "red-barn",
  "corn-row",
  "farm-fence",
  "water-tower",
  "scarecrow",
] as const;
export type FarmKind = (typeof FARM_PREFAB_KINDS)[number];
export function isFarmDecor(kind: string): kind is FarmKind {
  return (FARM_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Farm hazards: sweeper windmills, patrol harvesters, slam forks, tractors. */
export const FARM_HAZARD_KINDS = [
  "windmill-sweeper",
  "combine-harvester",
  "pitchfork-slammer",
  "farm-tractor",
] as const;
export type FarmHazardKind = (typeof FARM_HAZARD_KINDS)[number];
export function isFarmHazard(kind: string): kind is FarmHazardKind {
  return (FARM_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Underwater decor: solid non-lethal sunken scenery. */
export const UNDERWATER_PREFAB_KINDS = [
  "coral-formation",
  "shipwreck-hull",
  "biolum-plant",
  "sunken-column",
  "glass-tunnel",
] as const;
export type UnderwaterKind = (typeof UNDERWATER_PREFAB_KINDS)[number];
export function isUnderwaterDecor(kind: string): kind is UnderwaterKind {
  return (UNDERWATER_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Underwater hazards: snap-cycle clams, radial eel arcs, lobbed geyser bursts. */
export const UNDERWATER_HAZARD_KINDS = [
  "clam-snapper",
  "eel-arc",
  "bubble-geyser",
] as const;
export type UnderwaterHazardKind = (typeof UNDERWATER_HAZARD_KINDS)[number];
export function isUnderwaterHazard(kind: string): kind is UnderwaterHazardKind {
  return (UNDERWATER_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Insect decor: solid non-lethal garden scenery at ant scale. */
export const INSECT_PREFAB_KINDS = [
  "grass-blade",
  "lily-pad",
  "honeycomb-wall",
  "flower-stalk",
  "twig-fence",
] as const;
export type InsectKind = (typeof INSECT_PREFAB_KINDS)[number];
export function isInsectDecor(kind: string): kind is InsectKind {
  return (INSECT_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Insect hazards: snap-cycle flytraps, gulping frogs, patrolling centipedes. */
export const INSECT_HAZARD_KINDS = [
  "flytrap-snapper",
  "frog-gulp",
  "centipede-patrol",
] as const;
export type InsectHazardKind = (typeof INSECT_HAZARD_KINDS)[number];
export function isInsectHazard(kind: string): kind is InsectHazardKind {
  return (INSECT_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Clockwork decor: solid non-lethal brass-and-copper machine scenery. */
export const CLOCKWORK_PREFAB_KINDS = [
  "brass-gear",
  "pendulum-frame",
  "piston-bank",
  "clock-face",
  "copper-pipe",
] as const;
export type ClockworkKind = (typeof CLOCKWORK_PREFAB_KINDS)[number];
export function isClockworkDecor(kind: string): kind is ClockworkKind {
  return (CLOCKWORK_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Clockwork hazards: sweeping pendulums, clockhand rotors, spring launchers. */
export const CLOCKWORK_HAZARD_KINDS = [
  "pendulum-swinger",
  "clockhand-sweeper",
  "spring-launcher",
] as const;
export type ClockworkHazardKind = (typeof CLOCKWORK_HAZARD_KINDS)[number];
export function isClockworkHazard(kind: string): kind is ClockworkHazardKind {
  return (CLOCKWORK_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Kitchen decor: solid non-lethal oversized cookware and pantry scenery. */
export const KITCHEN_PREFAB_KINDS = [
  "boiling-pot",
  "waffle-iron",
  "meatball",
  "cereal-box",
  "soup-spoon",
] as const;
export type KitchenKind = (typeof KITCHEN_PREFAB_KINDS)[number];
export function isKitchenDecor(kind: string): kind is KitchenKind {
  return (KITCHEN_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Kitchen hazards: rolling pins, mixer blades, toaster launchers. */
export const KITCHEN_HAZARD_KINDS = [
  "rolling-pin",
  "mixer-blade",
  "toaster-launcher",
] as const;
export type KitchenHazardKind = (typeof KITCHEN_HAZARD_KINDS)[number];
export function isKitchenHazard(kind: string): kind is KitchenHazardKind {
  return (KITCHEN_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Digital decor: solid non-lethal server racks, capacitors and chip scenery. */
export const DIGITAL_PREFAB_KINDS = [
  "server-rack",
  "capacitor-bank",
  "chip-pylon",
  "fiber-coil",
  "pixel-obelisk",
] as const;
export type DigitalKind = (typeof DIGITAL_PREFAB_KINDS)[number];
export function isDigitalDecor(kind: string): kind is DigitalKind {
  return (DIGITAL_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Digital hazards: firewall gates, antivirus sweepers, glitch mortars. */
export const DIGITAL_HAZARD_KINDS = [
  "firewall-gate",
  "antivirus-sweeper",
  "glitch-mortar",
] as const;
export type DigitalHazardKind = (typeof DIGITAL_HAZARD_KINDS)[number];
export function isDigitalHazard(kind: string): kind is DigitalHazardKind {
  return (DIGITAL_HAZARD_KINDS as readonly string[]).includes(kind);
}
/** Egyptian decor: solid non-lethal columns, obelisks and tomb scenery. */
export const EGYPT_PREFAB_KINDS = [
  "sandstone-column",
  "sun-obelisk",
  "pharaoh-statue",
  "desert-palm",
  "sarcophagus",
] as const;
export type EgyptKind = (typeof EGYPT_PREFAB_KINDS)[number];
export function isEgyptDecor(kind: string): kind is EgyptKind {
  return (EGYPT_PREFAB_KINDS as readonly string[]).includes(kind);
}
/** Egyptian hazards: anubis sweepers, sandstone crushers, scarab mortars. */
export const EGYPT_HAZARD_KINDS = [
  "anubis-sweeper",
  "sandstone-crusher",
  "scarab-mortar",
] as const;
export type EgyptHazardKind = (typeof EGYPT_HAZARD_KINDS)[number];
export function isEgyptHazard(kind: string): kind is EgyptHazardKind {
  return (EGYPT_HAZARD_KINDS as readonly string[]).includes(kind);
}
export const DUNGEON_PREFAB_KINDS = [
  "laser-storm",
  "slime-volcano",
  "chocolate-pendulum",
  "chocolate-stomper",
  "hands",
  "scissors",
  "clippers",
  "cage",
  "jail-cell",
  "candle",
  "lime-chomper",
  "cup",
  "clip",
  "robot",
  "guided-pipe",
  "flagpole",
  "cacti-patch",
  "rocker",
  "boulder",
  "road-flames",
  ...SHIPYARD_PREFAB_KINDS,
  ...MYSTIC_PREFAB_KINDS,
  ...HOLLOW_PREFAB_KINDS,
  ...TOYBOX_PREFAB_KINDS,
  ...BIRTHDAY_PREFAB_KINDS,
  ...GAUNTLET_PREFAB_KINDS,
  ...DINOSAUR_PREFAB_KINDS,
  ...CANDY_PREFAB_KINDS,
  ...CANDY_LETHAL_PREFAB_KINDS,
  ...CHRISTMAS_PREFAB_KINDS,
  ...CHRISTMAS_LETHAL_PREFAB_KINDS,
  ...SWEET_DREAM_PREFAB_KINDS,
  ...WINTER_DREAM_PREFAB_KINDS,
  ...SPOOKY_DREAM_PREFAB_KINDS,
  ...TOYBOX_DREAM_PREFAB_KINDS,
  ...STUNT_DREAM_PREFAB_KINDS,
  ...INDUSTRIAL_DREAM_PREFAB_KINDS,
  ...OUTDOOR_DREAM_PREFAB_KINDS,
  ...SPACE_PREFAB_KINDS,
  ...TEMPLE_PREFAB_KINDS,
  ...WEST_PREFAB_KINDS,
  ...WEST_HAZARD_KINDS,
  ...BAY_PREFAB_KINDS,
  ...BAY_HAZARD_KINDS,
  ...CLOUD_PREFAB_KINDS,
  ...CLOUD_HAZARD_KINDS,
  ...MEDIEVAL_PREFAB_KINDS,
  ...MEDIEVAL_HAZARD_KINDS,
  ...NEON_PREFAB_KINDS,
  ...NEON_HAZARD_KINDS,
  ...SAKURA_PREFAB_KINDS,
  ...SAKURA_HAZARD_KINDS,
  ...FARM_PREFAB_KINDS,
  ...FARM_HAZARD_KINDS,
  ...UNDERWATER_PREFAB_KINDS,
  ...UNDERWATER_HAZARD_KINDS,
  ...INSECT_PREFAB_KINDS,
  ...INSECT_HAZARD_KINDS,
  ...CLOCKWORK_PREFAB_KINDS,
  ...CLOCKWORK_HAZARD_KINDS,
  ...KITCHEN_PREFAB_KINDS,
  ...KITCHEN_HAZARD_KINDS,
  ...DIGITAL_PREFAB_KINDS,
  ...DIGITAL_HAZARD_KINDS,
  ...EGYPT_PREFAB_KINDS,
  ...EGYPT_HAZARD_KINDS,
] as const;
/** Gold-star collectible: a spinning chrome star worth permanent garage glory. */
export const DREAM_PREFAB_KINDS = ["wings"] as const;
export type DreamKind = (typeof DREAM_PREFAB_KINDS)[number];
export function isDreamPrefab(kind: string): kind is DreamKind {
  return (DREAM_PREFAB_KINDS as readonly string[]).includes(kind);
}
export const GOLD_STAR_PREFAB_KINDS = ["gold-star"] as const;
export type GoldStarKind = (typeof GOLD_STAR_PREFAB_KINDS)[number];
export function isGoldStar(kind: string): kind is GoldStarKind {
  return (GOLD_STAR_PREFAB_KINDS as readonly string[]).includes(kind);
}
export const LOOSE_BLOCK_PREFAB_KINDS = ["loose-blocks", "glass-pane"] as const;
export const BURNING_COALS_PREFAB_KINDS = ["burning-coals"] as const;
export const FRAGILE_ICE_PREFAB_KINDS = ["fragile-ice", "rickety-plank"] as const;
export const PREFAB_KINDS = [
  ...sceneKinds,
  ...pickupKinds,
  ...mineKinds,
  ...journeyKinds,
  ...brushKinds,
  ...PROP_PREFAB_KINDS,
  ...COMIC_PREFAB_KINDS,
  ...COURSE_PREFAB_KINDS,
  ...DUNGEON_PREFAB_KINDS,
  ...LOOSE_BLOCK_PREFAB_KINDS,
  ...GOLD_STAR_PREFAB_KINDS,
  ...DREAM_PREFAB_KINDS,
  ...BURNING_COALS_PREFAB_KINDS,
  ...FRAGILE_ICE_PREFAB_KINDS,
  "checkpoint",
] as const;
export type PrefabKind = (typeof PREFAB_KINDS)[number];

/**
 * Editor picker sections, grouped by contact behavior (damage figures from
 * dungeon/gauntlet/comic physics):
 * - lethal: insta-kill on contact/strike (snap traps, jaw chompers,
 *   lime-chomper, boulder, volcano, spikes, pelican, spider, mailbox,
 *   birthday-card, asteroid, meteor, train, cannon, kraken-tentacle,
 *   catapult, laser-grid).
 * - dangerous: significant non-instant harm (dinos, poison/confusion,
 *   UFO lasers, fire/water/sharks, gauntlet machines, bumper rams, storms...).
 * - destructibles: knocked over or destroyed (props, loose blocks, ice).
 * - colliders: rigid scenery and harmless interactions such as bats
 *   fleeing, checkpoint crossings and progression pickups.
 */
export type PrefabSection = "colliders" | "destructibles" | "dangerous" | "lethal";

const LETHAL_PREFAB_KINDS = new Set<string>([
  "plasma-rotor", "ice-drill",
  "shard-blade", "kiln-pounder",
  "pinwheel-cutter", "drum-beater",
  "saber-disc", "pestle-press",
  "clam-bite", "urchin-wheel",
  "eclipse-saw", "comet-hammer",
  "slate-trap", "camera-dolly",
  "snap-bloom",
  "clash-cymbals", "baton-sweep",
  "mail-crane",
  "herd-crossing","falling-basalt",
  "book-press", "compass-cutter",
  "hammer", "axe", "robot",
  "farm-tractor", "centipede-patrol", ...DINOSAUR_PREFAB_KINDS,
  "screw-field", "drill-tank", "window-gate", "crusher-claw",
  "nitro-barrel","nightmare-centipede",
  "hands",
  "scissors",
  "clippers",
  "cup",
  "clip",
  ...CANDY_LETHAL_PREFAB_KINDS,
  ...CHRISTMAS_LETHAL_PREFAB_KINDS,
  ...JAW_PREFAB_KINDS,
  "lime-chomper",
  "boulder",
  "volcano",
  "laser-storm",
  "spike-gates",
  "pelican",
  "spider",
  "mailbox",
  "birthday-card",
  "gift-crusher",
  "chocolate-pendulum",
  "chocolate-stomper",
  "asteroid",
  "meteor",
  "train",
  "cannon",
  "kraken-tentacle",
  "catapult",
  "laser-grid",
]);

const DANGEROUS_PREFAB_KINDS = new Set<string>([
  "flux-coil",
  "potter-wheel",
  "wind-sock",
  "spice-brazier",
  "bubble-pump",
  "orbit-well",
  "stunt-flat",
  "spore-puff",
  "semaphore","steam-valve",
  ...brushKinds,
  "club-tail","seed-pod",
  "type-block",
  "slime-volcano",
  "tnt-pile","millipede-wall","mole-hole","mine-rubble",
  "cave-caterpillar",
  "cave-moth",
  "alien",
  "ufo",
  "ghost",
  "dragon",
  "bouncy-castle",
  "helium-balloon",
  "birthday-candle",
  "storm-cloud",
  "burning-coals",
  "hydrant",
  "burner",
  "water",
  "ocean",
  "shark-pool",
  "potion",
  "bumper-arena",
  "bumper-arena-xl",
  "anchor",
  "road-flames",
]);

const DESTRUCTIBLE_PREFAB_KINDS = new Set<string>([
  "battery-cell", "relay-pack",
  "tea-cup", "plate-stack",
  "paper-lantern", "reel-box",
  "spice-jar", "date-box",
  "pearl-pot", "shell-basket",
  "lens-case", "gear-stack",
  "prop-crate", "film-can",
  "puffball", "curl-fern",
  "snare-drum", "score-stand",
  "luggage-cart","vent-cover",
  "cycad","split-log",
  "paper-house", "blotter",
  "glow-mushroom", "cloud-puff", "firefly", "cave-fairy",
  "warning-sign",
  ...PROP_PREFAB_KINDS,
  ...LOOSE_BLOCK_PREFAB_KINDS,
  ...FRAGILE_ICE_PREFAB_KINDS,
]);

export function prefabSection(kind: string): PrefabSection {
  const model = sceneModel(kind);
  if (model?.lethal) return "lethal";
  if (model?.mode === "destructible") return "destructibles";
  if (["prize-teeth", "prize-ice", "tomb-spikes", "mummy-coffin"].includes(kind)) return "lethal";
  if (model?.model === "actor" || ["prize-piston", "tomb-arrows"].includes(kind)) return "dangerous";
  if (LETHAL_PREFAB_KINDS.has(kind)) return "lethal";
  if (DANGEROUS_PREFAB_KINDS.has(kind)) return "dangerous";
  if (DESTRUCTIBLE_PREFAB_KINDS.has(kind)) return "destructibles";
  return "colliders";
}
export const SOLID_KINDS = [
  "trigger",
  "ground",
  "road",
  "container",
  "barrier",
  "ramp",
  "support",
  "lava",
  "slime",
  "tile",
] as const;
export type SolidKind = (typeof SOLID_KINDS)[number];
interface ContactSettings {
  invisible?: boolean;
  enableHitbox?: boolean;
  enableHurtbox?: boolean;
}
export interface CustomSolid extends ContactSettings {
  /** Sink on contact instead of supporting the vehicle. Defaults on for slime. */
  liquid?: boolean;
  cameraCollision?: boolean;
  script?: string;
  lightLumens?: number;
  lightColor?: number;
  /** Position relative to the object pivot, before rotation and scaling. */
  lightOffset?: { x: number; y: number; z: number };
  group?: string;
  /** Local texture phase retained when a box is partitioned by the editor. */
  uvOffsetX?: number;
  uvOffsetZ?: number;
  name?: string;
  locked?: boolean;
  id: string;
  kind: SolidKind;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw?: number;
  angle?: number;
  roll?: number;
  color: number;
  texture?: string;
  footprint?: readonly Point[];
  /** Piano white-key voice 0-6 (C to B); the key flashes on touch. */
  pianoKey?: number;
}
export const PREFAB_FACES = ["top", "bottom", "left", "right", "front", "back"] as const;
export type PrefabFace = (typeof PREFAB_FACES)[number];
export interface PrefabTextures {
  texture?: TextureId;
  faceTextures?: Partial<Record<PrefabFace, TextureId>>;
}
export interface CustomPrefab extends ContactSettings, PrefabTextures {
  motion?: Motion;
  variant?: Variant;
  collisionMode?: CollisionMode;
  /** Name of a magic-portal-exit. Omit or use "random" to sample all exits. */
  destination?: string;
  showHurtbox?: boolean;
  hurtX?: number;
  hurtY?: number;
  hurtZ?: number;
  hurtW?: number;
  hurtH?: number;
  hurtD?: number;
  /** Point light output in lumens; omitted values use kind defaults. */
  lightLumens?: number;
  lightColor?: number;
  /** Position relative to the object pivot, before rotation and scaling. */
  lightOffset?: { x: number; y: number; z: number };
  /** Editor resize, independent of existing prefab-specific size parameters. */
  resizeScale?: number;
  group?: string;
  name?: string;
  locked?: boolean;
  id: string;
  kind: string;
  x: number;
  z: number;
  y?: number;
  yaw?: number;
  angle?: number;
  roll?: number;
  /** Body scale for dinosaurs and jaw traps; oversized dinosaurs bite much harder. */
  scale?: number;
  /** Three pelican perches (world coordinates) or slime landing offsets (volcano-local). */
  spots?: { x: number; z: number }[];
  /** Pelican RNG seed for deterministic spots in tests. Omitted, fully random. */
  seed?: number;
  /** Ship departure: checkpoint count that launches it down the channel. */
  trigger?: number;
  /** Hammer rotation multiplier: 1 preserves normal speed; 0 stops the rotor. */
  spinSpeed?: number;
  /** First-shot delay in sim seconds for cannons, storm cells, catapults and laser grids. Omitted, staggers from the hazard phase. */
  delay?: number;
}
/** Hover height above the placement surface for kinds that float by default. */
export const PREFAB_HOVER_HEIGHT: Record<string, number> = {
  "race-gift": 1.9,
  "gold-gift": 1.9,
  "prize-teeth": 1.9,
  "prize-ice": 1.9,
  "prize-piston": 1.9,
  "traffic-crossing": 1.9,
  ...Object.fromEntries(sceneKinds.filter(kind => ["actor","set"].includes(sceneModel(kind)!.model)).map(kind => [kind, 2])),
  "gold-star": 2,
  checkpoint: 2,
  hammer: 3.5,
  ghost: 3,
  "cave-fairy": 3,
  firefly: 2,
  "cave-bat": 4,
  "hot-air-balloon": 42,
};
/** Some game systems interpret an omitted height as a hovering pivot. */
export function prefabY(p: CustomPrefab) {
  return p.y ?? PREFAB_HOVER_HEIGHT[p.kind] ?? 0;
}
/**
 * Height of the highest solid top surface covering (x, z), for snapping
 * newly placed prefabs onto the ground or road below the view center.
 * Yaw is honored; pitched/rolled solids resolve to their unpitched top.
 */
export function groundHeightAt(level: Pick<CustomLevel, "solids">, x: number, z: number): number {
  let top = 0;
  for (const s of level.solids) {
    const yaw = s.yaw ?? 0;
    const dx = x - s.x, dz = z - s.z;
    const lx = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
    const lz = Math.sin(yaw) * dx + Math.cos(yaw) * dz;
    if (Math.abs(lx) > s.w / 2 || Math.abs(lz) > s.d / 2) continue;
    top = Math.max(top, s.y + s.h / 2);
  }
  return top;
}
export const COLLECTIBLE_KINDS = ["ring", "gift"] as const;
export type CollectibleKind = (typeof COLLECTIBLE_KINDS)[number];
export interface CustomPoint {
  group?: string;
  name?: string;
  locked?: boolean;
  x: number;
  z: number;
  y?: number;
  /** Collectibles only: "ring" arena tokens or "gift" wrapped boxes. */
  kind?: string;
}
export const CHECKPOINT_WIDTHS = { "yellow-jaws": 22, "blue-tile": 16 } as const;
export interface CustomCheckpoint extends CustomPoint {
  /** Fixed heading for a gate whose approach differs from the prior waypoint. */
  yaw?: number;
  appearance?: keyof typeof CHECKPOINT_WIDTHS;
  /** Explicit 1-based race number; auto-numbering pins this checkpoint there. */
  order?: number;
  /** Explicit finish line: always ordered last; exclusive per level. */
  finish?: boolean;
}
export interface CustomRing {
  group?: string;
  name?: string;
  locked?: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  goal?: boolean;
}
export type CustomMode = "race" | "arena" | "demolition";
export const COLLISION_MODES = ["solid", "destructible", "intangible"] as const;
export type CollisionMode = (typeof COLLISION_MODES)[number];
export interface CustomLevel {
  /** Per-instance overrides for generated scenery, keyed by model and pose. */
  sceneryCollisions?: Record<string, CollisionMode>;
  fallY?: number;
  name: string;
  /** Runtime storage location relative to levels/, without the .json extension. */
  sourcePath?: string;
  mode: CustomMode;
  spawn: { x: number; y: number; z: number; yaw: number; locked?: boolean; name?: string; group?: string };
  checkpoints: CustomCheckpoint[];
  collectibles?: CustomPoint[];
  demolish?: CustomPoint[];
  rings?: CustomRing[];
  solids: CustomSolid[];
  prefabs: CustomPrefab[];
  medals: { gold: number; silver: number; bronze: number };
  limit?: number;
  /** Underground levels render with dark cavern air, fog and torchlight. */
  underground?: boolean;
  /** Override the background's permanent-night rule; false permits Settings weather. */
  forceNight?: boolean;
  /** Gravity multiplier for this level (1 = normal, 0.5 = moon-like). */
  gravityScale?: number;
  /** Use the gameplay lighting rig in the editor preview. */
  previewGameLighting?: boolean;
  /** Background template name; resolved against levels/backgrounds/. */
  backgroundTemplate?: string;
}
const NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,63}$/;
const finite = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n);
function check(errors: string[], ok: unknown, message: string) {
  if (!ok) errors.push(message);
}
function checkPoint(errors: string[], p: CustomPoint, label: string) {
  check(errors, p && finite(p.x) && finite(p.z), `${label} needs finite x/z`);
  check(errors, p.y === undefined || finite(p.y), `${label} needs finite y`);
}
function unique(errors: string[], ids: string[], label: string) {
  const seen = new Set<string>();
  for (const id of ids) {
    check(errors, typeof id === "string" && id.length > 0, `${label} needs ids`);
    check(errors, !seen.has(id), `duplicate ${label} id: ${id}`);
    seen.add(id);
  }
}
export function validLightOffset(value: unknown) {
  if (value === undefined) return true;
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return [p.x, p.y, p.z].every(n => typeof n === "number" && Number.isFinite(n));
}
/** Strict validation; throws one Error listing every problem. */
export function validateCustomLevel(input: unknown): CustomLevel {
  const errors: string[] = [];
  const level = input as CustomLevel;
  check(errors, !!level && typeof level === "object", "level must be an object");
  const name = (level as CustomLevel)?.name;
  check(
    errors,
    typeof name === "string" && NAME_PATTERN.test(name),
    "name must be 1-64 chars of letters, numbers, spaces, - or _",
  );
  const mode = (level as CustomLevel)?.mode;
  check(errors, mode === "race" || mode === "arena" || mode === "demolition", `mode must be race, arena or demolition`);
  const spawn = (level as CustomLevel)?.spawn;
  check(
    errors,
    !!spawn && finite(spawn.x) && finite(spawn.y) && finite(spawn.z) && finite(spawn.yaw),
    "spawn needs finite x/y/z/yaw",
  );
  const medals = (level as CustomLevel)?.medals;
  check(
    errors,
    !!medals &&
      medals.gold > 0 &&
      medals.gold < medals.silver &&
      medals.silver < medals.bronze,
    "medals need 0 < gold < silver < bronze",
  );
  const limit = (level as CustomLevel)?.limit;
  check(errors, limit === undefined || limit > 0, "limit must be positive");
  const backgroundTemplate = (level as CustomLevel)?.backgroundTemplate;
  check(
    errors,
    backgroundTemplate === undefined ||
      (typeof backgroundTemplate === "string" &&
        NAME_PATTERN.test(backgroundTemplate)),
    "backgroundTemplate must be 1-64 chars of letters, numbers, spaces, - or _",
  );
  const underground = (level as CustomLevel)?.underground;
  const forceNight = (level as CustomLevel)?.forceNight;
  const gravityScale = (level as CustomLevel)?.gravityScale;
  const previewGameLighting = (level as CustomLevel)?.previewGameLighting;
  for (const [key, value] of Object.entries({ forceNight, previewGameLighting }))
    check(errors, value === undefined || typeof value === "boolean", `${key} must be a boolean`);
  check(
    errors,
    underground === undefined || typeof underground === "boolean",
    "underground must be a boolean",
  );
  check(
    errors,
    gravityScale === undefined ||
      (finite(gravityScale) && gravityScale >= 0.1 && gravityScale <= 3),
    "gravityScale must be a finite number between 0.1 and 3",
  );
  const checkpoints = Array.isArray((level as CustomLevel)?.checkpoints)
    ? (level as CustomLevel).checkpoints
    : [];
  check(
    errors,
    Array.isArray((level as CustomLevel)?.checkpoints),
    "checkpoints must be an array",
  );
  checkpoints.forEach((p, i) => {
    checkPoint(errors, p, `checkpoint ${i}`);
    check(errors, p?.yaw === undefined || finite(p.yaw), `checkpoint ${i} needs a finite yaw`);
    check(errors, p?.appearance === undefined || p.appearance === "yellow-jaws" || p.appearance === "blue-tile",
      `checkpoint ${i} has an unknown appearance`);
    check(errors, p?.order === undefined || (Number.isInteger(p.order) && p.order >= 1),
      `checkpoint ${i} needs a positive integer order`);
    check(errors, p?.finish === undefined || typeof p.finish === "boolean",
      `checkpoint ${i} finish must be a boolean`);
  });
  const prefabCheckpoints = Array.isArray((level as CustomLevel)?.prefabs)
    ? (level as CustomLevel).prefabs.filter((p) => p?.kind === "checkpoint")
    : [];
  prefabCheckpoints.forEach((p, i) =>
    checkPoint(errors, p, `checkpoint prefab ${i}`),
  );
  if (mode === "race")
    check(
      errors,
      checkpoints.length + prefabCheckpoints.length >= 1,
      "race levels need at least one checkpoint",
    );
  const collectibles = (level as CustomLevel)?.collectibles ?? [];
  check(errors, Array.isArray(collectibles), "collectibles must be an array");
  collectibles.forEach((p, i) => {
    checkPoint(errors, p, `collectible ${i}`);
    check(
      errors,
      p?.kind === undefined || p.kind === "chest" ||
        (COLLECTIBLE_KINDS as readonly string[]).includes(p.kind),
      `collectible ${i} has an unknown kind`,
    );
  });
  if (mode === "arena") {
    check(errors, collectibles.length >= 1, "arena levels need a collectible");
    check(errors, typeof limit === "number" && limit > 0, "arena levels need a time limit");
  }
  const demolish = (level as CustomLevel)?.demolish ?? [];
  check(errors, Array.isArray(demolish), "demolish must be an array");
  demolish.forEach((p, i) => checkPoint(errors, p, `demolish target ${i}`));
  if (mode === "demolition") {
    check(errors, demolish.length >= 1, "demolition levels need a target");
    check(errors, typeof limit === "number" && limit > 0, "demolition levels need a time limit");
  }
  const rings = (level as CustomLevel)?.rings ?? [];
  check(errors, Array.isArray(rings), "rings must be an array");
  rings.forEach((r, i) => {
    check(errors, r && finite(r.x) && finite(r.y) && finite(r.z), `ring ${i} needs finite x/y/z`);
    check(errors, r?.radius > 0, `ring ${i} needs a positive radius`);
    check(errors, r?.goal === undefined || typeof r.goal === "boolean", `ring ${i} needs a boolean goal`);
  });
  const solids = Array.isArray((level as CustomLevel)?.solids)
    ? (level as CustomLevel).solids
    : [];
  check(errors, solids.length >= 1, "levels need at least one solid");
  unique(
    errors,
    solids.map((s) => s?.id),
    "solid",
  );
  for (const [i, s] of solids.entries()) {
    check(errors, s?.liquid === undefined || typeof s.liquid === "boolean", `solid ${s?.id ?? i} needs a boolean liquid`);
    check(errors, s?.cameraCollision === undefined || typeof s.cameraCollision === "boolean", `solid ${s?.id ?? i} needs a boolean cameraCollision`);
    check(errors, validLightOffset(s?.lightOffset), `solid ${s?.id ?? i} needs a finite light offset`);
    check(errors, s?.lightLumens === undefined || finite(s.lightLumens) && s.lightLumens >= 0, `solid ${s?.id ?? i} needs nonnegative finite light lumens`);
    check(errors, s?.lightColor === undefined || Number.isInteger(s.lightColor) && s.lightColor >= 0 && s.lightColor <= 0xffffff, `solid ${s?.id ?? i} needs a valid light color`);
    check(errors, s?.uvOffsetX === undefined || finite(s.uvOffsetX), `solid ${s?.id ?? i} needs a finite UV X offset`);
    check(errors, s?.uvOffsetZ === undefined || finite(s.uvOffsetZ), `solid ${s?.id ?? i} needs a finite UV Z offset`);
    check(errors, (SOLID_KINDS as readonly string[]).includes(s?.kind), `solid ${i} has an unknown kind`);
    check(
      errors,
      finite(s?.x) && finite(s?.y) && finite(s?.z),
      `solid ${s?.id ?? i} needs finite x/y/z`,
    );
    check(
      errors,
      s?.w > 0 && s?.h > 0 && s?.d > 0,
      `solid ${s?.id ?? i} needs a positive size`,
    );
    check(
      errors,
      s?.yaw === undefined || finite(s.yaw),
      `solid ${s?.id ?? i} needs a finite yaw`,
    );
    check(
      errors,
      s?.angle === undefined || finite(s.angle),
      `solid ${s?.id ?? i} needs a finite angle`,
    );
    check(
      errors,
      s?.roll === undefined || finite(s.roll),
      `solid ${s?.id ?? i} needs a finite roll`,
    );
    check(
      errors,
      Number.isInteger(s?.color) && (s?.color ?? -1) >= 0 && (s?.color ?? -1) <= 0xffffff,
      `solid ${s?.id ?? i} needs an integer color`,
    );
    check(
      errors,
      s?.texture === undefined || (TEXTURE_IDS as readonly string[]).includes(s.texture),
      `solid ${s?.id ?? i} has an unknown texture`,
    );
    check(
      errors,
      s?.footprint === undefined ||
        (Array.isArray(s.footprint) &&
          s.footprint.every((p) => finite(p?.x) && finite(p?.z)) &&
          isConvexFootprint(s.footprint)),
      `solid ${s?.id ?? i} needs a convex footprint with finite x/z vertices`,
    );
  check(errors, s?.pianoKey === undefined || (Number.isInteger(s.pianoKey) && s.pianoKey >= 0 && s.pianoKey < PIANO_KEY_COUNT), `solid ${s?.id ?? i} needs a piano key from 0 to ${PIANO_KEY_COUNT - 1}`);
  }
  const prefabs = Array.isArray((level as CustomLevel)?.prefabs)
    ? (level as CustomLevel).prefabs
    : [];
  check(errors, Array.isArray((level as CustomLevel)?.prefabs), "prefabs must be an array");
  unique(
    errors,
    prefabs.map((p) => p?.id),
    "prefab",
  );
  const brushes = new Map<string, CustomPrefab>();
  for (const p of prefabs) if (p && isBrush(p.kind)) {
    const key = p.name || p.id;
    check(errors, !brushes.has(key), "Paintbrush markers need unique names");
    brushes.set(key, p);
  }
  for (const [name,p] of brushes) if (p.motion?.target) {
    const pair = brushes.get(p.motion.target);
    check(errors, pair && pair.kind !== p.kind && pair.motion?.target === name,
      `Invalid paintbrush pair for ${name}`);
  }
  const exits = new Set<string>();
  for (const p of prefabs) if (p?.kind === "magic-portal-exit") {
    const key = p.name || p.id;
    check(errors, key !== "random" && !exits.has(key), "Portal exits need unique names other than random");
    exits.add(key);
  }
  for (const [i, p] of prefabs.entries()) {
    if (p?.motion !== undefined)
      check(errors, (isJourney(p.kind)||isBrush(p.kind)||p.kind==="race-gift") && validMotion(p.motion), `Invalid motion on ${p.id}`);
    if (p?.destination !== undefined)
      check(errors, p.kind === "magic-portal" && (p.destination === "random" || exits.has(p.destination)),
        `Unknown portal destination on ${p.id}`);
    check(
      errors,
      (PREFAB_KINDS as readonly string[]).includes(p?.kind),
      `prefab ${p?.id ?? i} has an unknown kind`,
    );
    check(
      errors,
      finite(p?.x) && finite(p?.z) && (p?.y === undefined || finite(p.y)),
      `prefab ${p?.id ?? i} needs finite x/z`,
    );
    check(
      errors,
      p?.yaw === undefined || finite(p.yaw),
      `prefab ${p?.id ?? i} needs a finite yaw`,
    );
    check(errors, p?.spinSpeed === undefined || (p.kind === "hammer" && finite(p.spinSpeed) && p.spinSpeed >= 0), `prefab ${p?.id ?? i} spin speed must be a nonnegative finite number on a hammer`);
    check(
      errors,
      p?.angle === undefined || finite(p.angle),
      `prefab ${p?.id ?? i} needs a finite pitch angle`,
    );
    check(
      errors,
      p?.angle === undefined || p?.kind === "silver-star" || isMine(p?.kind) ||
        (PROP_PREFAB_KINDS as readonly string[]).includes(p?.kind),
      `prefab ${p?.id ?? i} pitch is only supported on prop kinds`,
    );
    check(
      errors,
      p?.roll === undefined || finite(p.roll),
      `prefab ${p?.id ?? i} needs a finite roll`,
    );
    check(
      errors,
      p?.roll === undefined || p?.kind === "silver-star" || isMine(p?.kind) ||
        (PROP_PREFAB_KINDS as readonly string[]).includes(p?.kind),
      `prefab ${p?.id ?? i} roll is only supported on prop kinds`,
    );
    check(
      errors,
      p?.scale === undefined || (finite(p.scale) && p.scale > 0),
      `prefab ${p?.id ?? i} needs a positive finite scale`,
    );
    check(errors, p?.collisionMode === undefined || (COLLISION_MODES.includes(p.collisionMode) &&
      ((PROP_PREFAB_KINDS as readonly string[]).includes(p.kind) || !!sceneModel(p.kind)?.mode)), "invalid prop collision mode");
    check(errors, p?.texture === undefined || TEXTURE_IDS.includes(p.texture), "invalid prefab texture");
    const faces = p?.faceTextures;
    check(errors, faces === undefined || (!!faces && typeof faces === "object" && !Array.isArray(faces) &&
      Object.entries(faces).every(([key, id]) => PREFAB_FACES.includes(key as PrefabFace) && TEXTURE_IDS.includes(id as TextureId))),
      "invalid prefab face texture");
    check(errors, p?.variant === undefined || validVariant(p.variant), "invalid prefab variant");
    check(errors, validLightOffset(p?.lightOffset), `prefab ${p?.id ?? i} needs a finite light offset`);
    check(errors, p?.lightLumens === undefined || finite(p.lightLumens) && p.lightLumens >= 0, `prefab ${p?.id ?? i} needs nonnegative finite light lumens`);
    check(errors, p?.lightColor === undefined || Number.isInteger(p.lightColor) && p.lightColor >= 0 && p.lightColor <= 0xffffff, `prefab ${p?.id ?? i} needs a valid light color`);
    check(
      errors,
      p?.scale === undefined ||
        (DINOSAUR_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (JAW_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (SAKURA_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (FARM_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (UNDERWATER_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (INSECT_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (CLOCKWORK_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (KITCHEN_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        (DIGITAL_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        isMine(p?.kind) ||
        (EGYPT_PREFAB_KINDS as readonly string[]).includes(p?.kind) ||
        p?.kind === "hay-bale" ||
        p?.kind === "corn-stalk" ||
        p?.kind === "milk-churn" ||
        p?.kind === "pearl-orb" ||
        p?.kind === "kelp-bundle" ||
        p?.kind === "dew-drop" ||
        p?.kind === "pollen-puff" ||
        p?.kind === "loose-cog" ||
        p?.kind === "mainspring-coil" ||
        p?.kind === "wall-piece" ||
        p?.kind === "cookie-crumb" ||
        p?.kind === "sugar-cube" ||
        p?.kind === "data-chip" ||
        p?.kind === "pixel-cube" ||
        p?.kind === "canopic-jar" ||
        p?.kind === "scarab-idol" ||
        p?.kind === "christmas-market-stall" ||
        p?.kind === "christmas-gift-wall" ||
        p?.kind === "snowman" ||
        p?.kind === "birthday-card" ||
        p?.kind === "bouncy-castle" ||
        p?.kind === "gold-star",
      `prefab ${p?.id ?? i} scale is only supported on dinosaurs, jaw traps, sakura decor, farm decor, underwater decor, insect decor, clockwork decor, kitchen decor, digital decor, egyptian decor, hay bales, corn stalks, milk churns, pearl orbs, kelp bundles, dew drops, pollen puffs, loose cogs, mainspring coils, wall pieces, cookie crumbs, sugar cubes, data chips, pixel cubes, canopic jars, scarab idols, winter markets, gift walls, snowmen, birthday cards, bouncy castles and gold stars`,
    );
    check(
      errors,
      p?.spots === undefined ||
        ((p?.kind === "pelican" || p?.kind === "slime-volcano") &&
          Array.isArray(p.spots) &&
          p.spots.length === 3 &&
          p.spots.every((s) => finite(s?.x) && finite(s?.z))),
      `prefab ${p?.id ?? i} spots must be exactly 3 finite x/z points on a pelican or slime-volcano`,
    );
    check(
      errors,
      p?.seed === undefined || (p?.kind === "pelican" && finite(p.seed)),
      `prefab ${p?.id ?? i} seed is only supported on pelicans`,
    );
    check(
      errors,
      p?.trigger === undefined ||
        (p?.kind === "ship" && Number.isInteger(p.trigger) && p.trigger >= 1),
      `prefab ${p?.id ?? i} trigger must be a positive integer on a ship`,
    );
    check(
      errors,
      p?.delay === undefined ||
        ((p?.kind === "cannon" ||
          p?.kind === "storm-cloud" ||
          p?.kind === "laser-storm" ||
          p?.kind === "catapult" ||
          p?.kind === "laser-grid" ||
          p?.kind === "leaping-koi" ||
          p?.kind === "hanabi-mortar" ||
          p?.kind === "petal-gust" ||
          p?.kind === "windmill-sweeper" ||
          p?.kind === "combine-harvester" ||
          p?.kind === "farm-tractor" ||
          p?.kind === "eel-arc" ||
          p?.kind === "bubble-geyser" ||
          p?.kind === "frog-gulp" ||
          p?.kind === "centipede-patrol" ||
          p?.kind === "clockhand-sweeper" ||
          p?.kind === "spring-launcher" ||
          p?.kind === "mixer-blade" ||
          p?.kind === "toaster-launcher" ||
          p?.kind === "antivirus-sweeper" ||
          p?.kind === "glitch-mortar" ||
          p?.kind === "anubis-sweeper" ||
          p?.kind === "scarab-mortar") &&
          finite(p.delay) &&
          p.delay >= 0),
      `prefab ${p?.id ?? i} delay must be a nonnegative finite number on a cannon, storm-cloud, laser-storm, catapult, laser-grid, leaping-koi, hanabi-mortar, petal-gust, windmill-sweeper, combine-harvester, farm-tractor, eel-arc, bubble-geyser, frog-gulp, centipede-patrol, clockhand-sweeper, spring-launcher, mixer-blade, toaster-launcher, antivirus-sweeper, glitch-mortar, anubis-sweeper or scarab-mortar`,
    );
  }
  for (const [i, item] of [spawn, ...solids, ...prefabs, ...checkpoints, ...collectibles, ...demolish, ...rings].entries()) {
    check(errors, item?.group === undefined || (typeof item.group === "string" && item.group.trim().length > 0 && item.group.length <= 80), `object ${i} group must be 1-80 characters`);
    check(errors, item?.locked === undefined || typeof item.locked === "boolean", `object ${i} locked must be a boolean`);
    check(errors, item?.name === undefined || (typeof item.name === "string" && item.name.trim().length > 0 && item.name.length <= 80), `object ${i} name must be 1-80 characters`);
  }
  for (const p of prefabs) check(errors, p.resizeScale === undefined || (finite(p.resizeScale) && p.resizeScale >= 0.01 && p.resizeScale <= 100), `prefab ${p.id} resize scale must be between 0.01 and 100`);
  check(errors, level?.fallY === undefined || finite(level.fallY), "invalid fall threshold");
  for (const item of [...solids, ...prefabs]) {
    for (const key of ["invisible","enableHitbox","enableHurtbox"] as const)
      check(errors, item?.[key] === undefined || typeof item[key] === "boolean", "invalid " + key);
  }
  for (const p of prefabs) {
    check(errors, p.showHurtbox === undefined || typeof p.showHurtbox === "boolean", "invalid hurtbox visibility");
    for (const n of [p.hurtX,p.hurtY,p.hurtZ]) check(errors,n===undefined || finite(n),"invalid hurtbox center");
    for (const n of [p.hurtW,p.hurtH,p.hurtD]) check(errors,n === undefined || finite(n) && n > 0,"invalid hurtbox size");
  }
  for (const s of solids) check(errors, s.script === undefined || (s.kind === "trigger" && typeof s.script === "string" && /^[a-z0-9-]+\.ts$/.test(s.script)), "invalid trigger script");
  const modes = level.sceneryCollisions;
  if (modes !== undefined) {
    check(errors, !!modes && typeof modes === "object" && !Array.isArray(modes) &&
      Object.values(modes).every(m => COLLISION_MODES.includes(m)),
      "invalid scenery collision mode");
  }
  if (errors.length) throw new Error(`Invalid custom level: ${errors.join("; ")}`);
  return {
    name,
    ...(modes && Object.keys(modes).length ? {sceneryCollisions: {...modes}} : {}),
    ...(level.fallY === undefined ? {} : {fallY:level.fallY}),
    ...(level.sourcePath === undefined ? {} : { sourcePath: level.sourcePath }),
    mode,
    spawn: { ...spawn },
    checkpoints: checkpoints.map((p) => ({ ...p })),
    // Migrate old chest pickups on read without changing the source object.
    ...(collectibles.length ? { collectibles: collectibles.map((p) =>
      mode === "race" || p.kind === "chest" ? { ...p, kind: "gift" } : { ...p }
    ) } : {}),
    ...(demolish.length ? { demolish: demolish.map((p) => ({ ...p })) } : {}),
    ...(rings.length ? { rings: rings.map((r) => ({ ...r })) } : {}),
    solids: solids.map((s) => ({
      ...s,
      ...(s.kind === "slime" && s.liquid === undefined && { liquid: true }),
      ...(s.footprint && { footprint: s.footprint.map((p) => ({ ...p })) }),
    })),
    prefabs: prefabs.map((p) => ({ ...p })),
    medals: { ...medals },
    ...(limit === undefined ? {} : { limit }),
    ...(underground === undefined ? {} : { underground }),
    ...(forceNight === undefined ? {} : { forceNight }),
    ...(gravityScale === undefined ? {} : { gravityScale }),
    ...(previewGameLighting === undefined ? {} : { previewGameLighting }),
    ...(backgroundTemplate === undefined ? {} : { backgroundTemplate }),
  };
}
export function customSlug(name: string) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "custom"
  );
}
function hashColor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 0xffffff;
}
/** Adapt a validated level to a playable Track. */
export function toTrack(level: CustomLevel): Track {
  const gatePoints: (CustomCheckpoint & { prefabScale?: number })[] = [
    ...level.checkpoints,
    ...level.prefabs
      .filter((p) => p.kind === "checkpoint")
      .map(({ x, y, z, yaw, resizeScale }) => ({ x, y, z, yaw, prefabScale: resizeScale ?? 1 })),
  ];
  const path = [
    { x: level.spawn.x, z: level.spawn.z },
    ...gatePoints.map((p) => ({ x: p.x, z: p.z })),
  ];
  const checkpoints = gates(path).map((g, i) => {
    const { y, yaw, appearance, prefabScale } = gatePoints[i];
    return {
      ...g,
      y: y ?? 2,
      ...(yaw === undefined ? {} : { yaw, nx: Math.sin(yaw), nz: Math.cos(yaw) }),
      ...(appearance ? { appearance, width: CHECKPOINT_WIDTHS[appearance] } : {}),
      ...(prefabScale === undefined ? {} : { prefabScale, width: g.width * prefabScale, height: g.height * prefabScale }),
    };
  });
  const trampolines = level.prefabs
    .filter((p) => p.kind === "trampoline")
    .map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y ?? 0,
      z: p.z,
      ...(p.yaw === undefined ? {} : { yaw: p.yaw }),
    }));
  const goldStars = level.prefabs
    .filter((p) => p.kind === "gold-star")
    .map((p) => ({
      id: p.id,
      ...(p.resizeScale === undefined ? {} : { resizeScale: p.resizeScale }),
      x: p.x,
      y: p.y ?? 2,
      z: p.z,
      ...(p.yaw === undefined ? {} : { yaw: p.yaw }),
      ...(p.scale === undefined ? {} : { scale: p.scale }),
    }));
  const wings = level.prefabs
    .filter((p) => p.kind === "wings")
    .map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y ?? 2,
      z: p.z,
      ...(p.yaw === undefined ? {} : { yaw: p.yaw }),
      ...(p.scale === undefined ? {} : { scale: p.scale }),
    }));
  const base = {
    id: `custom:${customSlug(level.name)}` as CustomTrackId,
    name: level.name,
    description: `Custom level "${level.name}".`,
    color: hashColor(level.name),
    thumbnail: "/tracks/custom.svg",
    spawn: { ...level.spawn },
    path,
    medals: { ...level.medals },
    custom: level,
    ...(goldStars.length ? { goldStars } : {}),
    ...(wings.length ? { wings } : {}),
    ...(level.underground ? { underground: true } : {}),
    ...(level.backgroundTemplate === undefined
      ? {}
      : { backgroundTemplate: level.backgroundTemplate }),
    ...(trampolines.length ? { trampolines } : {}),
    ...(level.rings?.length
      ? {
          rings: level.rings.map((r) => ({
            x: r.x,
            y: r.y,
            z: r.z,
            radius: r.radius,
            goal: r.goal ?? false,
          })),
        }
      : {}),
  };
  if (level.mode === "arena")
    return {
      ...base,
      mode: "arena",
      checkpoints: [],
      collectibles: (level.collectibles ?? []).map((p, i) => ({
        x: p.x,
        z: p.z,
        y: p.y ?? 1.7,
        id: `pickup-${i + 1}`,
        radius: 3.5,
        kind: p.kind === "gift" || p.kind === "chest" ? "gift" : "ring",
      })),
      limit: level.limit!,
      feasibility: level.limit! * 0.75,
    };
  if (level.mode === "demolition")
    return {
      ...base,
      mode: "demolition",
      checkpoints: [],
      collectibles: [],
      demolish: (level.demolish ?? []).map((p, i) => ({
        x: p.x,
        z: p.z,
        y: p.y ?? 1.5,
        id: `stone-${i + 1}`,
        radius: 3.5,
      })),
      limit: level.limit!,
      feasibility: level.limit! * 0.75,
    };
  return {
    ...base,
    mode: "race",
    checkpoints,
    collectibles: (level.collectibles ?? []).map((p, i) => ({
      x: p.x,
      z: p.z,
      y: p.y ?? 1.7,
      id: `pickup-${i + 1}`,
      radius: 3.5,
      kind: "gift",
    })),
    ...(level.limit === undefined
      ? {}
      : { limit: level.limit, feasibility: level.limit * 0.75 }),
  };
}
/** A drivable skeleton the editor can open: ground, road, one gate. */
export function blankLevel(name: string): CustomLevel {
  return {
    name,
    mode: "race",
    spawn: { x: 0, y: 2.1, z: -40, yaw: 0 },
    checkpoints: [{ x: 0, z: 40 }],
    solids: [
      {
        id: "ground",
        kind: "ground",
        x: 0,
        y: -0.6,
        z: 0,
        w: 200,
        h: 1.2,
        d: 200,
        color: 0x6d817c,
        texture: "grass_ground",
      },
      {
        id: "road-1",
        kind: "road",
        x: 0,
        y: 0.015,
        z: 0,
        w: 24,
        h: 0.03,
        d: 110,
        color: 0x303e49,
        texture: "asphalt_02",
      },
    ],
    prefabs: [],
    medals: { gold: 30, silver: 45, bronze: 60 },
    backgroundTemplate: "pastoral-hills",
  };
}
export function solidDefaults(kind: SolidKind) {
  const defaults: Record<
    SolidKind,
    { w: number; h: number; d: number; color: number; angle?: number }
  > = {
    trigger: { w: 24, h: 8, d: 4, color: 0x65ffba },
    ground: { w: 200, h: 1.2, d: 200, color: 0x6d817c },
    road: { w: 24, h: 0.03, d: 100, color: 0x303e49 },
    container: { w: 8, h: 5.2, d: 16, color: 0xac623f },
    barrier: { w: 6, h: 1.6, d: 5, color: 0xe6c16a },
    ramp: { w: 16, h: 0.35, d: 12, color: 0x8a8f96, angle: -0.124 },
    support: { w: 2, h: 8, d: 2, color: 0x555c60 },
    lava: { w: 20, h: 0.5, d: 20, color: 0xff5a1f },
    slime: { w: 20, h: 1, d: 14, color: 0x80ec27 },
    tile: { w: 12, h: 1.3, d: 12, color: 0x137e91 },
  };
  return defaults[kind];
}
export type Placement =
  | {
      type: "solid";
      kind: SolidKind;
      x: number;
      z: number;
      y?: number;
      w?: number;
      h?: number;
      d?: number;
      texture?: string;
    }
  | { type: "prefab"; kind: string; x: number; z: number; y?: number }
  | { type: "checkpoint"; x: number; z: number; y?: number };
function nextPlacementId(prefix: string, taken: Set<string>) {
  let n = taken.size + 1;
  while (taken.has(`${prefix}-${n}`)) n++;
  return `${prefix}-${n}`;
}
/** Commit one in-game placement, returning the updated level. */
export function placeInLevel(
  level: CustomLevel,
  placement: Placement,
): CustomLevel {
  if (placement.type === "solid") {
    const defaults = solidDefaults(placement.kind);
    const taken = new Set(level.solids.map((s) => s.id));
    const h = placement.h ?? defaults.h;
    const solid: CustomSolid = {
      id: nextPlacementId(placement.kind, taken),
      kind: placement.kind,
      ...(placement.kind === "slime" && { liquid: true }),
      ...(placement.kind === "trigger" && { invisible: true, enableHitbox: false }),
      x: placement.x,
      y: placement.y ?? h / 2,
      z: placement.z,
      w: placement.w ?? defaults.w,
      h,
      d: placement.d ?? defaults.d,
      color: defaults.color,
      ...(defaults.angle === undefined ? {} : { angle: defaults.angle }),
      ...(placement.texture === undefined
        ? {}
        : { texture: placement.texture }),
    };
    return { ...level, solids: [...level.solids, solid] };
  }
  if (placement.type === "prefab") {
    if (!(PREFAB_KINDS as readonly string[]).includes(placement.kind))
      throw new Error(`Unknown prefab kind: ${placement.kind}`);
    const taken = new Set(level.prefabs.map((p) => p.id));
    const prefab: CustomPrefab = {
      id: nextPlacementId(placement.kind, taken),
      kind: placement.kind,
      x: placement.x,
      z: placement.z,
      ...(placement.y === undefined ? {} : { y: placement.y }),
      ...(placement.kind === "birthday-candle" ? { resizeScale: 3 } : {}),
    };
    return { ...level, prefabs: [...level.prefabs, prefab] };
  }
  return {
    ...level,
    checkpoints: [
      ...level.checkpoints,
      {
        x: placement.x,
        z: placement.z,
        ...(placement.y === undefined ? {} : { y: placement.y }),
      },
    ],
  };
}
export interface SolidPatch {
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  texture?: string;
}
function solidById(level: CustomLevel, id: string): CustomSolid {
  const solid = level.solids.find((s) => s.id === id);
  if (!solid) throw new Error(`Unknown solid: ${id}`);
  return solid;
}
/** Patch one solid's transform/texture by id; the caller revalidates. */
export function editSolidInLevel(
  level: CustomLevel,
  id: string,
  patch: SolidPatch,
): CustomLevel {
  solidById(level, id);
  return {
    ...level,
    solids: level.solids.map((s) =>
      s.id === id ? { ...s, ...patch } : s,
    ),
  };
}
export function deleteSolidInLevel(
  level: CustomLevel,
  id: string,
): CustomLevel {
  solidById(level, id);
  return { ...level, solids: level.solids.filter((s) => s.id !== id) };
}
/** Clone a solid beside itself with a fresh id. */
export function duplicateSolidInLevel(
  level: CustomLevel,
  id: string,
): CustomLevel {
  const solid = solidById(level, id);
  const taken = new Set(level.solids.map((s) => s.id));
  return {
    ...level,
    solids: [
      ...level.solids,
      {
        ...solid,
        id: nextPlacementId(solid.kind, taken),
        x: solid.x + solid.w + 1,
      },
    ],
  };
}
export interface PrefabPatch {
  x?: number;
  y?: number;
  z?: number;
}
function prefabById(level: CustomLevel, id: string): CustomPrefab {
  const prefab = level.prefabs.find((p) => p.id === id);
  if (!prefab) throw new Error(`Unknown prefab: ${id}`);
  return prefab;
}
/** Relocate one prefab by id; the caller revalidates. */
export function editPrefabInLevel(
  level: CustomLevel,
  id: string,
  patch: PrefabPatch,
): CustomLevel {
  prefabById(level, id);
  return {
    ...level,
    prefabs: level.prefabs.map((p) =>
      p.id === id ? { ...p, ...patch } : p,
    ),
  };
}
export function deletePrefabInLevel(
  level: CustomLevel,
  id: string,
): CustomLevel {
  prefabById(level, id);
  return { ...level, prefabs: level.prefabs.filter((p) => p.id !== id) };
}
/** Clone a prefab beside itself with a fresh id. */
export function duplicatePrefabInLevel(
  level: CustomLevel,
  id: string,
): CustomLevel {
  const prefab = prefabById(level, id);
  const taken = new Set(level.prefabs.map((p) => p.id));
  return {
    ...level,
    prefabs: [
      ...level.prefabs,
      {
        ...prefab,
        id: nextPlacementId(prefab.kind, taken),
        x: prefab.x + 4,
      },
    ],
  };
}
/** Append a live gate to a playable track, mirroring gates() math. */
export function appendCheckpoint(
  track: Track,
  x: number,
  z: number,
  y = 2,
) {
  const previous = track.path[track.path.length - 1];
  track.path.push({ x, z });
  const length = Math.hypot(x - previous.x, z - previous.z);
  const fallback =
    track.checkpoints.length > 0
      ? track.checkpoints[track.checkpoints.length - 1]
      : { nx: 0, nz: 1 };
  const gate = {
    x,
    z,
    id: `gate-${track.checkpoints.length + 1}`,
    nx: length > 1e-6 ? (x - previous.x) / length : fallback.nx,
    nz: length > 1e-6 ? (z - previous.z) / length : fallback.nz,
    width: 24,
    y,
    height: 8,
  };
  track.checkpoints.push(gate);
  return gate;
}
function checkpointPointAt(level: CustomLevel, index: number): CustomPoint {
  const point = level.checkpoints[index];
  if (!point) throw new Error(`Unknown checkpoint index: ${index}`);
  return point;
}
/** Live editing: relocate one checkpoint by index (pure, level JSON). */
export function moveCheckpointInLevel(
  level: CustomLevel,
  index: number,
  x: number,
  y: number,
  z: number,
): CustomLevel {
  checkpointPointAt(level, index);
  return {
    ...level,
    checkpoints: level.checkpoints.map((p, i) =>
      i === index ? { ...p, x, y, z } : p,
    ),
  };
}
/** Tolerance for treating a checkpoint as on a road solid. */
const ROAD_TOLERANCE = 3;

function solidContains(solid: CustomSolid, x: number, z: number): boolean {
  if (solid.footprint?.length) {
    let inside = false;
    const pts = solid.footprint;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = solid.x + pts[i].x, zi = solid.z + pts[i].z;
      const xj = solid.x + pts[j].x, zj = solid.z + pts[j].z;
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)
        inside = !inside;
    }
    return inside;
  }
  const yaw = solid.yaw ?? 0;
  const dx = x - solid.x, dz = z - solid.z;
  const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
  return (
    Math.abs(lx) <= solid.w / 2 + ROAD_TOLERANCE &&
    Math.abs(lz) <= solid.d / 2 + ROAD_TOLERANCE
  );
}

/** Two points share a road when one road/tile solid contains both. */
function sharesRoad(solids: CustomSolid[], ax: number, az: number, bx: number, bz: number): boolean {
  return solids.some(
    (s) =>
      (s.kind === "road" || s.kind === "tile") &&
      solidContains(s, ax, az) &&
      solidContains(s, bx, bz),
  );
}

/**
 * Auto-number checkpoints into race order (pure; same refs, new array).
 * Greedy chain from the spawn: each step follows the road when the next
 * checkpoint shares one with the current point, else takes the closest
 * remaining checkpoint. Explicit `order` pins a checkpoint at its 1-based
 * slot (collisions shift later ones down); an explicit `finish` always
 * goes last. Multiple finish flags normalize to the first in array order.
 */
export function orderCheckpoints(level: CustomLevel): CustomCheckpoint[] {
  const all = level.checkpoints;
  if (all.length < 2) return [...all];
  const flagged = all.filter((c) => c.finish);
  const finish = flagged[0];
  for (const c of flagged.slice(1)) delete c.finish;
  const rest = all.filter((c) => c !== finish);
  const explicit = rest
    .map((c, index) => ({ c, index }))
    .filter(({ c }) => c.order !== undefined)
    .sort((a, b) => a.c.order! - b.c.order! || b.index - a.index);
  const unvisited = new Set(rest.filter((c) => c.order === undefined));
  const chained: CustomCheckpoint[] = [];
  let cx = level.spawn.x, cz = level.spawn.z;
  while (unvisited.size) {
    let best: CustomCheckpoint | undefined;
    let bestRoad = false;
    let bestDist = Infinity;
    for (const c of unvisited) {
      const road = sharesRoad(level.solids, cx, cz, c.x, c.z);
      const dist = Math.hypot(c.x - cx, c.z - cz);
      if ((road && !bestRoad) || (road === bestRoad && dist < bestDist - 1e-9)) {
        best = c;
        bestRoad = road;
        bestDist = dist;
      }
    }
    chained.push(best!);
    unvisited.delete(best!);
    cx = best!.x;
    cz = best!.z;
  }
  for (const { c } of explicit)
    chained.splice(Math.max(0, Math.min(c.order! - 1, chained.length)), 0, c);
  if (finish) chained.push(finish);
  return chained;
}

/** Live editing: drop one checkpoint by index (pure, level JSON). */
export function deleteCheckpointInLevel(
  level: CustomLevel,
  index: number,
): CustomLevel {
  checkpointPointAt(level, index);
  return {
    ...level,
    checkpoints: level.checkpoints.filter((_, i) => i !== index),
  };
}
/** Live editing: copy one checkpoint by index (pure, level JSON). */
export function duplicateCheckpointInLevel(
  level: CustomLevel,
  index: number,
): CustomLevel {
  const point = checkpointPointAt(level, index);
  return {
    ...level,
    checkpoints: [
      ...level.checkpoints.slice(0, index + 1),
      { ...point, x: point.x + 4 },
      ...level.checkpoints.slice(index + 1),
    ],
  };
}
function gateAt(track: Track, index: number) {
  const gate = track.checkpoints[index];
  if (!gate) throw new Error(`Unknown checkpoint index: ${index}`);
  return gate;
}
/** Recompute one gate normal from its path segment, mirroring gates(). */
function refreshGateNormal(track: Track, index: number) {
  const gate = track.checkpoints[index];
  const previous = track.path[index];
  const point = track.path[index + 1];
  if (!gate || gate.yaw !== undefined || !previous || !point) return;
  const length = Math.hypot(point.x - previous.x, point.z - previous.z);
  if (length <= 1e-6) return; // degenerate segment: keep the old heading
  gate.nx = (point.x - previous.x) / length;
  gate.nz = (point.z - previous.z) / length;
}
/** Live editing: move one gate, refreshing its neighbors' headings. */
export function moveCheckpointOnTrack(
  track: Track,
  index: number,
  x: number,
  z: number,
) {
  const gate = gateAt(track, index);
  gate.x = x;
  gate.z = z;
  track.path[index + 1] = { x, z };
  refreshGateNormal(track, index);
  refreshGateNormal(track, index + 1);
}
/** Live editing: cut one gate, keeping survivor ids stable. */
export function deleteCheckpointOnTrack(track: Track, index: number) {
  gateAt(track, index);
  track.checkpoints.splice(index, 1);
  track.path.splice(index + 1, 1);
  refreshGateNormal(track, index);
}
/** Live editing: copy one gate after itself with a fresh id. */
export function duplicateCheckpointOnTrack(track: Track, index: number) {
  const gate = gateAt(track, index);
  const taken = new Set(track.checkpoints.map((g) => g.id));
  let n = track.checkpoints.length + 1;
  while (taken.has(`gate-${n}`)) n++;
  const fresh = { ...gate, id: `gate-${n}`, x: gate.x + 4 };
  track.path.splice(index + 2, 0, { x: fresh.x, z: fresh.z });
  track.checkpoints.splice(index + 1, 0, fresh);
  refreshGateNormal(track, index + 1);
  refreshGateNormal(track, index + 2);
  return fresh;
}
const registry = new Map<string, Track>();
export function registerCustomTrack(track: Track) {
  if (!track.id.startsWith("custom:"))
    throw new Error(`Custom track ids start with custom:: ${track.id}`);
  registry.set(track.id, track);
}
export function customTrackIds() {
  return [...registry.keys()];
}
export function getCustomTrack(id: string) {
  return registry.get(id);
}
