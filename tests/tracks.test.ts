import { expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { TRACKS, getTrack, validateTracks } from "../src/tracks";
import { getBackgroundTemplate } from "../src/backgrounds";
import { officialTracks, stepTrackId } from "../src/official-levels";
it("registers Triple Loop plus seven distinct tracks", () => {
  expect(TRACKS.map((t) => t.name)).toEqual([
    "Triple Loop",
    "Foundry Run",
    "Skyline Circuit",
    "Scrapyard Sweep",
    "Inferno Vault",
    "Canyon Plunge",
    "Haunted Hollow",
    "Sky Slide",
  ]);
  expect(TRACKS.filter((t) => t.mode === "arena")).toHaveLength(2);
  expect(TRACKS.filter((t) => t.mode === "demolition")).toHaveLength(1);
  expect(new Set(TRACKS.map((t) => t.thumbnail)).size).toBe(8);
  expect(getTrack("triple-loop").legacy).toBe(true);
  expect(validateTracks(TRACKS)).toEqual([]);
});
it("arena deadlines reserve at least a quarter of the timer for the completion test", () => {
  expect(getTrack("scrapyard-sweep").limit).toBe(120);
  expect(getTrack("inferno-vault").limit).toBe(150);
  for (const t of TRACKS.filter((t) => t.mode === "arena")) {
    expect(t.collectibles.length).toBeGreaterThanOrEqual(10);
    expect(t.feasibility).toBe(t.limit! * 0.75);
  }
});
it("steps to the next and previous level with wraparound", () => {
  expect(officialTracks.slice(TRACKS.length).map((track) => track.name)).toEqual([
    "Fairground",
    "Dungeon",
    "Jurassic Junction",
    "Emberfall Causeway",
    "Chompworks",
    "Machine Gauntlet",
    "Amber Undertow",
    "Fireside Sonata",
    "Booster Gap",
    "Evil Tube Run",
    "Slime Surge",
    "Ring Chase",
    "Block Party",
    "Volcano Loop",
    "Toybox Road",
    "Gumdrop Meadows",
    "Lollipop Loop",
    "Peppermint Pass",
    "Chocolate Chasm",
    "Sugar Rush Summit",
    "Tinsel Town",
    "Mistletoe Mile",
    "Nutcracker Run",
    "Sleigh Bell Sprint",
    "North Pole Summit",
    "Tabletop Brawl",
    "Sharkbite Run",
    "Stormfall Canyon",
    "Rock and Roll",
    "Shipyard",
    "Spider Hollow",
    "Screwball Run",
    "Birthday Cake Circuit",
    "Birthday Table Loop",
    "Bouncy House",
    "Mystic Caverns",
    "Firefly Grotto",
    "Lavabridge Abyss",
    "Sweet Celebrations Dream",
    "Winter Wonderland Dream",
    "Spooky Places Dream",
    "Toybox Adventures Dream",
    "Stunt Parks Dream",
    "Industrial Mayhem Dream",
    "Outdoor Adventures Dream",
    "Airlock Approach",
    "Station Ring",
    "Solar Array",
    "Reactor Core",
    "Docking Bay",
    "Crater Field",
    "Meteor Storm",
    "Space Dream",
    "Hot Heels",
    "Peak Danger",
    "Figure Eight Inferno",
    "Double Serpent",
    "Spiral Ascent",
    "Caldera Rim",
    "Ember Falls",
    "Hot Cauldron Dream",
    "Jungle Gate Run",
    "Boulder Alley",
    "Quicksand Crossing",
    "Sunken Shrine",
    "Lost Temple Expedition Dream",
    "Canyon Dust Run",
    "Gold Mine Gauntlet",
    "Train Crossing",
    "Desperado Ridge",
    "Wild West Frontier Dream",
    "Palm Shore Sprint",
    "Cannon Cove",
    "Kraken Wharf",
    "Dead Mans Cay",
    "Buccaneer Bay Dream",
    "Cirrus Sprint",
    "Rainbow Span",
    "Thunderhead Alley",
    "Tempest Spire",
    "Cloud Kingdom Dream",
    "Castle Gate Sprint",
    "Catapult Field",
    "Dragon Pass",
    "Drawbridge Keep",
    "Medieval Kingdom Dream",
    "Synthwave Strip",
    "Laser Grid Lockdown",
    "Rooftop Run",
    "Midnight Overdrive",
    "Neon City Dream",
    "Blossom Boulevard",
    "Torii Turnpike",
    "Koi Pond Crossing",
    "Lantern Alley",
    "Petal Storm Pass",
    "Summit Shrine Run",
    "Sakura Springs Dream",
    "Barnyard Dash",
    "Corn Maze Chase",
    "Mud Pit Run",
    "Windmill Way",
    "Harvest Haul",
    "Silo Summit Sprint",
    "Farm Frenzy Dream",
    "Coral Causeway",
    "Electric Eel Alley",
    "Sunken Palace",
    "Tidal Trench",
    "Abyssal Descent",
    "Leviathan Lair",
    "Underwater Kingdom Dream",
    "Backyard Blitz",
    "Ant Colony Assault",
    "Lily Pad Leap",
    "Honeycomb Havoc",
    "Mantis Meadow",
    "Firefly Hollow",
    "Insect Kingdom Dream",
    "Gearshift",
    "Pendulum Panic",
    "Piston Passage",
    "Against the Clock",
    "Midnight Mechanism",
    "Mainspring Mile",
    "Clockwork Kingdom Dream",
    "Bogglegook",
    "Countertop Chaos",
    "Blender Bend",
    "Sink or Swim",
    "Toaster Takeoff",
    "Stovetop Sprint",
    "The Final Course",
    "Kitchen Catastrophe Dream",
    "Circuit Breaker",
    "Memory Leak",
    "Firewall Frenzy",
    "Corrupted Sector",
    "Fatal Exception",
    "Kernel Panic",
    "Digital Dimension Dream",
    "Pharaohs Freeway",
    "Scarab Sprint",
    "Pyramid Panic",
    "Curse of Anubis",
    "Tomb of the Sun",
    "Sphinx Sprint",
    "Egyptian Empire Dream",
    "Claim Jumper",
    "Gilded Fault",
    "Burrow Bend",
    "Amethyst Drift",
    "Powder Keg",
    "The Long Drop",
    "Heart of the Mountain",
    "Magical Mines Nightmare",
    "First Edition",
    "Sounding Line",
    "The Red Thread",
    "Whale in the Margin",
    "Cut Along the Coast",
    "Binding Straits",
    "Lantern Room",
    "Paperbound Seas Dream",
    "Puddle Jumper",
    "Right of Way",
    "The Long Tail",
    "Floodplain Shuffle",
    "Walking Thunder",
    "The Falling Forest",
    "Crown of the Mesa",
    "Thunderfoot Valley Nightmare",
    "Last Departure",
    "Across the Aisle",
    "Smoke on the Pass",
    "Double Booking",
    "Turntable Waltz",
    "Night Mail",
    "Three Trains to Twelve",
    "Midnight Switchyard Nightmare",
    "Sound Check",
    "Velvet Rope",
    "Split Measure",
    "Horn Section",
    "Counterpoint",
    "The Conductor",
    "Standing Ovation",
    "Brass Crescendo Dream",
    "Little Lanterns",
    "Dew Point",
    "Feeding Time",
    "Spore Drift",
    "Canopy Run",
    "The Drowned Garden",
    "Under the Gills",
    "Glowcap Hollow Nightmare",
    "First Take",
    "False Fronts",
    "Dolly Zoom",
    "Cut to Black",
    "Stunt Double",
    "Backlot Chase",
    "One Long Take",
    "Silver Screen Studios Dream",
    "First Light",
    "Epicycle",
    "Moon Dial",
    "Inclined Orbit",
    "Gilded Meridian",
    "Parallax Pass",
    "Last Transit",
    "Clockwork Observatory Nightmare",
    "Coral Nursery",
    "Clam Alley",
    "Pearl Diver",
    "Brine Channel",
    "Sunken Promenade",
    "The Glass Shoal",
    "Twilight Trench",
    "Pearlwater Reef Nightmare",
    "Cardamom Lane",
    "Tassel Turn",
    "The Copper Kilns",
    "Carpet Caravan",
    "Silk Exchange",
    "Cinnamon Ridge",
    "The Amber Gate",
    "Saffron Bazaar Nightmare",
    "Opening Parade",
    "String Theory",
    "Dancing Tails",
    "The Red Spool",
    "Bamboo Bluff",
    "Wind Ladder",
    "Cloud Pavilion",
    "Windward Festival Nightmare",
    "Biscuit Fire",
    "Slipstream Court",
    "Celadon Steps",
    "Teacup Terrace",
    "Willow Pattern",
    "Cobalt Cascade",
    "Grand Exhibition",
    "Porcelain Court Nightmare",
    "Carrier Wave",
    "Blue Static",
    "The Long Night",
    "Signal Drift",
    "Frozen Array",
    "Solar Flare",
    "Polar Reversal",
    "Aurora Relay Nightmare",
  ]);
  expect(stepTrackId("triple-loop", 1)).toBe("foundry-run");
  expect(stepTrackId("foundry-run", -1)).toBe("triple-loop");
  expect(stepTrackId("sky-slide", 1)).toBe("custom:fairground");
  expect(stepTrackId("custom:fairground", -1)).toBe("sky-slide");
  expect(stepTrackId("custom:fairground", 1)).toBe("custom:dungeon");
  expect(stepTrackId("custom:dungeon", -1)).toBe("custom:fairground");
  expect(stepTrackId("custom:dungeon", 1)).toBe("custom:jurassic-junction");
  expect(stepTrackId("custom:jurassic-junction", -1)).toBe("custom:dungeon");
  expect(stepTrackId("custom:jurassic-junction", 1)).toBe("custom:emberfall-causeway");
  expect(stepTrackId("custom:emberfall-causeway", -1)).toBe("custom:jurassic-junction");
  expect(stepTrackId("custom:emberfall-causeway", 1)).toBe("custom:chompworks");
  expect(stepTrackId("custom:chompworks", -1)).toBe("custom:emberfall-causeway");
  expect(stepTrackId("custom:chompworks", 1)).toBe("custom:machine-gauntlet");
  expect(stepTrackId("custom:machine-gauntlet", -1)).toBe("custom:chompworks");
  expect(stepTrackId("custom:machine-gauntlet", 1)).toBe("custom:amber-undertow");
  expect(stepTrackId("custom:amber-undertow", -1)).toBe("custom:machine-gauntlet");
  expect(stepTrackId("custom:amber-undertow", 1)).toBe("custom:fireside-sonata");
  expect(stepTrackId("custom:fireside-sonata", -1)).toBe("custom:amber-undertow");
  expect(stepTrackId("custom:fireside-sonata", 1)).toBe("custom:booster-gap");
  expect(stepTrackId("custom:booster-gap", -1)).toBe("custom:fireside-sonata");
  expect(stepTrackId("custom:booster-gap", 1)).toBe("custom:evil-tube-run");
  expect(stepTrackId("custom:evil-tube-run", -1)).toBe("custom:booster-gap");
  expect(stepTrackId("custom:evil-tube-run", 1)).toBe("custom:slime-surge");
  expect(stepTrackId("custom:slime-surge", -1)).toBe("custom:evil-tube-run");
  expect(stepTrackId("custom:slime-surge", 1)).toBe("custom:ring-chase");
  expect(stepTrackId("custom:ring-chase", -1)).toBe("custom:slime-surge");
  expect(stepTrackId("custom:ring-chase", 1)).toBe("custom:block-party");
  expect(stepTrackId("custom:block-party", -1)).toBe("custom:ring-chase");
  expect(stepTrackId("custom:block-party", 1)).toBe("custom:volcano-loop");
  expect(stepTrackId("custom:volcano-loop", -1)).toBe("custom:block-party");
  expect(stepTrackId("custom:volcano-loop", 1)).toBe("custom:toybox-road");
  expect(stepTrackId("custom:toybox-road", -1)).toBe("custom:volcano-loop");
  expect(stepTrackId("custom:toybox-road", 1)).toBe("custom:gumdrop-meadows");
  expect(stepTrackId("custom:gumdrop-meadows", -1)).toBe("custom:toybox-road");
  expect(stepTrackId("custom:gumdrop-meadows", 1)).toBe("custom:lollipop-loop");
  expect(stepTrackId("custom:lollipop-loop", -1)).toBe("custom:gumdrop-meadows");
  expect(stepTrackId("custom:lollipop-loop", 1)).toBe("custom:peppermint-pass");
  expect(stepTrackId("custom:peppermint-pass", -1)).toBe("custom:lollipop-loop");
  expect(stepTrackId("custom:peppermint-pass", 1)).toBe("custom:chocolate-chasm");
  expect(stepTrackId("custom:chocolate-chasm", -1)).toBe("custom:peppermint-pass");
  expect(stepTrackId("custom:chocolate-chasm", 1)).toBe("custom:sugar-rush-summit");
  expect(stepTrackId("custom:sugar-rush-summit", -1)).toBe("custom:chocolate-chasm");
  expect(stepTrackId("custom:sugar-rush-summit", 1)).toBe("custom:tinsel-town");
  expect(stepTrackId("custom:tinsel-town", -1)).toBe("custom:sugar-rush-summit");
  expect(stepTrackId("custom:tinsel-town", 1)).toBe("custom:mistletoe-mile");
  expect(stepTrackId("custom:mistletoe-mile", -1)).toBe("custom:tinsel-town");
  expect(stepTrackId("custom:mistletoe-mile", 1)).toBe("custom:nutcracker-run");
  expect(stepTrackId("custom:nutcracker-run", -1)).toBe("custom:mistletoe-mile");
  expect(stepTrackId("custom:nutcracker-run", 1)).toBe("custom:sleigh-bell-sprint");
  expect(stepTrackId("custom:sleigh-bell-sprint", -1)).toBe("custom:nutcracker-run");
  expect(stepTrackId("custom:sleigh-bell-sprint", 1)).toBe("custom:north-pole-summit");
  expect(stepTrackId("custom:north-pole-summit", -1)).toBe("custom:sleigh-bell-sprint");
  expect(stepTrackId("custom:north-pole-summit", 1)).toBe("custom:tabletop-brawl");
  expect(stepTrackId("custom:tabletop-brawl", -1)).toBe("custom:north-pole-summit");
  expect(stepTrackId("custom:tabletop-brawl", 1)).toBe("custom:sharkbite-run");
  expect(stepTrackId("custom:sharkbite-run", -1)).toBe("custom:tabletop-brawl");
  expect(stepTrackId("custom:sharkbite-run", 1)).toBe("custom:stormfall-canyon");
  expect(stepTrackId("custom:stormfall-canyon", -1)).toBe("custom:sharkbite-run");
  expect(stepTrackId("custom:stormfall-canyon", 1)).toBe("custom:rock-and-roll");
  expect(stepTrackId("custom:rock-and-roll", -1)).toBe("custom:stormfall-canyon");
  expect(stepTrackId("custom:rock-and-roll", 1)).toBe("custom:shipyard");
  expect(stepTrackId("custom:shipyard", -1)).toBe("custom:rock-and-roll");
  expect(stepTrackId("custom:shipyard", 1)).toBe("custom:spider-hollow");
  expect(stepTrackId("custom:spider-hollow", -1)).toBe("custom:shipyard");
  expect(stepTrackId("custom:spider-hollow", 1)).toBe("custom:screwball-run");
  expect(stepTrackId("custom:screwball-run", -1)).toBe("custom:spider-hollow");
  expect(stepTrackId("custom:screwball-run", 1)).toBe("custom:birthday-cake-circuit");
  expect(stepTrackId("custom:birthday-cake-circuit", -1)).toBe("custom:screwball-run");
  expect(stepTrackId("custom:birthday-cake-circuit", 1)).toBe("custom:birthday-table-loop");
  expect(stepTrackId("custom:birthday-table-loop", -1)).toBe("custom:birthday-cake-circuit");
  expect(stepTrackId("custom:birthday-table-loop", 1)).toBe("custom:bouncy-house");
  expect(stepTrackId("custom:bouncy-house", -1)).toBe("custom:birthday-table-loop");
  expect(stepTrackId("custom:bouncy-house", 1)).toBe("custom:mystic-caverns");
  expect(stepTrackId("custom:mystic-caverns", -1)).toBe("custom:bouncy-house");
  expect(stepTrackId("custom:mystic-caverns", 1)).toBe("custom:firefly-grotto");
  expect(stepTrackId("custom:firefly-grotto", -1)).toBe("custom:mystic-caverns");
  expect(stepTrackId("custom:firefly-grotto", 1)).toBe("custom:lavabridge-abyss");
  expect(stepTrackId("custom:lavabridge-abyss", -1)).toBe("custom:firefly-grotto");
  expect(stepTrackId("custom:lavabridge-abyss", 1)).toBe(
    "custom:sweet-celebrations-dream",
  );
  expect(stepTrackId("custom:sweet-celebrations-dream", -1)).toBe(
    "custom:lavabridge-abyss",
  );
  expect(stepTrackId("custom:sweet-celebrations-dream", 1)).toBe(
    "custom:winter-wonderland-dream",
  );
  expect(stepTrackId("custom:winter-wonderland-dream", -1)).toBe(
    "custom:sweet-celebrations-dream",
  );
  expect(stepTrackId("custom:winter-wonderland-dream", 1)).toBe(
    "custom:spooky-places-dream",
  );
  expect(stepTrackId("custom:spooky-places-dream", -1)).toBe(
    "custom:winter-wonderland-dream",
  );
  expect(stepTrackId("custom:spooky-places-dream", 1)).toBe(
    "custom:toybox-adventures-dream",
  );
  expect(stepTrackId("custom:toybox-adventures-dream", -1)).toBe(
    "custom:spooky-places-dream",
  );
  expect(stepTrackId("custom:toybox-adventures-dream", 1)).toBe(
    "custom:stunt-parks-dream",
  );
  expect(stepTrackId("custom:stunt-parks-dream", -1)).toBe(
    "custom:toybox-adventures-dream",
  );
  expect(stepTrackId("custom:stunt-parks-dream", 1)).toBe(
    "custom:industrial-mayhem-dream",
  );
  expect(stepTrackId("custom:industrial-mayhem-dream", -1)).toBe(
    "custom:stunt-parks-dream",
  );
  expect(stepTrackId("custom:industrial-mayhem-dream", 1)).toBe(
    "custom:outdoor-adventures-dream",
  );
  expect(stepTrackId("custom:outdoor-adventures-dream", -1)).toBe(
    "custom:industrial-mayhem-dream",
  );
  expect(stepTrackId("custom:outdoor-adventures-dream", 1)).toBe("custom:airlock-approach");
  expect(stepTrackId("custom:airlock-approach", -1)).toBe("custom:outdoor-adventures-dream");
  expect(stepTrackId("custom:airlock-approach", 1)).toBe("custom:station-ring");
  expect(stepTrackId("custom:station-ring", -1)).toBe("custom:airlock-approach");
  expect(stepTrackId("custom:station-ring", 1)).toBe("custom:solar-array");
  expect(stepTrackId("custom:solar-array", -1)).toBe("custom:station-ring");
  expect(stepTrackId("custom:solar-array", 1)).toBe("custom:reactor-core");
  expect(stepTrackId("custom:reactor-core", -1)).toBe("custom:solar-array");
  expect(stepTrackId("custom:reactor-core", 1)).toBe("custom:docking-bay");
  expect(stepTrackId("custom:docking-bay", -1)).toBe("custom:reactor-core");
  expect(stepTrackId("custom:docking-bay", 1)).toBe("custom:crater-field");
  expect(stepTrackId("custom:crater-field", -1)).toBe("custom:docking-bay");
  expect(stepTrackId("custom:crater-field", 1)).toBe("custom:meteor-storm");
  expect(stepTrackId("custom:meteor-storm", -1)).toBe("custom:crater-field");
  expect(stepTrackId("custom:meteor-storm", 1)).toBe("custom:space-dream");
  expect(stepTrackId("custom:space-dream", -1)).toBe("custom:meteor-storm");
  expect(stepTrackId("custom:space-dream", 1)).toBe("custom:hot-heels");
  expect(stepTrackId("custom:hot-heels", -1)).toBe("custom:space-dream");
  expect(stepTrackId("custom:hot-heels", 1)).toBe("custom:peak-danger");
  expect(stepTrackId("custom:peak-danger", -1)).toBe("custom:hot-heels");
  expect(stepTrackId("custom:peak-danger", 1)).toBe("custom:figure-eight-inferno");
  expect(stepTrackId("custom:figure-eight-inferno", -1)).toBe("custom:peak-danger");
  expect(stepTrackId("custom:figure-eight-inferno", 1)).toBe("custom:double-serpent");
  expect(stepTrackId("custom:double-serpent", -1)).toBe("custom:figure-eight-inferno");
  expect(stepTrackId("custom:double-serpent", 1)).toBe("custom:spiral-ascent");
  expect(stepTrackId("custom:spiral-ascent", -1)).toBe("custom:double-serpent");
  expect(stepTrackId("custom:spiral-ascent", 1)).toBe("custom:caldera-rim");
  expect(stepTrackId("custom:caldera-rim", -1)).toBe("custom:spiral-ascent");
  expect(stepTrackId("custom:caldera-rim", 1)).toBe("custom:ember-falls");
  expect(stepTrackId("custom:ember-falls", -1)).toBe("custom:caldera-rim");
  expect(stepTrackId("custom:ember-falls", 1)).toBe("custom:hot-cauldron-dream");
  expect(stepTrackId("custom:hot-cauldron-dream", -1)).toBe("custom:ember-falls");
  expect(stepTrackId("custom:hot-cauldron-dream", 1)).toBe("custom:jungle-gate-run");
  expect(stepTrackId("custom:jungle-gate-run", -1)).toBe("custom:hot-cauldron-dream");
  expect(stepTrackId("custom:jungle-gate-run", 1)).toBe("custom:boulder-alley");
  expect(stepTrackId("custom:boulder-alley", -1)).toBe("custom:jungle-gate-run");
  expect(stepTrackId("custom:boulder-alley", 1)).toBe("custom:quicksand-crossing");
  expect(stepTrackId("custom:quicksand-crossing", -1)).toBe("custom:boulder-alley");
  expect(stepTrackId("custom:quicksand-crossing", 1)).toBe("custom:sunken-shrine");
  expect(stepTrackId("custom:sunken-shrine", -1)).toBe("custom:quicksand-crossing");
  expect(stepTrackId("custom:sunken-shrine", 1)).toBe("custom:lost-temple-expedition-dream");
  expect(stepTrackId("custom:lost-temple-expedition-dream", -1)).toBe("custom:sunken-shrine");
  expect(stepTrackId("custom:lost-temple-expedition-dream", 1)).toBe("custom:canyon-dust-run");
  expect(stepTrackId("custom:canyon-dust-run", -1)).toBe("custom:lost-temple-expedition-dream");
  expect(stepTrackId("custom:canyon-dust-run", 1)).toBe("custom:gold-mine-gauntlet");
  expect(stepTrackId("custom:gold-mine-gauntlet", -1)).toBe("custom:canyon-dust-run");
  expect(stepTrackId("custom:gold-mine-gauntlet", 1)).toBe("custom:train-crossing");
  expect(stepTrackId("custom:train-crossing", -1)).toBe("custom:gold-mine-gauntlet");
  expect(stepTrackId("custom:train-crossing", 1)).toBe("custom:desperado-ridge");
  expect(stepTrackId("custom:desperado-ridge", -1)).toBe("custom:train-crossing");
  expect(stepTrackId("custom:desperado-ridge", 1)).toBe("custom:wild-west-frontier-dream");
  expect(stepTrackId("custom:wild-west-frontier-dream", -1)).toBe("custom:desperado-ridge");
  expect(stepTrackId("custom:wild-west-frontier-dream", 1)).toBe("custom:palm-shore-sprint");
  expect(stepTrackId("custom:palm-shore-sprint", -1)).toBe("custom:wild-west-frontier-dream");
  expect(stepTrackId("custom:palm-shore-sprint", 1)).toBe("custom:cannon-cove");
  expect(stepTrackId("custom:cannon-cove", -1)).toBe("custom:palm-shore-sprint");
  expect(stepTrackId("custom:cannon-cove", 1)).toBe("custom:kraken-wharf");
  expect(stepTrackId("custom:kraken-wharf", -1)).toBe("custom:cannon-cove");
  expect(stepTrackId("custom:kraken-wharf", 1)).toBe("custom:dead-mans-cay");
  expect(stepTrackId("custom:dead-mans-cay", -1)).toBe("custom:kraken-wharf");
  expect(stepTrackId("custom:dead-mans-cay", 1)).toBe("custom:buccaneer-bay-dream");
  expect(stepTrackId("custom:buccaneer-bay-dream", -1)).toBe("custom:dead-mans-cay");
  expect(stepTrackId("custom:buccaneer-bay-dream", 1)).toBe("custom:cirrus-sprint");
  expect(stepTrackId("custom:cirrus-sprint", -1)).toBe("custom:buccaneer-bay-dream");
  expect(stepTrackId("custom:cirrus-sprint", 1)).toBe("custom:rainbow-span");
  expect(stepTrackId("custom:rainbow-span", -1)).toBe("custom:cirrus-sprint");
  expect(stepTrackId("custom:rainbow-span", 1)).toBe("custom:thunderhead-alley");
  expect(stepTrackId("custom:thunderhead-alley", -1)).toBe("custom:rainbow-span");
  expect(stepTrackId("custom:thunderhead-alley", 1)).toBe("custom:tempest-spire");
  expect(stepTrackId("custom:tempest-spire", -1)).toBe("custom:thunderhead-alley");
  expect(stepTrackId("custom:tempest-spire", 1)).toBe("custom:cloud-kingdom-dream");
  expect(stepTrackId("custom:cloud-kingdom-dream", -1)).toBe("custom:tempest-spire");
  expect(stepTrackId("custom:cloud-kingdom-dream", 1)).toBe("custom:castle-gate-sprint");
  expect(stepTrackId("custom:castle-gate-sprint", -1)).toBe("custom:cloud-kingdom-dream");
  expect(stepTrackId("custom:castle-gate-sprint", 1)).toBe("custom:catapult-field");
  expect(stepTrackId("custom:catapult-field", -1)).toBe("custom:castle-gate-sprint");
  expect(stepTrackId("custom:catapult-field", 1)).toBe("custom:dragon-pass");
  expect(stepTrackId("custom:dragon-pass", -1)).toBe("custom:catapult-field");
  expect(stepTrackId("custom:dragon-pass", 1)).toBe("custom:drawbridge-keep");
  expect(stepTrackId("custom:drawbridge-keep", -1)).toBe("custom:dragon-pass");
  expect(stepTrackId("custom:drawbridge-keep", 1)).toBe("custom:medieval-kingdom-dream");
  expect(stepTrackId("custom:medieval-kingdom-dream", -1)).toBe("custom:drawbridge-keep");
  expect(stepTrackId("custom:medieval-kingdom-dream", 1)).toBe("custom:synthwave-strip");
  expect(stepTrackId("custom:synthwave-strip", -1)).toBe("custom:medieval-kingdom-dream");
  expect(stepTrackId("custom:synthwave-strip", 1)).toBe("custom:laser-grid-lockdown");
  expect(stepTrackId("custom:laser-grid-lockdown", -1)).toBe("custom:synthwave-strip");
  expect(stepTrackId("custom:laser-grid-lockdown", 1)).toBe("custom:rooftop-run");
  expect(stepTrackId("custom:rooftop-run", -1)).toBe("custom:laser-grid-lockdown");
  expect(stepTrackId("custom:rooftop-run", 1)).toBe("custom:midnight-overdrive");
  expect(stepTrackId("custom:midnight-overdrive", -1)).toBe("custom:rooftop-run");
  expect(stepTrackId("custom:midnight-overdrive", 1)).toBe("custom:neon-city-dream");
  expect(stepTrackId("custom:neon-city-dream", -1)).toBe("custom:midnight-overdrive");
  expect(stepTrackId("custom:neon-city-dream", 1)).toBe("custom:blossom-boulevard");
  expect(stepTrackId("custom:blossom-boulevard", -1)).toBe("custom:neon-city-dream");
  expect(stepTrackId("custom:blossom-boulevard", 1)).toBe("custom:torii-turnpike");
  expect(stepTrackId("custom:torii-turnpike", -1)).toBe("custom:blossom-boulevard");
  expect(stepTrackId("custom:torii-turnpike", 1)).toBe("custom:koi-pond-crossing");
  expect(stepTrackId("custom:koi-pond-crossing", -1)).toBe("custom:torii-turnpike");
  expect(stepTrackId("custom:koi-pond-crossing", 1)).toBe("custom:lantern-alley");
  expect(stepTrackId("custom:lantern-alley", -1)).toBe("custom:koi-pond-crossing");
  expect(stepTrackId("custom:lantern-alley", 1)).toBe("custom:petal-storm-pass");
  expect(stepTrackId("custom:petal-storm-pass", -1)).toBe("custom:lantern-alley");
  expect(stepTrackId("custom:petal-storm-pass", 1)).toBe("custom:summit-shrine-run");
  expect(stepTrackId("custom:summit-shrine-run", -1)).toBe("custom:petal-storm-pass");
  expect(stepTrackId("custom:summit-shrine-run", 1)).toBe("custom:sakura-springs-dream");
  expect(stepTrackId("custom:sakura-springs-dream", -1)).toBe("custom:summit-shrine-run");
  expect(stepTrackId("custom:sakura-springs-dream", 1)).toBe("custom:barnyard-dash");
  expect(stepTrackId("custom:barnyard-dash", -1)).toBe("custom:sakura-springs-dream");
  expect(stepTrackId("custom:barnyard-dash", 1)).toBe("custom:corn-maze-chase");
  expect(stepTrackId("custom:corn-maze-chase", -1)).toBe("custom:barnyard-dash");
  expect(stepTrackId("custom:corn-maze-chase", 1)).toBe("custom:mud-pit-run");
  expect(stepTrackId("custom:mud-pit-run", -1)).toBe("custom:corn-maze-chase");
  expect(stepTrackId("custom:mud-pit-run", 1)).toBe("custom:windmill-way");
  expect(stepTrackId("custom:windmill-way", -1)).toBe("custom:mud-pit-run");
  expect(stepTrackId("custom:windmill-way", 1)).toBe("custom:harvest-haul");
  expect(stepTrackId("custom:harvest-haul", -1)).toBe("custom:windmill-way");
  expect(stepTrackId("custom:harvest-haul", 1)).toBe("custom:silo-summit-sprint");
  expect(stepTrackId("custom:silo-summit-sprint", -1)).toBe("custom:harvest-haul");
  expect(stepTrackId("custom:silo-summit-sprint", 1)).toBe("custom:farm-frenzy-dream");
  expect(stepTrackId("custom:farm-frenzy-dream", -1)).toBe("custom:silo-summit-sprint");
  expect(stepTrackId("custom:farm-frenzy-dream", 1)).toBe("custom:coral-causeway");
  expect(stepTrackId("custom:coral-causeway", -1)).toBe("custom:farm-frenzy-dream");
  expect(stepTrackId("custom:coral-causeway", 1)).toBe("custom:electric-eel-alley");
  expect(stepTrackId("custom:electric-eel-alley", -1)).toBe("custom:coral-causeway");
  expect(stepTrackId("custom:electric-eel-alley", 1)).toBe("custom:sunken-palace");
  expect(stepTrackId("custom:sunken-palace", -1)).toBe("custom:electric-eel-alley");
  expect(stepTrackId("custom:sunken-palace", 1)).toBe("custom:tidal-trench");
  expect(stepTrackId("custom:tidal-trench", -1)).toBe("custom:sunken-palace");
  expect(stepTrackId("custom:tidal-trench", 1)).toBe("custom:abyssal-descent");
  expect(stepTrackId("custom:abyssal-descent", -1)).toBe("custom:tidal-trench");
  expect(stepTrackId("custom:abyssal-descent", 1)).toBe("custom:leviathan-lair");
  expect(stepTrackId("custom:leviathan-lair", -1)).toBe("custom:abyssal-descent");
  expect(stepTrackId("custom:leviathan-lair", 1)).toBe("custom:underwater-kingdom-dream");
  expect(stepTrackId("custom:underwater-kingdom-dream", -1)).toBe("custom:leviathan-lair");
  expect(stepTrackId("custom:underwater-kingdom-dream", 1)).toBe("custom:backyard-blitz");
  expect(stepTrackId("custom:backyard-blitz", -1)).toBe("custom:underwater-kingdom-dream");
  expect(stepTrackId("custom:backyard-blitz", 1)).toBe("custom:ant-colony-assault");
  expect(stepTrackId("custom:ant-colony-assault", -1)).toBe("custom:backyard-blitz");
  expect(stepTrackId("custom:ant-colony-assault", 1)).toBe("custom:lily-pad-leap");
  expect(stepTrackId("custom:lily-pad-leap", -1)).toBe("custom:ant-colony-assault");
  expect(stepTrackId("custom:lily-pad-leap", 1)).toBe("custom:honeycomb-havoc");
  expect(stepTrackId("custom:honeycomb-havoc", -1)).toBe("custom:lily-pad-leap");
  expect(stepTrackId("custom:honeycomb-havoc", 1)).toBe("custom:mantis-meadow");
  expect(stepTrackId("custom:mantis-meadow", -1)).toBe("custom:honeycomb-havoc");
  expect(stepTrackId("custom:mantis-meadow", 1)).toBe("custom:firefly-hollow");
  expect(stepTrackId("custom:firefly-hollow", -1)).toBe("custom:mantis-meadow");
  expect(stepTrackId("custom:firefly-hollow", 1)).toBe("custom:insect-kingdom-dream");
  expect(stepTrackId("custom:insect-kingdom-dream", -1)).toBe("custom:firefly-hollow");
  expect(stepTrackId("custom:insect-kingdom-dream", 1)).toBe("custom:gearshift");
  expect(stepTrackId("custom:gearshift", -1)).toBe("custom:insect-kingdom-dream");
  expect(stepTrackId("custom:gearshift", 1)).toBe("custom:pendulum-panic");
  expect(stepTrackId("custom:pendulum-panic", -1)).toBe("custom:gearshift");
  expect(stepTrackId("custom:pendulum-panic", 1)).toBe("custom:piston-passage");
  expect(stepTrackId("custom:piston-passage", -1)).toBe("custom:pendulum-panic");
  expect(stepTrackId("custom:piston-passage", 1)).toBe("custom:against-the-clock");
  expect(stepTrackId("custom:against-the-clock", -1)).toBe("custom:piston-passage");
  expect(stepTrackId("custom:against-the-clock", 1)).toBe("custom:midnight-mechanism");
  expect(stepTrackId("custom:midnight-mechanism", -1)).toBe("custom:against-the-clock");
  expect(stepTrackId("custom:midnight-mechanism", 1)).toBe("custom:mainspring-mile");
  expect(stepTrackId("custom:mainspring-mile", -1)).toBe("custom:midnight-mechanism");
  expect(stepTrackId("custom:mainspring-mile", 1)).toBe("custom:clockwork-kingdom-dream");
  expect(stepTrackId("custom:clockwork-kingdom-dream", -1)).toBe("custom:mainspring-mile");
  expect(stepTrackId("custom:clockwork-kingdom-dream", 1)).toBe("custom:bogglegook");
  expect(stepTrackId("custom:bogglegook", -1)).toBe("custom:clockwork-kingdom-dream");
  expect(stepTrackId("custom:bogglegook", 1)).toBe("custom:countertop-chaos");
  expect(stepTrackId("custom:countertop-chaos", -1)).toBe("custom:bogglegook");
  expect(stepTrackId("custom:countertop-chaos", 1)).toBe("custom:blender-bend");
  expect(stepTrackId("custom:blender-bend", -1)).toBe("custom:countertop-chaos");
  expect(stepTrackId("custom:blender-bend", 1)).toBe("custom:sink-or-swim");
  expect(stepTrackId("custom:sink-or-swim", -1)).toBe("custom:blender-bend");
  expect(stepTrackId("custom:sink-or-swim", 1)).toBe("custom:toaster-takeoff");
  expect(stepTrackId("custom:toaster-takeoff", -1)).toBe("custom:sink-or-swim");
  expect(stepTrackId("custom:toaster-takeoff", 1)).toBe("custom:stovetop-sprint");
  expect(stepTrackId("custom:stovetop-sprint", -1)).toBe("custom:toaster-takeoff");
  expect(stepTrackId("custom:stovetop-sprint", 1)).toBe("custom:the-final-course");
  expect(stepTrackId("custom:the-final-course", -1)).toBe("custom:stovetop-sprint");
  expect(stepTrackId("custom:the-final-course", 1)).toBe("custom:kitchen-catastrophe-dream");
  expect(stepTrackId("custom:kitchen-catastrophe-dream", -1)).toBe("custom:the-final-course");
  expect(stepTrackId("custom:kitchen-catastrophe-dream", 1)).toBe("custom:circuit-breaker");
  expect(stepTrackId("custom:circuit-breaker", -1)).toBe("custom:kitchen-catastrophe-dream");
  expect(stepTrackId("custom:circuit-breaker", 1)).toBe("custom:memory-leak");
  expect(stepTrackId("custom:memory-leak", -1)).toBe("custom:circuit-breaker");
  expect(stepTrackId("custom:memory-leak", 1)).toBe("custom:firewall-frenzy");
  expect(stepTrackId("custom:firewall-frenzy", -1)).toBe("custom:memory-leak");
  expect(stepTrackId("custom:firewall-frenzy", 1)).toBe("custom:corrupted-sector");
  expect(stepTrackId("custom:corrupted-sector", -1)).toBe("custom:firewall-frenzy");
  expect(stepTrackId("custom:corrupted-sector", 1)).toBe("custom:fatal-exception");
  expect(stepTrackId("custom:fatal-exception", -1)).toBe("custom:corrupted-sector");
  expect(stepTrackId("custom:fatal-exception", 1)).toBe("custom:kernel-panic");
  expect(stepTrackId("custom:kernel-panic", -1)).toBe("custom:fatal-exception");
  expect(stepTrackId("custom:kernel-panic", 1)).toBe("custom:digital-dimension-dream");
  expect(stepTrackId("custom:digital-dimension-dream", -1)).toBe("custom:kernel-panic");
  expect(stepTrackId("custom:digital-dimension-dream", 1)).toBe("custom:pharaohs-freeway");
  expect(stepTrackId("custom:pharaohs-freeway", -1)).toBe("custom:digital-dimension-dream");
  expect(stepTrackId("custom:pharaohs-freeway", 1)).toBe("custom:scarab-sprint");
  expect(stepTrackId("custom:scarab-sprint", -1)).toBe("custom:pharaohs-freeway");
  expect(stepTrackId("custom:scarab-sprint", 1)).toBe("custom:pyramid-panic");
  expect(stepTrackId("custom:pyramid-panic", -1)).toBe("custom:scarab-sprint");
  expect(stepTrackId("custom:pyramid-panic", 1)).toBe("custom:curse-of-anubis");
  expect(stepTrackId("custom:curse-of-anubis", -1)).toBe("custom:pyramid-panic");
  expect(stepTrackId("custom:curse-of-anubis", 1)).toBe("custom:tomb-of-the-sun");
  expect(stepTrackId("custom:tomb-of-the-sun", -1)).toBe("custom:curse-of-anubis");
  expect(stepTrackId("custom:tomb-of-the-sun", 1)).toBe("custom:sphinx-sprint");
  expect(stepTrackId("custom:sphinx-sprint", -1)).toBe("custom:tomb-of-the-sun");
  expect(stepTrackId("custom:sphinx-sprint", 1)).toBe("custom:egyptian-empire-dream");
  expect(stepTrackId("custom:egyptian-empire-dream", -1)).toBe("custom:sphinx-sprint");
  expect(stepTrackId("custom:egyptian-empire-dream", 1)).toBe("custom:claim-jumper");
  expect(stepTrackId("custom:claim-jumper", -1)).toBe("custom:egyptian-empire-dream");
  expect(stepTrackId("custom:claim-jumper", 1)).toBe("custom:gilded-fault");
  expect(stepTrackId("custom:gilded-fault", -1)).toBe("custom:claim-jumper");
  expect(stepTrackId("custom:gilded-fault", 1)).toBe("custom:burrow-bend");
  expect(stepTrackId("custom:burrow-bend", -1)).toBe("custom:gilded-fault");
  expect(stepTrackId("custom:burrow-bend", 1)).toBe("custom:amethyst-drift");
  expect(stepTrackId("custom:amethyst-drift", -1)).toBe("custom:burrow-bend");
  expect(stepTrackId("custom:amethyst-drift", 1)).toBe("custom:powder-keg");
  expect(stepTrackId("custom:powder-keg", -1)).toBe("custom:amethyst-drift");
  expect(stepTrackId("custom:powder-keg", 1)).toBe("custom:the-long-drop");
  expect(stepTrackId("custom:the-long-drop", -1)).toBe("custom:powder-keg");
  expect(stepTrackId("custom:the-long-drop", 1)).toBe("custom:heart-of-the-mountain");
  expect(stepTrackId("custom:heart-of-the-mountain", -1)).toBe("custom:the-long-drop");
  expect(stepTrackId("custom:heart-of-the-mountain", 1)).toBe("custom:magical-mines-nightmare");
  expect(stepTrackId("custom:magical-mines-nightmare", -1)).toBe("custom:heart-of-the-mountain");
  expect(stepTrackId("custom:magical-mines-nightmare", 1)).toBe("custom:first-edition");
  expect(stepTrackId("custom:paperbound-seas-dream", 1)).toBe("custom:puddle-jumper");
  expect(stepTrackId("custom:thunderfoot-valley-nightmare", 1)).toBe("custom:last-departure");
  expect(stepTrackId("custom:midnight-switchyard-nightmare", 1)).toBe("custom:sound-check");
  expect(stepTrackId("custom:brass-crescendo-dream", 1)).toBe("custom:little-lanterns");
  expect(stepTrackId("custom:glowcap-hollow-nightmare", 1)).toBe("custom:first-take");
  expect(stepTrackId("custom:silver-screen-studios-dream", 1)).toBe("custom:first-light");
  expect(stepTrackId("custom:clockwork-observatory-nightmare", 1)).toBe("custom:coral-nursery");
  expect(stepTrackId("custom:pearlwater-reef-nightmare", 1)).toBe("custom:cardamom-lane");
  expect(stepTrackId("custom:saffron-bazaar-nightmare", 1)).toBe("custom:opening-parade");
  expect(stepTrackId("custom:windward-festival-nightmare", 1)).toBe("custom:biscuit-fire");
  expect(stepTrackId("custom:porcelain-court-nightmare", 1)).toBe("custom:carrier-wave");
  expect(stepTrackId("custom:aurora-relay-nightmare", 1)).toBe("triple-loop");
  expect(stepTrackId("triple-loop", -1)).toBe("custom:aurora-relay-nightmare");
  expect(stepTrackId("custom:my-level", 1)).toBe("triple-loop");
  expect(stepTrackId("custom:my-level", -1)).toBe(
    "custom:aurora-relay-nightmare",
  );
  expect(stepTrackId(undefined, 1)).toBe("triple-loop");
  expect(stepTrackId(undefined, -1)).toBe("custom:aurora-relay-nightmare");
});
it("rejects duplicate IDs, invalid medal thresholds and impossible arena budgets", () => {
  expect(validateTracks([...TRACKS, TRACKS[0]])).not.toEqual([]);
  expect(
    validateTracks([
      { ...TRACKS[1], medals: { gold: 70, silver: 20, bronze: 10 } },
    ]),
  ).not.toEqual([]);
  expect(validateTracks([{ ...TRACKS[4], feasibility: 121 }])).not.toEqual([]);
});
it("every track resolves a background template", () => {
  for (const t of [...TRACKS, ...officialTracks.slice(-4)]) {
    expect(t.backgroundTemplate, t.id).toBeDefined();
    expect(getBackgroundTemplate(t.backgroundTemplate).name).toBe(
      t.backgroundTemplate,
    );
  }
});
it("every official level preview is a dedicated screenshot", () => {
  for (const track of officialTracks) {
    const file = `public${track.thumbnail}`;
    expect(existsSync(file), `${track.id} thumbnail ${track.thumbnail} exists`).toBe(true);
    expect(track.thumbnail.endsWith(".png"), `${track.id} preview is a screenshot, not an illustration`).toBe(true);
    const bytes = readFileSync(file);
    expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(bytes.readUInt32BE(16), `${track.id} width`).toBeGreaterThanOrEqual(640);
    expect(bytes.readUInt32BE(20), `${track.id} height`).toBeGreaterThanOrEqual(360);
  }
});
