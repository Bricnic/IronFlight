import { it, expect } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { slab } from "../src/road-surface";

// Original on-disk counts, in order: scenery, breakables, obstacles.
// Moving bridge components and collectibles do not pad these totals.
const before: Record<string, number[]> = {
  "Binding Straits": [78, 74, 22],
  "Cut Along the Coast": [68, 64, 20],
  "First Edition": [39, 35, 8],
  "Lantern Room": [91, 83, 16],
  "Paperbound Seas Dream": [61, 50, 10],
  "Sounding Line": [47, 38, 12],
  "The Red Thread": [52, 47, 13],
  "Whale in the Margin": [66, 56, 13],
  "Crown of the Mesa": [217, 101, 21],
  "Floodplain Shuffle": [150, 77, 18],
  "Puddle Jumper": [92, 46, 9],
  "Right of Way": [109, 53, 13],
  "The Falling Forest": [191, 97, 26],
  "The Long Tail": [131, 65, 19],
  "Thunderfoot Valley Nightmare": [132, 63, 18],
  "Walking Thunder": [173, 85, 18],
  "Across the Aisle": [36, 8, 4],
  "Double Booking": [61, 11, 6],
  "Last Departure": [29, 9, 5],
  "Midnight Switchyard Nightmare": [61, 7, 4],
  "Night Mail": [62, 14, 9],
  "Smoke on the Pass": [39, 9, 7],
  "Three Trains to Twelve": [80, 9, 6],
  "Turntable Waltz": [53, 15, 7],
};
const families = [
  [
    "brass-spool",
    "paper-sloop",
    "paper-cape",
    "atlas-beacon",
    "paper-whale",
    "popup-port",
    "closing-atlas",
    "tree-fern",
    "fossil-arch",
    "valley-calf",
    "station-clock",
    "rail-water-tower",
    "rail-path",
    "express-train",
  ],
  [
    "paper-house",
    "blotter",
    "cycad",
    "split-log",
    "luggage-cart",
    "vent-cover",
  ],
  [
    "compass-cutter",
    "book-press",
    "type-block",
    "falling-basalt",
    "herd-crossing",
    "club-tail",
    "runner-flock",
    "mud-print",
    "seed-pod",
    "fallen-redwood",
    "semaphore",
    "steam-valve",
    "mail-crane",
  ],
];
const anchored = new Set([
  "split-log",
  "seed-pod",
  "mud-print",
  "footprint-ramp",
  "falling-basalt",
  "luggage-cart",
  "vent-cover",
  "semaphore",
  "brass-spool",
  "paper-house",
  "blotter",
  "type-block",
  "steam-valve",
  "rail-water-tower",
  "club-tail",
  "fossil-arch",
  "herd-crossing",
  "station-clock",
]);
it("at least doubles all three prop counts on each of the 24 recut courses", () => {
  const checked: string[] = [];
  for (const t of officialFileTracks) {
    if (!before[t.name]) continue;
    checked.push(t.name);
    families.forEach((kinds, i) => {
      const count = t.custom!.prefabs.filter((p) =>
        kinds.includes(p.kind),
      ).length;
      expect(count, t.name + " / " + kinds[0]).toBeGreaterThanOrEqual(
        2 * before[t.name][i],
      );
    });
  }
  expect(checked).toHaveLength(24);
});
it("supports logs, towers, gates and traps at their actual road or bank height", () => {
  const unsupported: string[] = [];
  for (const t of officialFileTracks) {
    if (!before[t.name]) continue;
    const l = t.custom!;
    const surfaces = l.solids
      .filter((s) => s.kind !== "trigger" && !s.liquid)
      .map(slab);
    for (const p of l.prefabs) {
      if (!anchored.has(p.kind) || p.motion?.target) continue;
      if (!surfaces.some((top) => Math.abs(top(p.x, p.z) - (p.y ?? 0)) < 0.02))
        unsupported.push(t.name + " / " + p.id);
    }
  }
  expect(unsupported).toEqual([]);
});
