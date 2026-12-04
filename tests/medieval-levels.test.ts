import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveMedievalLevelToCompletion } from "./medieval-drive";

beforeAll(initPhysics);

const MEDIEVAL_IDS: `custom:${string}`[] = [
  "custom:castle-gate-sprint",
  "custom:catapult-field",
  "custom:dragon-pass",
  "custom:drawbridge-keep",
];

for (const id of MEDIEVAL_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveMedievalLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}
