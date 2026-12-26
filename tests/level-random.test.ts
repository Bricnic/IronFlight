import { beforeAll, expect, it } from "vitest";
import { initPhysics } from "../src/simulation";
import { validateCustomLevel } from "../src/custom-level";
import {
  BLOCKING_ELIGIBLE,
  DIVERSITY_POOL,
  FLANK_MIN,
  GENERATOR_CLEARANCE,
  RANDOM_DEFAULTS,
  RANDOM_IDEAL_MIN,
  diversityUnrelatedProb,
  generateRandomLevel,
  nextAvailableName,
  type RandomLevelParams,
} from "../src/level-random";
import { driveGeneratedLevelToCompletion } from "./level-random-drive";

beforeAll(initPhysics);

const defaults = (): RandomLevelParams => ({
  checkpoints: RANDOM_DEFAULTS.checkpoints,
  lethals: RANDOM_DEFAULTS.lethals,
  decor: RANDOM_DEFAULTS.decor,
  blockingPercent: RANDOM_DEFAULTS.blockingPercent,
  diversity: RANDOM_DEFAULTS.diversity,
  theme: RANDOM_DEFAULTS.theme,
  width: RANDOM_DEFAULTS.width,
  length: RANDOM_DEFAULTS.length,
  name: RANDOM_DEFAULTS.name,
});

function pathOf(level: ReturnType<typeof generateRandomLevel>) {
  return [
    { x: level.spawn.x, z: level.spawn.z },
    ...level.checkpoints.map((c) => ({ x: c.x, z: c.z })),
  ];
}

function distToPath(p: { x: number; z: number }, path: { x: number; z: number }[]) {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq
      ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / lenSq))
      : 0;
    best = Math.min(best, Math.hypot(p.x - (a.x + dx * t), p.z - (a.z + dz * t)));
  }
  return best;
}

it("generates a valid race with the requested counts at defaults", () => {
  const level = generateRandomLevel(defaults(), 1);
  expect(() => validateCustomLevel(level)).not.toThrow();
  expect(level.mode).toBe("race");
  expect(level.name).toBe("New-Level-001");
  expect(level.checkpoints).toHaveLength(3);
  expect(level.checkpoints.at(-1)!.name).toBe("Finish");
  expect(level.prefabs).toHaveLength(20);
  expect(level.medals.gold).toBeGreaterThan(0);
  expect(level.medals.silver).toBeGreaterThan(level.medals.gold);
  expect(level.medals.bronze).toBeGreaterThan(level.medals.silver);
  expect(level.limit).toBeDefined();
  expect(level.medals.bronze).toBeLessThanOrEqual(level.limit!);
  const ground = level.solids.find((s) => s.id === "ground")!;
  expect(ground.w).toBe(400);
  expect(ground.d).toBe(400);
});

it("uses each theme's own background and prefab pools", () => {
  const expectations: Record<
    string,
    { bg: string; lethal: string[]; decor: string[] }
  > = {
    toys: {
      bg: "pastoral-hills",
      lethal: [
        "book",
        "teeth",
        "computer",
        "flippers",
        "donut",
        "raptor",
        "pterosaur",
        "spinosaurus",
        "ember-wyvern",
      ],
      decor: ["lamp", "speed-tube", "sign", "trash", "barrel", "skull", "pumpkin", "snowball"],
    },
    christmas: {
      bg: "christmas-village",
      lethal: [
        "christmas-nutcracker",
        "christmas-ice-vice",
        "christmas-toy-chomper",
        "christmas-yeti-jaws",
        "christmas-ornament-slammer",
        "christmas-sleigh-crusher",
        "christmas-icicle-shears",
        "christmas-tinsel-snapper",
      ],
      decor: [
        "christmas-tree",
        "christmas-light-arch",
        "christmas-market-stall",
        "christmas-lantern",
        "christmas-gift-wall",
        "christmas-reindeer",
        "christmas-ornament",
        "christmas-snow-boulder",
        "christmas-cracker-barrel",
        "christmas-gift-crate",
        "christmas-cocoa-cart",
      ],
    },
    ice: {
      bg: "alpine-peaks",
      lethal: [
        "christmas-ice-vice",
        "christmas-yeti-jaws",
        "christmas-icicle-shears",
        "christmas-tinsel-snapper",
      ],
      decor: [
        "christmas-lantern",
        "christmas-reindeer",
        "snowman",
        "christmas-snow-boulder",
      ],
    },
    carnival: {
      bg: "fairground-park",
      lethal: ["hammer", "dragon", "ghost"],
      decor: [
        "carousel",
        "bumper-arena",
        "loop",
        "lamp",
        "trampoline",
        "hot-air-balloon",
      ],
    },
    dungeon: {
      bg: "cavern-dark",
      lethal: ["hands", "scissors", "clippers", "cup", "clip", "robot", "lime-chomper"],
      decor: ["cage", "candle", "jail-cell", "flagpole", "gravestone", "skull"],
    },
    caves: {
      bg: "mystic-cave",
      lethal: ["cave-caterpillar", "cave-moth"],
      decor: ["glow-mushroom", "cave-bat", "cave-fairy", "firefly"],
    },
    space: {
      bg: "moon-surface",
      lethal: ["meteor", "alien", "asteroid"],
      decor: [
        "station-pillar",
        "solar-panel",
        "satellite-dish",
        "moon-rock",
        "station-tower",
        "habitat-dome",
        "supply-crate",
        "oxygen-tank",
      ],
    },
    temple: {
      bg: "lost-temple",
      lethal: ["boulder"],
      decor: [
        "temple-pillar",
        "jungle-arch",
        "ruin-wall",
        "idol-head",
        "vine-gate",
        "sun-disc",
        "torch-post",
        "idol-totem",
        "sign",
        "barrel",
      ],
    },
    west: {
      bg: "wild-west",
      lethal: ["boulder"],
      decor: [
        "canyon-arch",
        "mine-shaft",
        "water-tower",
        "saloon-facade",
        "gold-cart",
        "windmill-pump",
        "tnt-crate",
        "wanted-sign",
        "sign",
        "barrel",
      ],
    },
    bay: {
      bg: "buccaneer-bay",
      lethal: ["cannon", "kraken-tentacle"],
      decor: [
        "palm-tree",
        "pirate-mast",
        "treasure-chest",
        "ship-hull",
        "dock-crane",
        "skull-rock",
        "powder-keg",
        "ball-stack",
        "sign",
        "barrel",
      ],
    },
    cloud: {
      bg: "cloud-kingdom",
      lethal: ["storm-cloud"],
      decor: [
        "cloud-puff",
        "rainbow-arch",
        "floating-rock",
        "island-keel",
        "sky-lantern",
        "zephyr-flag",
        "kite",
        "wind-chime",
        "sign",
        "barrel",
      ],
    },
    medieval: {
      bg: "medieval-kingdom",
      lethal: ["catapult", "dragon"],
      decor: [
        "castle-wall",
        "castle-gate",
        "guard-tower",
        "drawbridge",
        "banner-pole",
        "village-hut",
        "quintain",
        "hay-bale",
        "sign",
        "barrel",
      ],
    },
    neon: {
      bg: "neon-city",
      lethal: ["laser-grid"],
      decor: [
        "neon-pylon",
        "holo-billboard",
        "rooftop-vent",
        "sky-bridge",
        "traffic-signal",
        "synth-sun",
        "holo-sign",
        "parking-meter",
        "sign",
        "barrel",
      ],
    },
    sakura: {
      bg: "sakura-springs",
      lethal: ["leaping-koi", "hanabi-mortar", "torii-slammer", "petal-gust"],
      decor: [
        "sakura-tree",
        "torii-gate",
        "stone-lantern",
        "koi-pond",
        "bamboo-cluster",
        "paper-lantern",
        "koi-nobori",
        "sign",
        "barrel",
      ],
    },
    farm: {
      bg: "farm-frenzy",
      lethal: ["windmill-sweeper", "combine-harvester", "pitchfork-slammer", "farm-tractor"],
      decor: [
        "red-barn",
        "corn-row",
        "farm-fence",
        "water-tower",
        "scarecrow",
        "hay-bale",
        "corn-stalk",
        "milk-churn",
        "sign",
        "barrel",
      ],
    },
    underwater: {
      bg: "underwater-kingdom",
      lethal: ["clam-snapper", "eel-arc", "bubble-geyser"],
      decor: [
        "coral-formation",
        "shipwreck-hull",
        "biolum-plant",
        "sunken-column",
        "glass-tunnel",
        "pearl-orb",
        "kelp-bundle",
        "sign",
        "barrel",
      ],
    },
    insect: {
      bg: "insect-kingdom",
      lethal: ["flytrap-snapper", "frog-gulp", "centipede-patrol"],
      decor: [
        "grass-blade",
        "honeycomb-wall",
        "flower-stalk",
        "twig-fence",
        "lily-pad",
        "dew-drop",
        "pollen-puff",
        "sign",
        "barrel",
      ],
    },
    clockwork: {
      bg: "clockwork-kingdom",
      lethal: ["pendulum-swinger", "clockhand-sweeper", "spring-launcher"],
      decor: [
        "brass-gear",
        "pendulum-frame",
        "piston-bank",
        "clock-face",
        "copper-pipe",
        "loose-cog",
        "mainspring-coil",
        "sign",
        "barrel",
      ],
    },
    kitchen: {
      bg: "kitchen-catastrophe",
      lethal: ["rolling-pin", "mixer-blade", "toaster-launcher"],
      decor: [
        "boiling-pot",
        "waffle-iron",
        "meatball",
        "cereal-box",
        "soup-spoon",
        "cookie-crumb",
        "sugar-cube",
        "sign",
        "barrel",
      ],
    },
    digital: {
      bg: "digital-dimension",
      lethal: ["firewall-gate", "antivirus-sweeper", "glitch-mortar"],
      decor: [
        "server-rack",
        "capacitor-bank",
        "chip-pylon",
        "fiber-coil",
        "pixel-obelisk",
        "data-chip",
        "pixel-cube",
        "sign",
        "barrel",
      ],
    },
    paper: {"bg":"paperbound-seas","lethal":["book-press","compass-cutter"],"decor":["brass-spool","paper-house","blotter"]},
    thunderfoot: {"bg":"thunderfoot-valley","lethal":["falling-basalt","club-tail"],"decor":["tree-fern","fossil-arch","cycad","split-log","seed-pod"]},
    orchestra: {"bg":"brass-crescendo","lethal":["clash-cymbals","baton-sweep"],"decor":["organ-pipes","concert-horn","snare-drum","score-stand"]},
    glowcap: {"bg":"glowcap-hollow","lethal":["snap-bloom","spore-puff"],"decor":["lantern-cap","dew-lantern","puffball","curl-fern"]},
    cinema: {"bg":"silver-screen-studios","lethal":["slate-trap","camera-dolly"],"decor":["marquee-set","klieg-light","prop-crate","film-can"]},
    orrery: {"bg":"clockwork-observatory","lethal":["eclipse-saw","comet-hammer"],"decor":["star-dome","sundial","lens-case","gear-stack"]},
    reef: {"bg":"pearlwater-reef","lethal":["clam-bite","urchin-wheel"],"decor":["coral-spire","conch-tower","pearl-pot","shell-basket"]},
    souk: {"bg":"saffron-bazaar","lethal":["saber-disc","pestle-press"],"decor":["silk-kiosk","minaret","spice-jar","date-box"]},
    kite: {"bg":"windward-festival","lethal":["pinwheel-cutter","drum-beater"],"decor":["kite-tower","festival-pole","paper-lantern","reel-box"]},
    kiln: {"bg":"porcelain-court","lethal":["shard-blade","kiln-pounder"],"decor":["tea-pagoda","willow-vase","tea-cup","plate-stack"]},
    polar: {"bg":"aurora-relay","lethal":["plasma-rotor","ice-drill"],"decor":["relay-dish","aurora-beacon","battery-cell","relay-pack"]},
    switchyard: {"bg":"midnight-switchyard","lethal":["mail-crane","semaphore"],"decor":["rail-water-tower","luggage-cart","vent-cover"]},
    mines: {
      bg:"magical-mines",
      lethal:["nitro-barrel","boulder"],
      decor:["mine-rubble","warning-sign","skull","mine-torch","ore-cluster"],
    },
    egypt: {
      bg: "egyptian-empire",
      lethal: ["sandstone-crusher", "anubis-sweeper", "scarab-mortar"],
      decor: [
        "sandstone-column",
        "sun-obelisk",
        "pharaoh-statue",
        "desert-palm",
        "sarcophagus",
        "canopic-jar",
        "scarab-idol",
        "sign",
        "barrel",
      ],
    },
  };
  for (const [theme, want] of Object.entries(expectations)) {
    const level = generateRandomLevel(
      { ...defaults(), theme: theme as RandomLevelParams["theme"], name: `Theme ${theme}` },
      7,
    );
    expect(level.backgroundTemplate).toBe(want.bg);
    for (const p of level.prefabs) {
      const pool = p.id.startsWith("lethal-") ? want.lethal : want.decor;
      expect(pool, `${theme}:${p.id} kind ${p.kind}`).toContain(p.kind);
    }
    // Round-robin covers small lethal pools fully.
    if (want.lethal.length <= 5)
      for (const kind of want.lethal)
        expect(
          level.prefabs.some((p) => p.kind === kind),
          `${theme} lethal ${kind}`,
        ).toBe(true);
  }
  const random = generateRandomLevel({ ...defaults(), name: "Theme random" }, 9);
  expect([
    "pastoral-hills",
    "christmas-village",
    "alpine-peaks",
    "fairground-park",
    "cavern-dark",
    "mystic-cave",
    "moon-surface",
    "lost-temple",
    "wild-west",
    "buccaneer-bay",
    "cloud-kingdom",
    "medieval-kingdom",
    "neon-city",
    "sakura-springs",
    "farm-frenzy",
    "underwater-kingdom",
    "insect-kingdom",
    "clockwork-kingdom",
    "kitchen-catastrophe",
    "digital-dimension",
    "egyptian-empire",
    "paperbound-seas",
    "thunderfoot-valley",
    "brass-crescendo",
    "glowcap-hollow",
    "silver-screen-studios",
    "clockwork-observatory",
    "pearlwater-reef",
    "saffron-bazaar",
    "windward-festival",
    "porcelain-court",
    "aurora-relay",
    "midnight-switchyard",
    "magical-mines",
  ]).toContain(random.backgroundTemplate);
});

it("builds magnetile tile roads for toys and asphalt for everyone else", () => {
  const toys = generateRandomLevel({ ...defaults(), theme: "toys", name: "Road toys" }, 11);
  const tiles = toys.solids.filter((s) => s.kind === "tile");
  expect(tiles.length, "segmented magnetile chunks").toBeGreaterThan(3);
  expect(toys.solids.some((s) => s.kind === "road"), "no asphalt").toBe(false);
  const palette = new Set([0xff3b5c, 0x2b7de2, 0x2fd35f, 0xf2c200, 0xff8a1e, 0x9a5fe0]);
  for (const t of tiles) expect(palette, t.id).toContain(t.color);
  expect(new Set(tiles.map((t) => t.color)).size, "color variety").toBeGreaterThan(2);
  // Elevated floating deck: tiles at height, lips, supports, deck spawn/gates.
  for (const t of tiles) expect(t.y, `${t.id} height`).toBeGreaterThanOrEqual(8);
  expect(tiles[0].w, "wide deck").toBe(48);
  expect(toys.solids.filter((s) => s.kind === "barrier").length, "edge lips").toBe(6);
  expect(
    toys.solids.filter((s) => s.kind === "support").length,
    "support pillars",
  ).toBeGreaterThanOrEqual(3);
  expect(toys.spawn.y, "deck spawn").toBeGreaterThan(9);
  for (const c of toys.checkpoints) expect(c.y, "deck gate").toBe(8);
  const dungeon = generateRandomLevel({ ...defaults(), theme: "dungeon", name: "Road dungeon" }, 11);
  expect(dungeon.solids.some((s) => s.kind === "tile"), "no tiles").toBe(false);
  expect(dungeon.solids.filter((s) => s.kind === "road")).toHaveLength(3);
});

it("runs space levels at half gravity like the collection", () => {
  const level = generateRandomLevel({ ...defaults(), theme: "space", name: "Gravity space" }, 4);
  expect(level.gravityScale).toBe(0.5);
  const caves = generateRandomLevel({ ...defaults(), theme: "caves", name: "Gravity caves" }, 4);
  expect(caves.gravityScale).toBeUndefined();
});

it("keeps every flanked prefab at its clearance from the path", () => {
  for (const theme of ["toys", "christmas", "ice", "carnival", "dungeon", "caves", "space", "temple", "west", "bay", "cloud", "medieval", "neon", "sakura", "farm", "underwater", "insect", "clockwork", "kitchen", "digital", "egypt", "mines", "paper", "thunderfoot", "orchestra", "glowcap", "cinema", "orrery", "reef", "souk", "kite", "kiln", "polar", "switchyard"] as const) {
    const level = generateRandomLevel(
      { ...defaults(), theme, lethals: 12, decor: 12, name: `Clear ${theme}` },
      3,
    );
    const path = pathOf(level);
    for (const p of level.prefabs) {
      const need = GENERATOR_CLEARANCE[p.kind];
      if (need === undefined || p.kind === "ghost") continue;
      const dist = distToPath(p, path);
      if (dist < 8) {
        expect(
          BLOCKING_ELIGIBLE[theme],
          `${theme}:${p.id} blocking kind ${p.kind}`,
        ).toContain(p.kind);
        continue;
      }
      const floor = p.id.startsWith("lethal-")
        ? Math.max(need, FLANK_MIN) - 0.5
        : need - 0.5;
      expect(dist, `${theme}:${p.id} (${p.kind}) clearance`).toBeGreaterThanOrEqual(
        floor,
      );
    }
  }
});

it("blocks the path with the requested percentage of lethals", () => {
  // Fixed theme: "random" can roll the flanking-only temple pool (0 blocking).
  for (const [pct, seeds] of [[0, [1]], [40, [1, 2]], [100, [1]]] as const) {
    for (const seed of seeds) {
      const lethals = 10;
      const level = generateRandomLevel(
        { ...defaults(), theme: "dungeon", blockingPercent: pct, lethals, name: `Block ${pct}-${seed}` },
        seed,
      );
      const path = pathOf(level);
      const blocking = level.prefabs.filter(
        (p) =>
          p.kind in GENERATOR_CLEARANCE &&
          p.kind !== "ghost" &&
          distToPath(p, path) < 8,
      );
      expect(blocking, `${pct}% seed ${seed}`).toHaveLength(
        Math.round((lethals * pct) / 100),
      );
    }
  }
});

it("rejects bad parameters and too-short courses", () => {
  expect(() => generateRandomLevel({ ...defaults(), checkpoints: 0 }, 1)).toThrow();
  expect(() => generateRandomLevel({ ...defaults(), width: 100 }, 1)).toThrow();
  expect(() =>
    generateRandomLevel(
      { ...defaults(), checkpoints: 1, width: 150, length: 150 },
      1,
    ),
  ).toThrow(/too short/);
  expect(() =>
    generateRandomLevel({ ...defaults(), lethals: 100, blockingPercent: 100 }, 1),
  ).toThrow(/Too many blocking traps/);
});

it("allocates the next free numbered name", () => {
  expect(nextAvailableName("New-Level-001", [], [])).toBe("New-Level-001");
  expect(nextAvailableName("New-Level-001", ["New-Level-001"], [])).toBe("New-Level-002");
  expect(
    nextAvailableName("New-Level-009", ["New-Level-009"], []),
  ).toBe("New-Level-010");
  expect(nextAvailableName("Arena", ["Arena"], [])).toBe("Arena-002");
  expect(nextAvailableName("Arena", ["Arena", "Arena-002"], [])).toBe("Arena-003");
  expect(nextAvailableName("Dungeon", [], ["custom:dungeon"])).toBe("Dungeon-002");
});

it("needs at least 30 seconds on the ideal line like the import gate", () => {
  for (const seed of [1, 2, 3]) {
    const level = generateRandomLevel({ ...defaults(), name: `Ideal ${seed}` }, seed);
    const path = pathOf(level);
    let poly = 0;
    for (let i = 1; i < path.length; i++)
      poly += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    const ideal = poly / 12.7;
    expect(ideal, `seed ${seed}`).toBeGreaterThanOrEqual(RANDOM_IDEAL_MIN);
    expect(ideal, "gold achievable").toBeLessThanOrEqual(level.medals.gold);
  }
});

it("beats generated levels back to back across every theme", () => {
  const themes = ["toys", "christmas", "ice", "carnival", "dungeon", "caves", "space", "temple", "west", "bay", "cloud", "medieval", "neon", "sakura", "farm", "underwater", "insect", "clockwork", "kitchen", "digital", "egypt", "mines", "paper", "thunderfoot", "switchyard", "random", "orchestra", "glowcap", "cinema", "orrery", "reef", "souk", "kite", "kiln", "polar"] as const;
  themes.forEach((theme, i) => {
    const level = generateRandomLevel(
      { ...defaults(), theme, name: `Streak ${theme}` },
      i + 1,
    );
    const elapsed = driveGeneratedLevelToCompletion(level);
    expect(elapsed, `${theme} within limit`).toBeLessThan(level.limit!);
  });
}, 420000);

it("beats the 0% and 100% blocking extremes", () => {
  const open = generateRandomLevel(
    { ...defaults(), theme: "dungeon", blockingPercent: 0, name: "Streak open" },
    21,
  );
  expect(driveGeneratedLevelToCompletion(open)).toBeLessThan(open.limit!);
  const gauntlet = generateRandomLevel(
    { ...defaults(), theme: "toys", blockingPercent: 100, name: "Streak gauntlet" },
    22,
  );
  expect(driveGeneratedLevelToCompletion(gauntlet)).toBeLessThan(gauntlet.limit!);
}, 120000);

it("maps diversity 1/5/10 to 0%/50%/100% off-theme draws", () => {
  expect(diversityUnrelatedProb(1)).toBe(0);
  expect(diversityUnrelatedProb(5)).toBe(0.5);
  expect(diversityUnrelatedProb(10)).toBe(1);
  expect(DIVERSITY_POOL.length).toBeGreaterThan(50);
  expect(DIVERSITY_POOL).not.toContain("checkpoint");
  expect(DIVERSITY_POOL).not.toContain("train");
  expect(RANDOM_DEFAULTS.diversity).toBe(1);
});

it("draws theme pools at diversity 1 and the full list at 10", () => {
  const dungeonPool = new Set([
    "hands", "scissors", "clippers", "cup", "clip", "robot", "lime-chomper",
    "cage", "candle", "jail-cell", "flagpole", "gravestone", "skull",
  ]);
  const themed = generateRandomLevel(
    { ...defaults(), theme: "dungeon", diversity: 1, name: "Diverse one" },
    7,
  );
  for (const p of themed.prefabs)
    expect(dungeonPool.has(p.kind), p.kind).toBe(true);
  const wild = generateRandomLevel(
    { ...defaults(), theme: "dungeon", diversity: 10, name: "Diverse ten" },
    7,
  );
  expect(wild.prefabs.some((p) => !dungeonPool.has(p.kind))).toBe(true);
  expect(wild.prefabs.some((p) => p.kind === "checkpoint")).toBe(false);
});

it("rejects out-of-range diversity", () => {
  for (const diversity of [0, 11, 2.5]) {
    expect(() =>
      generateRandomLevel({ ...defaults(), diversity, name: "Bad div" }, 1),
    ).toThrow(/Diversity must be an integer from 1 to 10/);
  }
});
