/** Official level collections, grouped by scenery and theme. */
import type { CustomTrackId, TrackId } from "./tracks";

export type CollectionId =
  | "sweet-celebrations"
  | "winter-wonderland"
  | "spooky-places"
  | "toybox-adventures"
  | "stunt-parks"
  | "industrial-mayhem"
  | "outdoor-adventures"
  | "space"
  | "hot-cauldron"
  | "lost-temple"
  | "wild-west"
  | "buccaneer-bay"
  | "cloud-kingdom"
  | "medieval-kingdom"
  | "neon-city"
  | "sakura-springs"
  | "farm-frenzy"
  | "underwater-kingdom"
  | "insect-kingdom"
  | "clockwork-kingdom"
  | "kitchen-catastrophe"
  | "digital-dimension"
  | "egyptian-empire"
  | "magical-mines"
  | "paperbound-seas"
  | "thunderfoot-valley"
  | "midnight-switchyard"
  | "brass-crescendo"
  | "glowcap-hollow"
  | "silver-screen-studios"
  | "clockwork-observatory"
  | "pearlwater-reef"
  | "saffron-bazaar"
  | "windward-festival"
  | "porcelain-court"
  | "aurora-relay";

export interface LevelCollection {
  id: CollectionId;
  name: string;
  theme: string;
  art: string;
  /** Track ids in unlock order (directive order). */
  trackIds: (TrackId | CustomTrackId)[];
  /** Dream level id (always last): gold+stars on every other course to open. */
  dream?: TrackId | CustomTrackId;
}

export const LEVEL_COLLECTIONS: LevelCollection[] = [
  {
    id: "sweet-celebrations",
    name: "Sweet Celebrations",
    theme:
      "Birthday parties and candy worlds, featuring cakes, candles, sweets and colorful decorations.",
    art: "/collections/sweet-celebrations.jpg",
    trackIds: [
      "custom:birthday-cake-circuit",
      "custom:birthday-table-loop",
      "custom:bouncy-house",
      "custom:gumdrop-meadows",
      "custom:lollipop-loop",
      "custom:peppermint-pass",
      "custom:chocolate-chasm",
      "custom:sugar-rush-summit",
      "custom:sweet-celebrations-dream",
    ],
    dream: "custom:sweet-celebrations-dream",
  },
  {
    id: "winter-wonderland",
    name: "Winter Wonderland",
    theme: "Christmas villages, frozen lakes and snowy mountain courses.",
    art: "/collections/winter-wonderland.jpg",
    trackIds: [
      "custom:tinsel-town",
      "custom:mistletoe-mile",
      "custom:nutcracker-run",
      "custom:sleigh-bell-sprint",
      "custom:north-pole-summit",
      "custom:winter-wonderland-dream",
    ],
    dream: "custom:winter-wonderland-dream",
  },
  {
    id: "spooky-places",
    name: "Spooky Places",
    theme:
      "Haunted landscapes and dungeon environments, with ghosts, gravestones, skulls, Halloween decorations and sinister creatures.",
    art: "/collections/spooky-places.jpg",
    trackIds: [
      "custom:dungeon",
      "haunted-hollow",
      "custom:spider-hollow",
      "custom:mystic-caverns",
      "custom:firefly-grotto",
      "custom:lavabridge-abyss",
      "custom:spooky-places-dream",
    ],
    dream: "custom:spooky-places-dream",
  },
  {
    id: "toybox-adventures",
    name: "Toybox Adventures",
    theme:
      "Oversized toys, household objects and tabletop obstacle courses, with giant toy creatures and colored tracks.",
    art: "/collections/toybox-adventures.jpg",
    trackIds: [
      "custom:block-party",
      "custom:toybox-road",
      "custom:tabletop-brawl",
      "custom:fireside-sonata",
      "custom:booster-gap",
      "custom:rock-and-roll",
      "custom:screwball-run",
      "custom:jurassic-junction",
      "custom:emberfall-causeway",
      "custom:chompworks",
      "custom:bogglegook",
      "custom:toybox-adventures-dream",
    ],
    dream: "custom:toybox-adventures-dream",
  },
  {
    id: "stunt-parks",
    name: "Stunt Parks",
    theme:
      "Purpose-built stunt and amusement parks centered on loops, rings, rides and arena attractions.",
    art: "/collections/stunt-parks.jpg",
    trackIds: [
      "triple-loop",
      "custom:fairground",
      "custom:ring-chase",
      "custom:stunt-parks-dream",
    ],
    dream: "custom:stunt-parks-dream",
  },
  {
    id: "industrial-mayhem",
    name: "Industrial Mayhem",
    theme:
      "Machinery, hazardous infrastructure and urban environments, with industrial fire, lava and slime courses, city, scrapyard and waterfront settings.",
    art: "/collections/industrial-mayhem.jpg",
    trackIds: [
      "foundry-run",
      "inferno-vault",
      "custom:machine-gauntlet",
      "custom:amber-undertow",
      "custom:evil-tube-run",
      "custom:slime-surge",
      "custom:volcano-loop",
      "skyline-circuit",
      "scrapyard-sweep",
      "custom:shipyard",
      "custom:industrial-mayhem-dream",
    ],
    dream: "custom:industrial-mayhem-dream",
  },
  {
    id: "outdoor-adventures",
    name: "Outdoor Adventures",
    theme:
      "Natural terrain courses with canyon drops, mountain rapids, desert obstacles and water crossings.",
    art: "/collections/outdoor-adventures.jpg",
    trackIds: [
      "canyon-plunge",
      "sky-slide",
      "custom:sharkbite-run",
      "custom:stormfall-canyon",
      "custom:outdoor-adventures-dream",
    ],
    dream: "custom:outdoor-adventures-dream",
  },
  {
    id: "space",
    name: "Space",
    theme:
      "Space station interiors and exteriors plus moon terrain, with rainbow glowing roads, asteroids, meteors, aliens and UFOs.",
    art: "/collections/space.jpg",
    trackIds: [
      "custom:airlock-approach",
      "custom:station-ring",
      "custom:solar-array",
      "custom:reactor-core",
      "custom:docking-bay",
      "custom:crater-field",
      "custom:meteor-storm",
      "custom:space-dream",
    ],
    dream: "custom:space-dream",
  },
  {
    id: "hot-cauldron",
    name: "Hot Cauldron",
    theme:
      "Night volcano races over lava lakes and cracked red earth, with magma jumps, burner gates and erupting giants.",
    art: "/collections/hot-cauldron.jpg",
    trackIds: [
      "custom:hot-heels",
      "custom:peak-danger",
      "custom:figure-eight-inferno",
      "custom:double-serpent",
      "custom:spiral-ascent",
      "custom:caldera-rim",
      "custom:ember-falls",
      "custom:hot-cauldron-dream",
    ],
    dream: "custom:hot-cauldron-dream",
  },
  {
    id: "lost-temple",
    name: "Lost Temple Expedition",
    theme:
      "Jungle ruins choked with vines, with rolling boulders, quicksand pools and golden idols.",
    art: "/collections/lost-temple.jpg",
    trackIds: [
      "custom:jungle-gate-run",
      "custom:boulder-alley",
      "custom:quicksand-crossing",
      "custom:sunken-shrine",
      "custom:lost-temple-expedition-dream",
    ],
    dream: "custom:lost-temple-expedition-dream",
  },
  {
    id: "wild-west",
    name: "Wild West Frontier",
    theme:
      "Desert canyon races with gold mines, frontier towns and oncoming trains.",
    art: "/collections/wild-west.jpg",
    trackIds: [
      "custom:canyon-dust-run",
      "custom:gold-mine-gauntlet",
      "custom:train-crossing",
      "custom:desperado-ridge",
      "custom:wild-west-frontier-dream",
    ],
    dream: "custom:wild-west-frontier-dream",
  },
  {
    id: "buccaneer-bay",
    name: "Buccaneer Bay",
    theme:
      "Pirate shore races with broadside cannons, slamming krakens and buried treasure.",
    art: "/collections/buccaneer-bay.jpg",
    trackIds: [
      "custom:palm-shore-sprint",
      "custom:cannon-cove",
      "custom:kraken-wharf",
      "custom:dead-mans-cay",
      "custom:buccaneer-bay-dream",
    ],
    dream: "custom:buccaneer-bay-dream",
  },
  {
    id: "cloud-kingdom",
    name: "Cloud Kingdom",
    theme:
      "Floating island races with rainbow bridges, glowing lanterns and lightning storms.",
    art: "/collections/cloud-kingdom.jpg",
    trackIds: [
      "custom:cirrus-sprint",
      "custom:rainbow-span",
      "custom:thunderhead-alley",
      "custom:tempest-spire",
      "custom:cloud-kingdom-dream",
    ],
    dream: "custom:cloud-kingdom-dream",
  },
  {
    id: "medieval-kingdom",
    name: "Medieval Kingdom",
    theme:
      "Castle races with drawbridges, catapults, guard towers and dragons.",
    art: "/collections/medieval-kingdom.jpg",
    trackIds: [
      "custom:castle-gate-sprint",
      "custom:catapult-field",
      "custom:dragon-pass",
      "custom:drawbridge-keep",
      "custom:medieval-kingdom-dream",
    ],
    dream: "custom:medieval-kingdom-dream",
  },
  {
    id: "neon-city",
    name: "Neon City",
    theme:
      "Synthwave night-city races with laser grids, glowing billboards and rooftops.",
    art: "/collections/neon-city.jpg",
    trackIds: [
      "custom:synthwave-strip",
      "custom:laser-grid-lockdown",
      "custom:rooftop-run",
      "custom:midnight-overdrive",
      "custom:neon-city-dream",
    ],
    dream: "custom:neon-city-dream",
  },
  {
    id: "sakura-springs",
    name: "Sakura Springs",
    theme:
      "Cherry-blossom festival races with torii gates, leaping koi and koi ponds.",
    art: "/collections/sakura-springs.jpg",
    trackIds: [
      "custom:blossom-boulevard",
      "custom:torii-turnpike",
      "custom:koi-pond-crossing",
      "custom:lantern-alley",
      "custom:petal-storm-pass",
      "custom:summit-shrine-run",
      "custom:sakura-springs-dream",
    ],
    dream: "custom:sakura-springs-dream",
  },
  {
    id: "farm-frenzy",
    name: "Farm Frenzy",
    theme:
      "Barnyard races with red barns, corn rows, harvesters and sweeper windmills.",
    art: "/collections/farm-frenzy.jpg",
    trackIds: [
      "custom:barnyard-dash",
      "custom:corn-maze-chase",
      "custom:mud-pit-run",
      "custom:windmill-way",
      "custom:harvest-haul",
      "custom:silo-summit-sprint",
      "custom:farm-frenzy-dream",
    ],
    dream: "custom:farm-frenzy-dream",
  },
  {
    id: "underwater-kingdom",
    name: "Underwater Kingdom",
    theme:
      "Sunken palace races with coral gardens, snapping clams, crackling eels and bubble geysers.",
    art: "/collections/underwater-kingdom.jpg",
    trackIds: [
      "custom:coral-causeway",
      "custom:electric-eel-alley",
      "custom:sunken-palace",
      "custom:tidal-trench",
      "custom:abyssal-descent",
      "custom:leviathan-lair",
      "custom:underwater-kingdom-dream",
    ],
    dream: "custom:underwater-kingdom-dream",
  },
  {
    id: "insect-kingdom",
    name: "Insect Kingdom",
    theme:
      "Backyard races at ant scale with towering grass, snapping flytraps, gulping frogs and crawling centipedes.",
    art: "/collections/insect-kingdom.jpg",
    trackIds: [
      "custom:backyard-blitz",
      "custom:ant-colony-assault",
      "custom:lily-pad-leap",
      "custom:honeycomb-havoc",
      "custom:mantis-meadow",
      "custom:firefly-hollow",
      "custom:insect-kingdom-dream",
    ],
    dream: "custom:insect-kingdom-dream",
  },
  {
    id: "clockwork-kingdom",
    name: "Clockwork Kingdom",
    theme:
      "Brass-works races with sweeping pendulums, clockhand rotors and spring launchers under the great dial.",
    art: "/collections/clockwork-kingdom.jpg",
    trackIds: [
      "custom:gearshift",
      "custom:pendulum-panic",
      "custom:piston-passage",
      "custom:against-the-clock",
      "custom:midnight-mechanism",
      "custom:mainspring-mile",
      "custom:clockwork-kingdom-dream",
    ],
    dream: "custom:clockwork-kingdom-dream",
  },
  {
    id: "kitchen-catastrophe",
    name: "Kitchen Catastrophe",
    theme:
      "Countertop races past rolling pins, mixer blades and launching toasters in a chaotic oversized kitchen.",
    art: "/collections/kitchen-catastrophe.jpg",
    trackIds: [
      "custom:countertop-chaos",
      "custom:blender-bend",
      "custom:sink-or-swim",
      "custom:toaster-takeoff",
      "custom:stovetop-sprint",
      "custom:the-final-course",
      "custom:kitchen-catastrophe-dream",
    ],
    dream: "custom:kitchen-catastrophe-dream",
  },
  {
    id: "digital-dimension",
    name: "Digital Dimension",
    theme:
      "Races inside a malfunctioning computer past firewall gates, antivirus sweepers and glitching mortars.",
    art: "/collections/digital-dimension.jpg",
    trackIds: [
      "custom:circuit-breaker",
      "custom:memory-leak",
      "custom:firewall-frenzy",
      "custom:corrupted-sector",
      "custom:fatal-exception",
      "custom:kernel-panic",
      "custom:digital-dimension-dream",
    ],
    dream: "custom:digital-dimension-dream",
  },
  {
    id: "egyptian-empire",
    name: "Egyptian Empire",
    theme:
      "Races through a golden desert empire past crushing slabs, anubis sweepers and scarab mortars.",
    art: "/collections/egyptian-empire.jpg",
    trackIds: [
      "custom:pharaohs-freeway",
      "custom:scarab-sprint",
      "custom:pyramid-panic",
      "custom:curse-of-anubis",
      "custom:tomb-of-the-sun",
      "custom:sphinx-sprint",
      "custom:egyptian-empire-dream",
    ],
    dream: "custom:egyptian-empire-dream",
  },
  {
    id: "magical-mines",
    name: "Magical Mines",
    theme: "Ride the lift into torchlit gold seams, leap broken shafts and escape the centipede.",
    art: "/collections/magical-mines.jpg",
    trackIds: [
      "custom:claim-jumper",
      "custom:gilded-fault",
      "custom:burrow-bend",
      "custom:amethyst-drift",
      "custom:powder-keg",
      "custom:the-long-drop",
      "custom:heart-of-the-mountain",
      "custom:magical-mines-nightmare",
    ],
    dream: "custom:magical-mines-nightmare",
  },
  {
    "id": "paperbound-seas",
    "name": "Paperbound Seas",
    "theme": "Pull red tabs, unfold bridges and jump the spine of a nautical atlas.",
    "art": "/collections/paperbound-seas.jpg",
    "trackIds": [
      "custom:first-edition",
      "custom:sounding-line",
      "custom:the-red-thread",
      "custom:whale-in-the-margin",
      "custom:cut-along-the-coast",
      "custom:binding-straits",
      "custom:lantern-room",
      "custom:paperbound-seas-dream"
    ],
    "dream": "custom:paperbound-seas-dream"
  },
  {
    "id": "thunderfoot-valley",
    "name": "Thunderfoot Valley",
    "theme": "Chase the migrating herd across flooded footprints, swaying tails and collapsing basalt.",
    "art": "/collections/thunderfoot-valley.jpg",
    "trackIds": [
      "custom:puddle-jumper",
      "custom:right-of-way",
      "custom:the-long-tail",
      "custom:floodplain-shuffle",
      "custom:walking-thunder",
      "custom:the-falling-forest",
      "custom:crown-of-the-mesa",
      "custom:thunderfoot-valley-nightmare"
    ],
    "dream": "custom:thunderfoot-valley-nightmare"
  },
  {
    "id": "midnight-switchyard",
    "name": "Midnight Switchyard",
    "theme": "Race through the glass terminus, jump between moving expresses and divert the runaway.",
    "art": "/collections/midnight-switchyard.jpg",
    "trackIds": [
      "custom:last-departure",
      "custom:across-the-aisle",
      "custom:smoke-on-the-pass",
      "custom:double-booking",
      "custom:turntable-waltz",
      "custom:night-mail",
      "custom:three-trains-to-twelve",
      "custom:midnight-switchyard-nightmare"
    ],
    "dream": "custom:midnight-switchyard-nightmare"
  },
  {
    "id": "brass-crescendo",
    "name": "Brass Crescendo",
    "theme": "Play a huge orchestra with your wheels. Read the conductor’s swing and slip between crashing cymbals.",
    "art": "/collections/brass-crescendo.jpg",
    "trackIds": [
      "custom:sound-check",
      "custom:velvet-rope",
      "custom:split-measure",
      "custom:horn-section",
      "custom:counterpoint",
      "custom:the-conductor",
      "custom:standing-ovation",
      "custom:brass-crescendo-dream"
    ],
    "dream": "custom:brass-crescendo-dream"
  },
  {
    "id": "glowcap-hollow",
    "name": "Glowcap Hollow",
    "theme": "Skim the luminous marsh, dodge hungry plants and ride the spring caps above black water.",
    "art": "/collections/glowcap-hollow.jpg",
    "trackIds": [
      "custom:little-lanterns",
      "custom:dew-point",
      "custom:feeding-time",
      "custom:spore-drift",
      "custom:canopy-run",
      "custom:the-drowned-garden",
      "custom:under-the-gills",
      "custom:glowcap-hollow-nightmare"
    ],
    "dream": "custom:glowcap-hollow-nightmare"
  },
  {
    "id": "silver-screen-studios",
    "name": "Silver Screen Studios",
    "theme": "Drive a stunt car through collapsing sets, giant clapperboards and cameras on the move.",
    "art": "/collections/silver-screen-studios.jpg",
    "trackIds": [
      "custom:first-take",
      "custom:false-fronts",
      "custom:dolly-zoom",
      "custom:cut-to-black",
      "custom:stunt-double",
      "custom:backlot-chase",
      "custom:one-long-take",
      "custom:silver-screen-studios-dream"
    ],
    "dream": "custom:silver-screen-studios-dream"
  },
  {
    "id": "clockwork-observatory",
    "name": "Clockwork Observatory",
    "theme": "A ridge of domed observatories above the violet clouds",
    "art": "/collections/clockwork-observatory.jpg",
    "trackIds": [
      "custom:first-light",
      "custom:epicycle",
      "custom:moon-dial",
      "custom:inclined-orbit",
      "custom:gilded-meridian",
      "custom:parallax-pass",
      "custom:last-transit",
      "custom:clockwork-observatory-nightmare"
    ],
    "dream": "custom:clockwork-observatory-nightmare"
  },
  {
    "id": "pearlwater-reef",
    "name": "Pearlwater Reef",
    "theme": "Drive through a sunken garden of pink fan corals, ribbed shells and towers of sea glass under turquoise light",
    "art": "/collections/pearlwater-reef.jpg",
    "trackIds": [
      "custom:coral-nursery",
      "custom:clam-alley",
      "custom:pearl-diver",
      "custom:brine-channel",
      "custom:sunken-promenade",
      "custom:the-glass-shoal",
      "custom:twilight-trench",
      "custom:pearlwater-reef-nightmare"
    ],
    "dream": "custom:pearlwater-reef-nightmare"
  },
  {
    "id": "saffron-bazaar",
    "name": "Saffron Bazaar",
    "theme": "A golden hillside market under striped silk canopies",
    "art": "/collections/saffron-bazaar.jpg",
    "trackIds": [
      "custom:cardamom-lane",
      "custom:tassel-turn",
      "custom:the-copper-kilns",
      "custom:carpet-caravan",
      "custom:silk-exchange",
      "custom:cinnamon-ridge",
      "custom:the-amber-gate",
      "custom:saffron-bazaar-nightmare"
    ],
    "dream": "custom:saffron-bazaar-nightmare"
  },
  {
    "id": "windward-festival",
    "name": "Windward Festival",
    "theme": "A windy mountaintop kite festival",
    "art": "/collections/windward-festival.jpg",
    "trackIds": [
      "custom:opening-parade",
      "custom:string-theory",
      "custom:dancing-tails",
      "custom:the-red-spool",
      "custom:bamboo-bluff",
      "custom:wind-ladder",
      "custom:cloud-pavilion",
      "custom:windward-festival-nightmare"
    ],
    "dream": "custom:windward-festival-nightmare"
  },
  {
    "id": "porcelain-court",
    "name": "Porcelain Court",
    "theme": "Run past stacked blue china and pagoda kilns in the peach light of a giant ceramics workshop",
    "art": "/collections/porcelain-court.jpg",
    "trackIds": [
      "custom:biscuit-fire",
      "custom:slipstream-court",
      "custom:celadon-steps",
      "custom:teacup-terrace",
      "custom:willow-pattern",
      "custom:cobalt-cascade",
      "custom:grand-exhibition",
      "custom:porcelain-court-nightmare"
    ],
    "dream": "custom:porcelain-court-nightmare"
  },
  {
    "id": "aurora-relay",
    "name": "Aurora Relay",
    "theme": "An arctic radio relay station at twilight",
    "art": "/collections/aurora-relay.jpg",
    "trackIds": [
      "custom:carrier-wave",
      "custom:blue-static",
      "custom:the-long-night",
      "custom:signal-drift",
      "custom:frozen-array",
      "custom:solar-flare",
      "custom:polar-reversal",
      "custom:aurora-relay-nightmare"
    ],
    "dream": "custom:aurora-relay-nightmare"
  },
];

const byTrack = new Map<string, LevelCollection>();
for (const c of LEVEL_COLLECTIONS)
  for (const id of c.trackIds) byTrack.set(id, c);

export function collectionForTrack(trackId: string): LevelCollection | undefined {
  return byTrack.get(trackId);
}

export function collectionById(id: CollectionId): LevelCollection {
  const found = LEVEL_COLLECTIONS.find((c) => c.id === id);
  if (!found) throw new RangeError(`Unknown collection: ${id}`);
  return found;
}

/** Every official track id in collection order (for cross-collection walks). */
export function collectionOrderIds(): (TrackId | CustomTrackId)[] {
  return LEVEL_COLLECTIONS.flatMap((c) => c.trackIds);
}
