import { it, expect } from "vitest";
import { EditorStore } from "../src/editor-state";
import { validateCustomLevel, toTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Tour } from "../src/tours/tour";
import { layout } from "../src/tours/layout";

it("round trips a single bookshelf override through history, validation and the playable layout", () => {
  const track = officialFileTracks.find((t) => t.id === "custom:block-party")!;
  const store = new EditorStore("Scenery");
  store.openLevel(structuredClone(track.custom!));
  const shelves = layout(Tour.forTrack(track)!, track).props.filter(
    (p) => p.label === "Bookshelf",
  );
  const id = shelves[0].id;
  store.setSceneryCollision(id, "destructible");
  expect(store.undo()).toBe(true);
  expect(store.level.sceneryCollisions).toBeUndefined();
  expect(store.redo()).toBe(true);
  const stored = validateCustomLevel(JSON.parse(JSON.stringify(store.level)));
  const saved = { ...toTrack(stored), sourceFile: track.sourceFile };
  const props = layout(Tour.forTrack(saved)!, saved).props;
  expect(props.find((p) => p.id === id)?.mode).toBe("destructible");
  expect(props.find((p) => p.id === shelves[1].id)?.mode).toBe("solid");
  store.setSceneryCollision(id);
  expect(store.level.sceneryCollisions).toBeUndefined();
  expect(() =>
    validateCustomLevel({ ...stored, sceneryCollisions: { [id]: "invalid" } }),
  ).toThrow(/collision mode/);
});
