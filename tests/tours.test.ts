import { it, expect } from "vitest";
import { Tour, movement, offset } from "../src/tours/tour";
import { alternateLane } from "../src/tours/routes";
import { isMarker } from "../src/tours/actors";
import { isRisk } from "../src/tours/tour";
import catalog from "../src/tours/catalog.json";
import { officialTracks } from "../src/official-levels";

it("keeps scripted passes on shipped tracks, separate from community edits", () => {
  const ids = Object.keys(catalog.courses);
  const titles = new Set();
  for (const id of ids) {
    const track = officialTracks.find((t) => t.id === id)!;
    expect(track, id).toBeDefined();
    const tour = Tour.forTrack(track)!;
    expect(tour, id).toBeDefined();
    if (id === "haunted-hollow" || track.legacy || tour.crossing || tour.tomb || ["custom:fairground","custom:ring-chase","custom:birthday-table-loop"].includes(id)) {
      expect(tour.events).toHaveLength(0);
      titles.add(tour.title);
      continue;
    }
    // Frosting Flights retains its tunnel after the two floating candles
    // became real race gifts.
    expect(tour.events.length).toBeGreaterThanOrEqual(id === "custom:sweet-celebrations-dream" ? 1 : 3);
    expect(tour.events.some(e => e.asset === "candle"), id).toBe(false);
    expect(
      tour.events.some((e) => e.scene),
      id,
    ).toBe(true);
    for (const e of tour.events) {
      if (isRisk(e.motion)) expect(isMarker(e.asset), id+" "+e.asset).toBe(false);
      expect(
        [
          e.pose.x,
          e.pose.y,
          e.pose.z,
          e.pose.yaw,
          ...movement(e, 0),
          e.period,
        ].every(Number.isFinite),
      ).toBe(true);
      expect(e.period).toBeGreaterThan(0);
    }
    titles.add(tour.title);
    for (const s of alternateLane(track)) {
      expect(
        [s.x, s.y, s.z, s.w, s.d, s.h, s.angle, s.roll].every(Number.isFinite),
      ).toBe(true);
    }
    if (track.custom)
      expect(
        Tour.forTrack({ ...track, sourceFile: undefined }),
      ).toBeUndefined();
  }
  expect(titles.size).toBe(ids.length);
});
function testTour() {
  return new Tour({
    theme: "party",
    name: "Test",
    scene: "test",
    focus: "gift",
    events: ["gift guard 50 1 5"],
    line: [
      [0, 2, 0],
      [20, 2, 0],
      [40, 2, 0],
    ],
  });
}
it("scores only a first forward crossing, but hazards survive ramming", () => {
  const tour = testTour(),
    e = tour.events[0],
    pos = (z: number, y = 0) => offset(e.pose, 4, y, z);
  tour.step(pos(1), pos(-1), 1);
  tour.step(pos(-1, 25), pos(1, 25), 2);
  expect(e.time).toBeUndefined();
  tour.step(pos(-5), pos(5), 3);
  expect(tour.lastHit).toBe(e);
  expect(e.success).toBe(false);
  tour.step(pos(-1), pos(1), 4);
  expect(tour.lastHit).toBeUndefined(); // Still touching the same obstacle.
  expect(e.time).toBe(3);
  tour.step(pos(5), pos(12), 5);
  tour.step(pos(12), pos(-1), 6);
  expect(tour.lastHit).toBe(e);
  expect(e.time).toBe(3);
  expect(tour.cleared).toBe(0);
});
it("rewards a clean pass without carrying the reward to the next tick", () => {
  const tour = testTour(),
    e = tour.events[0];
  tour.step(offset(e.pose, -4, 0, -1), offset(e.pose, -4, 0, 1), 1);
  expect(tour.reward).toBe(e);
  expect(tour.cleared).toBe(1);
  tour.step(offset(e.pose, -4, 0, -1), offset(e.pose, -4, 0, 1), 2);
  expect(tour.reward).toBeUndefined();
  expect(tour.cleared).toBe(1);
});

it("does not count driving past a former crate as collecting a gift",()=>{
 const t=story("custom:harvest-haul");
 driveThrough(t,0,2);
 expect(t.events[0].success).toBeUndefined();
});
it("keeps the candle crossing deployed while occupied and folds it after the driver clears it", () => {
  const track = officialTracks.find(
    (t) => t.id === "custom:birthday-cake-circuit",
  )!;
  const platform = Tour.forTrack(track)!.platform!;
  const lane = alternateLane(track);
  expect(lane.filter((d) => d.invisible).map((d) => d.id)).toEqual([
    platform.id,
  ]);
  expect(platform.ready).toBe(false);
  platform.update(track.spawn, 0.4);
  expect(platform.ready).toBe(false);
  platform.update(platform.pose, 0.5);
  expect(platform.ready).toBe(true);
  platform.update(platform.pose, 10);
  expect(platform.ready).toBe(true);
  platform.update(offset(platform.pose, 0, 0, 67), 1);
  expect(platform.fraction).toBe(0);
});
function story(id: string) {
  return Tour.forTrack(officialTracks.find((t) => t.id === id)!)!;
}
function driveThrough(tour: Tour, i: number, time: number, dx = 0) {
  const e = tour.events[i],
    [x, , z] = movement(e, time);
  tour.step(
    offset(e.pose, x + dx, 0, z - 1),
    offset(e.pose, x + dx, 0, z + 1),
    time,
  );
}
it("Foundry hammers strike again after a clean pass or a collision, once per contact", () => {
  const t = story("foundry-run");
  const stamp = t.events.find(e => e.motion === "press")!;
  const at = (z: number) => offset(stamp.pose, 0, 0, z);
  t.step(at(-1), at(1), stamp.period * 0.25);
  expect(t.reward).toBe(stamp);
  t.step(at(1), at(1), stamp.period * 0.75);
  expect(t.lastHit).toBe(stamp);
  t.step(at(1), at(1), stamp.period * 0.76);
  expect(t.lastHit).toBeUndefined();
  t.step(at(1), at(1), stamp.period * 1.25);
  t.step(at(1), at(-1), stamp.period * 1.75);
  expect(t.lastHit).toBe(stamp);
  expect(t.cleared).toBe(1);
  expect(t.reward).toBeUndefined();
});
it("uses placeable crushers instead of scripted crate passes on Birthday Table Loop", () => {
  const level = officialTracks.find(t => t.id === "custom:birthday-table-loop")!;
  expect(Tour.forTrack(level)!.events).toEqual([]);
  expect(level.custom!.prefabs.filter(p => p.kind === "gift-crusher")).toHaveLength(9);
});
it("keeps opposing weights in phase through the swing", () => {
  const [, a, b] = story("custom:pendulum-panic").events;
  for (const t of [1, 4.8, 7.1])
    expect(movement(a, t)[0] + movement(b, t)[0]).toBeCloseTo(0);
});
it("does not award invisible collectible cores in the furnace arena",()=>{
 const t=story("inferno-vault");
 driveThrough(t,0,1);
 expect(t.events[1].inactive).toBeFalsy();
 expect(t.reward).toBeUndefined();
});
it("only the tomato can jam the pin and never skips the spoon", () => {
  const t = story("custom:countertop-chaos");
  driveThrough(t, 0, 1);
  expect(t.events[1].inactive).toBe(true);
  expect(t.events[2].time).toBeUndefined();
  const miss = story("custom:countertop-chaos");
  driveThrough(miss, 0, 1, -9);
  driveThrough(miss, 1, 2, 5);
  expect(miss.events[2].time).toBeUndefined();
});
it.each(["custom:canyon-dust-run","custom:wild-west-frontier-dream"])(
  "knocks a passing car off the road exactly once in %s", id => {
    const t = story(id);
    const {pose,cars} = t.crossing!;
    const before=offset(pose,0,0,-1), after=offset(pose,0,0,1);
    t.step(before,after,0);
    expect(t.trafficHit).toBe(true);
    expect(cars[2].crash?.direction).toBe(1);
    t.step(before,after,.01);
    expect(t.trafficHit).toBe(false);
  }
);
it.each(["custom:meteor-storm", "custom:thunderhead-alley"])(
  "clears the impact hazard after its visible cooldown in %s",
  (id) => {
    for (const age of [0.1, 1.23, 1.27, 1.45]) {
      const t = story(id),
        e = t.events[0];
      expect(e.motion).toBe("impact");
      const time = e.period * 0.75 + age;
      driveThrough(t, 0, time);
      expect(t.lastHit === e).toBe(age < 1.25);
    }
  },
);
it("unlocks the circuit ramp only after taking the star", () => {
  const t = story("custom:corrupted-sector");
  const platform = t.platform!;
  expect(platform.pose).toBe(t.events[2].pose);
  platform.update(platform.pose, 5, 0);
  expect(platform.fraction).toBe(0);
  platform.update(platform.pose, 0.9, 1);
  expect(platform.ready).toBe(false);
  platform.update(platform.pose, 0.5, 1);
  expect(platform.ready).toBe(true);
});
