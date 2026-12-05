import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveFarmLevelToCompletion } from "./farm-drive";

beforeAll(initPhysics);

const FARM_IDS: `custom:${string}`[] = [
  "custom:barnyard-dash",
  "custom:corn-maze-chase",
  "custom:mud-pit-run",
  "custom:windmill-way",
  "custom:harvest-haul",
  "custom:silo-summit-sprint",
];

for (const id of FARM_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveFarmLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}
