import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveBayLevelToCompletion } from "./bay-drive";

beforeAll(initPhysics);

const BAY_IDS: `custom:${string}`[] = [
  "custom:palm-shore-sprint",
  "custom:cannon-cove",
  "custom:kraken-wharf",
  "custom:dead-mans-cay",
];

for (const id of BAY_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveBayLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}
