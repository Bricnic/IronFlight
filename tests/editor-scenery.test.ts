import { TrackRun } from "../src/track-run";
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

it("uses the edited house position and collision mode, and does not regenerate deleted houses", () => {
  const source = officialFileTracks.find((t) => t.id === "custom:tinsel-town")!;
  const store = new EditorStore("Winter scenery");
  store.openLevel(structuredClone(source.custom!));
  const house = store.level.prefabs.find((p) => p.kind === "snow-house")!;
  const play = () => {
    const level = validateCustomLevel(JSON.parse(JSON.stringify(store.level)));
    const track = { ...toTrack(level), sourceFile: source.sourceFile };
    return layout(Tour.forTrack(track)!, track).props.filter(
      (p) => p.id === house.id,
    );
  };
  store.select({ kind: "prefab", id: house.id });
  store.updateSelected({
    x: 17,
    y: 5,
    z: 31,
    yaw: 0.4,
    collisionMode: "destructible",
  });
  expect(play()).toMatchObject([
    { pose: { x: 17, y: 5, z: 31, yaw: 0.4 }, mode: "destructible" },
  ]);
  store.deleteSelected();
  expect(play()).toHaveLength(0);
  store.undo();
  expect(play()).toHaveLength(1);
});

it("plays scenery, traps, pickups and actors placed in a blank editor level", () => {
  const store = new EditorStore("Custom scenery");
  const house = store.addPrefab("snow-house", 4, 9);
  const actor = store.addPrefab("board-beam-press", 8, 15);
  store.addPrefab("mummy-coffin", 20, 55);
  store.addPrefab("prize-teeth", 14, 31);
  store.addPrefab("gold-gift", 14, 31);
  const track = toTrack(
    validateCustomLevel(JSON.parse(JSON.stringify(store.level))),
  );
  const run = new TrackRun(track);
  expect(run.tour?.local).toBe(true);
  expect(layout(run.tour!, track).props.map(p => [p.id, p.mode])).toEqual([
    [house.id, "solid"], [actor.id, "lethal"],
  ]);
  expect(run.tour?.placed.get(actor.id)?.pose).toMatchObject({
    x: 8,
    y: 2,
    z: 15,
  });
  expect(run.tour?.tomb?.mummies[0].home).toMatchObject({ x: 20, z: 55 });
  expect(run.traps[0].origin).toMatchObject({ x: 14, z: 31 });
  expect(run.gifts.bonus).toMatchObject({ x: 14, z: 31 });
});

it("only instantiates the remaining Pyramid Panic objects after deletions", () => {
  const source = officialFileTracks.find(
    (t) => t.id === "custom:pyramid-panic",
  )!;
  const level = structuredClone(source.custom!);
  expect(level.prefabs.filter((p) => p.kind === "mummy-coffin")).toHaveLength(
    2,
  );
  expect(level.prefabs.some((p) => p.kind === "tomb-panel")).toBe(true);
  level.prefabs = level.prefabs.filter(
    (p) =>
      !["coffin-1", "prize-teeth-1"].includes(p.id) && p.kind !== "gold-gift",
  );
  const run = new TrackRun({
    ...toTrack(level),
    sourceFile: source.sourceFile,
  });
  expect(run.tour?.tomb?.mummies.map((m) => m.home.id)).toEqual(["coffin--1"]);
  expect(run.traps).toHaveLength(1);
  expect(run.gifts.bonus).toBeUndefined();
});

it("does not restore removed hazards from the official event script", () => {
  const track = officialFileTracks.find(
    (t) => t.id === "custom:circuit-breaker",
  )!;
  const level = structuredClone(track.custom!);
  const actor = level.prefabs.find((p) => p.kind === "board-beam-press")!;
  const before = new TrackRun(track).tour!;
  const pose = before.placed.get(actor.id)!.pose;
  level.prefabs = level.prefabs.filter((p) => p.id !== actor.id);
  const after = new TrackRun({ ...track, custom: level }).tour!;
  expect(after.placed.has(actor.id)).toBe(false);
  expect(after.events.length).toBe(before.events.length - 1);
  expect(
    after.events.some(
      (e) => e.motion === "press" && e.pose.x === pose.x && e.pose.z === pose.z,
    ),
  ).toBe(false);
});
