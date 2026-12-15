import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveKitchenDreamToCompletion, driveKitchenLevelToCompletion } from "./kitchen-drive";

beforeAll(initPhysics);

const KITCHEN_IDS: `custom:${string}`[] = [
  "custom:countertop-chaos",
  "custom:blender-bend",
  "custom:sink-or-swim",
  "custom:toaster-takeoff",
  "custom:stovetop-sprint",
  "custom:the-final-course",
];

for (const id of KITCHEN_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveKitchenLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}

it("flies the dream to completion, taking wing and banking its star", () => {
  const track = officialFileTracks.find((t) => t.id === "custom:kitchen-catastrophe-dream")!;
  expect(track, "dream registered").toBeDefined();
  const { elapsed, wingsAt, stars } = driveKitchenDreamToCompletion();
  expect(wingsAt, "takes wing").not.toBeNull();
  expect(stars, "banks its star").toContain(track.goldStars![0].id);
  expect(elapsed, "finishes").toBeLessThan(240);
});
