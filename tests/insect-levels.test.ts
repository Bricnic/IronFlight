import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveInsectDreamToCompletion, driveInsectLevelToCompletion } from "./insect-drive";

beforeAll(initPhysics);

const INSECT_IDS: `custom:${string}`[] = [
  "custom:backyard-blitz",
  "custom:ant-colony-assault",
  "custom:lily-pad-leap",
  "custom:honeycomb-havoc",
  "custom:mantis-meadow",
  "custom:firefly-hollow",
];

for (const id of INSECT_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveInsectLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}

it("flies the dream to completion, taking wing and banking its star", () => {
  const track = officialFileTracks.find((t) => t.id === "custom:insect-kingdom-dream")!;
  expect(track, "dream registered").toBeDefined();
  const { elapsed, wingsAt, stars } = driveInsectDreamToCompletion();
  expect(wingsAt, "takes wing").not.toBeNull();
  expect(stars, "banks its star").toContain(track.goldStars![0].id);
  expect(elapsed, "finishes").toBeLessThan(240);
});
