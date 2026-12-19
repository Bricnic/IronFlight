import { it, expect } from "vitest";
import { Tour, movement, offset } from "../src/tours/tour";
import { alternateLane } from "../src/tours/routes";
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
    if (id === "haunted-hollow") {
      expect(tour.events).toHaveLength(0);
      titles.add(tour.title);
      continue;
    }
    expect(tour.events.length).toBeGreaterThanOrEqual(3);
    expect(
      tour.events.some((e) => e.scene),
      id,
    ).toBe(true);
    for (const e of tour.events) {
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
it("sweeps a rotated crossing once and ignores the overpass and reverse approach", () => {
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
  expect(tour.lastHit).toBeUndefined();
  expect(e.time).toBe(3);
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

it("loads harvested crates independently of the cart race and rewards the full delivery", () => {
  const tour = Tour.forTrack(
    officialTracks.find((t) => t.id === "custom:harvest-haul")!,
  )!;
  const crates = tour.events.filter((e) => e.asset === "crate");
  expect(crates).toHaveLength(2);
  for (const [i, e] of crates.entries()) {
    const t = 1 + i * 12;
    const x = movement(e, t)[0];
    tour.streak = 0;
    tour.step(offset(e.pose, x, 0, -1), offset(e.pose, x, 0, 1), t);
    expect(tour.message).toBe(i ? "FULL LOAD + SHIELD" : "LOADED 1 / 2");
    expect(tour.shield).toBe(i === 1);
  }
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
it("ties safe openings to moving gift rows", () => {
  const t = story("custom:birthday-table-loop");
  driveThrough(t, 0, 0.6);
  expect(t.events[0].success).toBe(true);
  driveThrough(t, 1, 3, 7);
  expect(t.lastHit).toBe(t.events[1]);
});
it("keeps opposing weights in phase through the swing", () => {
  const [, a, b] = story("custom:pendulum-panic").events;
  for (const t of [1, 4.8, 7.1])
    expect(movement(a, t)[0] + movement(b, t)[0]).toBeCloseTo(0);
});
it("limits each coolant pickup to the associated furnace", () => {
  const t = story("inferno-vault");
  driveThrough(t, 0, 1);
  expect(t.events[1].inactive).toBe(true);
  expect(t.events.slice(2).every((e) => e.time === undefined)).toBe(true);
  driveThrough(t, 2, 2, 8);
  expect(t.events[3].inactive).toBeFalsy();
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
it("protects the driver without spending their shield during an all-clear", () => {
  const t = story("custom:fairground");
  driveThrough(t, 0, 0.2);
  expect(t.lastHit).toBe(t.events[0]);
  expect(t.clearUntil).toBeCloseTo(3.2);
  t.shield = true;
  driveThrough(t, 2, 1.8);
  expect(t.lastHit).toBeUndefined();
  expect(t.shield).toBe(true);
  expect(t.hint(t.path[0], 2)).toContain("ALL CLEAR");
  expect(t.hint(t.path[0], 4)).not.toContain("ALL CLEAR");
});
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
