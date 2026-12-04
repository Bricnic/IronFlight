import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics } from "../src/simulation";
import { driveNeonDreamToCompletion } from "./neon-drive";

beforeAll(initPhysics);

it("flies the Neon City Dream to completion with wings and star", () => {
  const id = "custom:neon-city-dream";
  const track = officialFileTracks.find((t) => t.id === id)!;
  expect(track, `${id} registered`).toBeDefined();
  expect(track.name).toBe("Neon City Dream");
  expect(track.wings?.length ?? 0, "dream has wings").toBe(1);
  expect(track.goldStars?.length ?? 0, "dream has a gold star").toBe(1);
  const { elapsed, wingsAt, stars } = driveNeonDreamToCompletion();
  expect(wingsAt, "wings collected").not.toBeNull();
  expect(stars, "banks its mid-flight star").toContain(track.goldStars![0].id);
  expect(elapsed, "finishes").toBeLessThan(240);
});
