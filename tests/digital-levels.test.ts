import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveDigitalDreamToCompletion, driveDigitalLevelToCompletion } from "./digital-drive";

beforeAll(initPhysics);

const DIGITAL_IDS: `custom:${string}`[] = [
  "custom:circuit-breaker",
  "custom:memory-leak",
  "custom:firewall-frenzy",
  "custom:corrupted-sector",
  "custom:fatal-exception",
  "custom:kernel-panic",
];

for (const id of DIGITAL_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveDigitalLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}

it("flies the dream to completion, taking wing and banking its star", () => {
  const track = officialFileTracks.find((t) => t.id === "custom:digital-dimension-dream")!;
  expect(track, "dream registered").toBeDefined();
  const { elapsed, wingsAt, stars } = driveDigitalDreamToCompletion();
  expect(wingsAt, "takes wing").not.toBeNull();
  expect(stars, "banks its star").toContain(track.goldStars![0].id);
  expect(elapsed, "finishes").toBeLessThan(240);
});
