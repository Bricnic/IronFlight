import { beforeAll, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { BestTimes } from "../src/best-times";
import { GoldStars } from "../src/gold-stars";
import { registerCustomTrack } from "../src/custom-level";
import { getTrack, TRACKS } from "../src/tracks";
import {
  officialFileTracks,
  officialTracks,
  stepUnlockedTrackId,
} from "../src/official-levels";
import {
  LEVEL_COLLECTIONS,
  collectionForTrack,
  collectionOrderIds,
} from "../src/level-collections";
import {
  UNLOCK_BASE,
  UnlockSeen,
  goldCount,
  hasGold,
  hasPlayed,
  isDreamUnlocked,
  starProgress,
  unlockedCount,
  unlockedIds,
} from "../src/level-unlocks";
import type { LevelCollection } from "../src/level-collections";

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

beforeAll(() => {
  for (const track of officialFileTracks) registerCustomTrack(track);
});

function goldRun(trackId: string) {
  const medals = getTrack(trackId).medals;
  return {
    trackId,
    variant: trackId === "triple-loop" ? "easy" : "default",
    status: "completed" as const,
    elapsed: medals.gold,
    splits: [] as number[],
  };
}

it("covers all 260 official levels in 36 collections with no duplicates", () => {
  expect(LEVEL_COLLECTIONS).toHaveLength(36);
  expect(LEVEL_COLLECTIONS.map((c) => c.name)).toEqual([
    "Sweet Celebrations",
    "Winter Wonderland",
    "Spooky Places",
    "Toybox Adventures",
    "Stunt Parks",
    "Industrial Mayhem",
    "Outdoor Adventures",
    "Space",
    "Hot Cauldron",
    "Lost Temple Expedition",
    "Wild West Frontier",
    "Buccaneer Bay",
    "Cloud Kingdom",
    "Medieval Kingdom",
    "Neon City",
    "Sakura Springs",
    "Farm Frenzy",
    "Underwater Kingdom",
    "Insect Kingdom",
    "Clockwork Kingdom",
    "Kitchen Catastrophe",
    "Digital Dimension",
    "Egyptian Empire",
    "Magical Mines",
    "Paperbound Seas",
    "Thunderfoot Valley",
    "Midnight Switchyard",
    "Brass Crescendo",
    "Glowcap Hollow",
    "Silver Screen Studios",
    "Clockwork Observatory",
    "Pearlwater Reef",
    "Saffron Bazaar",
    "Windward Festival",
    "Porcelain Court",
    "Aurora Relay",
  ]);
  const ids = collectionOrderIds();
  expect(ids).toHaveLength(260);
  expect(new Set(ids).size).toBe(260);
  expect(new Set(ids)).toEqual(new Set(officialTracks.map((t) => t.id)));
  for (const track of officialTracks)
    expect(collectionForTrack(track.id)?.trackIds).toContain(track.id);
});

it("ships one artwork file per collection", () => {
  for (const c of LEVEL_COLLECTIONS) {
    expect(c.art.startsWith("/collections/")).toBe(true);
    expect(existsSync(`public${c.art}`), c.id).toBe(true);
  }
});

it("stores every official file level in a collection subfolder", () => {
  expect(officialFileTracks).toHaveLength(officialTracks.length - TRACKS.length);
  for (const track of officialFileTracks) {
    expect(track.sourceFile?.startsWith("levels/official/")).toBe(true);
    const rel = track.sourceFile!.slice("levels/official/".length);
    expect(rel.includes("/"), `${track.id} lives in a subfolder`).toBe(true);
    expect(existsSync(track.sourceFile!)).toBe(true);
  }
});

it("unlocks the first two tracks per collection on a fresh save", () => {
  const scores = new BestTimes(memoryStorage());
  for (const c of LEVEL_COLLECTIONS) {
    expect(unlockedCount(c, scores)).toBe(Math.min(2, c.trackIds.length));
    expect(unlockedIds(c, scores)).toEqual(c.trackIds.slice(0, 2));
    expect(goldCount(c, scores)).toBe(0);
  }
  expect(UNLOCK_BASE).toBe(2);
});

it("unlocks one more track per gold medal in that collection only", () => {
  const scores = new BestTimes(memoryStorage());
  const sweet = LEVEL_COLLECTIONS[0];
  const winter = LEVEL_COLLECTIONS[1];
  scores.record(goldRun(sweet.trackIds[0]) as never);
  expect(hasGold(sweet.trackIds[0], scores)).toBe(true);
  expect(hasPlayed(sweet.trackIds[0], scores)).toBe(true);
  expect(unlockedCount(sweet, scores)).toBe(3);
  expect(unlockedIds(sweet, scores)).toEqual(sweet.trackIds.slice(0, 3));
  // Other collections are unaffected.
  expect(unlockedCount(winter, scores)).toBe(2);
  // Re-earning gold on the same track unlocks nothing new.
  scores.record({ ...goldRun(sweet.trackIds[0]), elapsed: getTrack(sweet.trackIds[0]).medals.gold - 1 } as never);
  expect(unlockedCount(sweet, scores)).toBe(3);
  // Gold on every track unlocks the whole collection, capped at its size.
  for (const id of sweet.trackIds) scores.record(goldRun(id) as never);
  expect(unlockedCount(sweet, scores)).toBe(sweet.trackIds.length);
});

it("counts triple-loop gold across its easy/medium/hard variants", () => {
  const scores = new BestTimes(memoryStorage());
  const stunt = LEVEL_COLLECTIONS.find((c) => c.id === "stunt-parks")!;
  expect(stunt.trackIds[0]).toBe("triple-loop");
  scores.record({
    trackId: "triple-loop",
    variant: "hard",
    status: "completed",
    elapsed: getTrack("triple-loop").medals.gold,
    splits: [],
  } as never);
  expect(hasGold("triple-loop", scores)).toBe(true);
  expect(unlockedCount(stunt, scores)).toBe(3);
});

it("tracks gold-star progress per collection", () => {
  const stars = new GoldStars(memoryStorage());
  const outdoor = LEVEL_COLLECTIONS.find((c) => c.id === "outdoor-adventures")!;
  const empty = starProgress(outdoor, stars);
  expect(empty.lit).toBe(0);
  expect(empty.total).toBeGreaterThan(0);
  const first = outdoor.trackIds[0];
  const def = getTrack(first).goldStars![0];
  stars.collect(first, def.id, { x: def.x, y: def.y, z: def.z });
  const after = starProgress(outdoor, stars);
  expect(after.lit).toBe(1);
  expect(after.total).toBe(empty.total);
});

it("locks the dream level until every other course has gold and stars", () => {
  const scores = new BestTimes(memoryStorage());
  const starBank = new GoldStars(memoryStorage());
  const dreamy: LevelCollection = {
    id: "toybox-adventures",
    name: "Toybox",
    theme: "",
    art: "",
    trackIds: ["custom:block-party", "custom:toybox-road", "custom:tabletop-brawl"],
    dream: "custom:tabletop-brawl",
  };
  const others = ["custom:block-party", "custom:toybox-road"];
  expect(isDreamUnlocked(dreamy, scores, starBank)).toBe(false);
  expect(unlockedIds(dreamy, scores, starBank)).not.toContain(
    "custom:tabletop-brawl",
  );
  // Golds alone still lock it: the stars are missing.
  for (const id of others) scores.record(goldRun(id) as never);
  expect(unlockedCount(dreamy, scores)).toBe(3);
  expect(isDreamUnlocked(dreamy, scores, starBank)).toBe(false);
  expect(unlockedIds(dreamy, scores, starBank)).not.toContain(
    "custom:tabletop-brawl",
  );
  // Banking every other star opens the dream.
  for (const id of others) {
    const def = getTrack(id).goldStars![0];
    starBank.collect(id, def.id, { x: def.x, y: def.y, z: def.z });
  }
  expect(isDreamUnlocked(dreamy, scores, starBank)).toBe(true);
  expect(unlockedIds(dreamy, scores, starBank)).toContain(
    "custom:tabletop-brawl",
  );
  // Collections without a dream level are unaffected.
  const plain: LevelCollection = { ...dreamy, dream: undefined };
  expect(isDreamUnlocked(plain, scores, starBank)).toBe(true);
});

it("pins every declared dream level last in its collection", () => {
  for (const c of LEVEL_COLLECTIONS) {
    if (!c.dream) continue;
    expect(c.trackIds.at(-1)).toBe(c.dream);
    expect(getTrack(c.dream).name).toBe(`${c.name} ${c.dream.endsWith("-nightmare")?"Nightmare":"Dream"}`);
  }
});

it("remembers which unlock animations have fully played", () => {
  const storage = memoryStorage();
  const seen = new UnlockSeen(storage);
  expect(seen.has("custom:dungeon")).toBe(false);
  seen.mark("custom:dungeon");
  expect(seen.has("custom:dungeon")).toBe(true);
  // Survives a reload through storage.
  expect(new UnlockSeen(storage).has("custom:dungeon")).toBe(true);
});

it("resets completions, medals, stars and unlocks across every collection and lane", () => {
  const storage = memoryStorage();
  const scores = new BestTimes(storage);
  const bank = new GoldStars(storage);
  const seen = new UnlockSeen(storage);
  for (const id of collectionOrderIds()) {
    scores.record(goldRun(id) as never);
    for (const star of getTrack(id).goldStars ?? []) bank.collect(id, star.id, star);
    seen.mark(id);
  }
  for (const variant of ["medium", "hard"])
    scores.record({ ...goldRun("triple-loop"), variant } as never);

  scores.reset();
  bank.reset();
  seen.reset();
  for (const state of [
    { scores, bank, seen },
    { scores: new BestTimes(storage), bank: new GoldStars(storage), seen: new UnlockSeen(storage) },
  ]) {
    for (const collection of LEVEL_COLLECTIONS) {
      expect(unlockedIds(collection, state.scores, state.bank)).toEqual(
        collection.trackIds.slice(0, UNLOCK_BASE).filter((id) => id !== collection.dream),
      );
      for (const id of collection.trackIds) {
        expect(hasPlayed(id, state.scores)).toBe(false);
        expect(state.bank.stars(id)).toEqual([]);
        expect(state.seen.has(id)).toBe(false);
      }
    }
  }
});

it("steps through unlocked levels only, with wraparound", () => {
  const scores = new BestTimes(memoryStorage());
  const unlocked = new Set(
    LEVEL_COLLECTIONS.flatMap((c) => unlockedIds(c, scores)),
  );
  // Fresh save: the first two levels in each collection are unlocked.
  expect(unlocked.size).toBe(LEVEL_COLLECTIONS.length * UNLOCK_BASE);
  // Locked tracks are skipped: dungeon (spooky #1, unlocked) next-unlocked
  // is haunted-hollow (spooky #2), not spider-hollow (spooky #3, locked).
  expect(stepUnlockedTrackId("custom:dungeon", 1, unlocked)).toBe(
    "haunted-hollow",
  );
  // Collection order: exhausting Sweet Celebrations crosses into Winter
  // Wonderland, the next collection.
  expect(
    stepUnlockedTrackId("custom:birthday-table-loop", 1, unlocked),
  ).toBe("custom:tinsel-town");
  expect(
    stepUnlockedTrackId("custom:tinsel-town", -1, unlocked),
  ).toBe("custom:birthday-table-loop");
  // Collection order: exhausting Outdoor Adventures crosses into Space.
  expect(stepUnlockedTrackId("sky-slide", 1, unlocked)).toBe(
    "custom:airlock-approach",
  );
  // Collection order: exhausting Space crosses into Hot Cauldron.
  expect(stepUnlockedTrackId("custom:station-ring", 1, unlocked)).toBe(
    "custom:hot-heels",
  );
  // Collection order: exhausting Hot Cauldron crosses into Lost Temple.
  expect(stepUnlockedTrackId("custom:peak-danger", 1, unlocked)).toBe(
    "custom:jungle-gate-run",
  );
  // Collection order: exhausting Lost Temple crosses into Wild West.
  expect(stepUnlockedTrackId("custom:boulder-alley", 1, unlocked)).toBe(
    "custom:canyon-dust-run",
  );
  // Collection order: exhausting Wild West crosses into Buccaneer Bay.
  expect(stepUnlockedTrackId("custom:gold-mine-gauntlet", 1, unlocked)).toBe(
    "custom:palm-shore-sprint",
  );
  // Collection order: exhausting Buccaneer Bay crosses into Cloud Kingdom.
  expect(stepUnlockedTrackId("custom:cannon-cove", 1, unlocked)).toBe(
    "custom:cirrus-sprint",
  );
  // Collection order: exhausting Cloud Kingdom crosses into Medieval Kingdom.
  expect(stepUnlockedTrackId("custom:rainbow-span", 1, unlocked)).toBe(
    "custom:castle-gate-sprint",
  );
  // Collection order: exhausting Medieval Kingdom crosses into Neon City.
  expect(stepUnlockedTrackId("custom:catapult-field", 1, unlocked)).toBe(
    "custom:synthwave-strip",
  );
  // Collection order: exhausting Neon City crosses into Sakura Springs.
  expect(stepUnlockedTrackId("custom:laser-grid-lockdown", 1, unlocked)).toBe(
    "custom:blossom-boulevard",
  );
  // Collection order: exhausting Sakura Springs crosses into Farm Frenzy.
  expect(stepUnlockedTrackId("custom:torii-turnpike", 1, unlocked)).toBe(
    "custom:barnyard-dash",
  );
  // Collection order: exhausting Farm Frenzy crosses into Underwater Kingdom.
  expect(stepUnlockedTrackId("custom:corn-maze-chase", 1, unlocked)).toBe(
    "custom:coral-causeway",
  );
  // Collection order: exhausting Underwater Kingdom crosses into Insect Kingdom.
  expect(stepUnlockedTrackId("custom:electric-eel-alley", 1, unlocked)).toBe(
    "custom:backyard-blitz",
  );
  // Collection order: exhausting Insect Kingdom crosses into Clockwork Kingdom.
  expect(stepUnlockedTrackId("custom:ant-colony-assault", 1, unlocked)).toBe(
    "custom:gearshift",
  );
  // Collection order: exhausting Clockwork Kingdom crosses into Kitchen Catastrophe.
  expect(stepUnlockedTrackId("custom:pendulum-panic", 1, unlocked)).toBe(
    "custom:countertop-chaos",
  );
  // Collection order: exhausting Kitchen Catastrophe crosses into Digital Dimension.
  expect(stepUnlockedTrackId("custom:blender-bend", 1, unlocked)).toBe(
    "custom:circuit-breaker",
  );
  // Collection order: exhausting Digital Dimension crosses into Egyptian Empire.
  expect(stepUnlockedTrackId("custom:memory-leak", 1, unlocked)).toBe(
    "custom:pharaohs-freeway",
  );
  expect(stepUnlockedTrackId("custom:scarab-sprint", 1, unlocked)).toBe("custom:claim-jumper");
  // Wraparound stays inside the unlocked set.
  expect(stepUnlockedTrackId("custom:gilded-fault", 1, unlocked)).toBe("custom:first-edition");
  expect(stepUnlockedTrackId("custom:sounding-line", 1, unlocked)).toBe("custom:puddle-jumper");
  expect(stepUnlockedTrackId("custom:right-of-way", 1, unlocked)).toBe("custom:last-departure");
  expect(stepUnlockedTrackId("custom:across-the-aisle", 1, unlocked)).toBe("custom:sound-check");
  expect(stepUnlockedTrackId("custom:velvet-rope", 1, unlocked)).toBe("custom:little-lanterns");
  expect(stepUnlockedTrackId("custom:dew-point", 1, unlocked)).toBe("custom:first-take");
  expect(stepUnlockedTrackId("custom:false-fronts", 1, unlocked)).toBe("custom:first-light");
  expect(stepUnlockedTrackId("custom:epicycle", 1, unlocked)).toBe("custom:coral-nursery");
  expect(stepUnlockedTrackId("custom:clam-alley", 1, unlocked)).toBe("custom:cardamom-lane");
  expect(stepUnlockedTrackId("custom:tassel-turn", 1, unlocked)).toBe("custom:opening-parade");
  expect(stepUnlockedTrackId("custom:string-theory", 1, unlocked)).toBe("custom:biscuit-fire");
  expect(stepUnlockedTrackId("custom:slipstream-court", 1, unlocked)).toBe("custom:carrier-wave");
  expect(stepUnlockedTrackId("custom:blue-static", 1, unlocked)).toBe(
    "custom:birthday-cake-circuit",
  );
  let at: string | undefined;
  for (let i = 0; i < unlocked.size; i++) {
    at = stepUnlockedTrackId(at, 1, unlocked);
    expect(unlocked.has(at)).toBe(true);
  }
  // Empty set falls back to the full order instead of stranding the player.
  expect(stepUnlockedTrackId(undefined, 1, new Set())).toBe(
    "custom:birthday-cake-circuit",
  );
});
