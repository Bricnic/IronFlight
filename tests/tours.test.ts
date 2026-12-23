import { it, expect, beforeAll } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { Kit } from "../src/tours/kit";
import { sceneKinds, sceneModel } from "../src/tours/prefabs";
import { placeModel } from "../src/tours/place-model";
import { SceneryPhysics } from "../src/tours/physics";
import { layout } from "../src/tours/layout";
import { Tour, movement, offset } from "../src/tours/tour";
import { alternateLane } from "../src/tours/routes";
import { isMarker } from "../src/tours/actors";
import { isRisk } from "../src/tours/tour";
import catalog from "../src/tours/catalog.json";
import { officialTracks } from "../src/official-levels";

beforeAll(initPhysics);

it("wrecks a parked vehicle when Circuit Breaker's raised beam descends", () => {
  const track = officialTracks.find(t => t.id === "custom:circuit-breaker")!;
  registerCustomTrack(track);
  const press = track.custom!.prefabs.find(p => p.kind === "board-beam-press")!;
  const sim = new Simulation();
  try {
    sim.startTrack("custom:circuit-breaker");
    const period = press.variant!.period!;
    sim.trackRun!.elapsed = period / 4;
    sim.body.setTranslation({ x: press.x, y: 2, z: press.z }, true);
    sim.run(0.2);
    expect(sim.status).toBe("driving");
    sim.run(period / 2);
    expect(sim.status).toBe("wrecked");
    expect(sim.damageEvents.filter(e => e.source === press.kind)).toHaveLength(1);
  } finally { sim.dispose(); }
});

it("builds moving sensors for every lethal actor and honors the editor hurtbox switch", () => {
  for (const kind of sceneKinds) {
    const model = sceneModel(kind)!;
    if (!model.lethal || model.model !== "actor") continue;
    const kit = new Kit();
    const prefab = { kind, id: kind, x: 0, z: 0 };
    placeModel(kit, prefab);
    placeModel(kit, { ...prefab, id: "disabled", enableHurtbox: false });
    expect(kit.props, kind).toHaveLength(1);
    const [prop] = kit.props;
    expect(prop.mode, kind).toBe("lethal");
    expect(prop.attack, kind).toBeDefined();
    expect(prop.animate, kind).toBeDefined();
    expect(prop.parts.length, kind).toBeGreaterThan(0);
  }
});

// Lethal actors use Rapier contacts, independent of the scoring plane.
function probe(id: string, motion: string) {
  const track = officialTracks.find(t => t.id === id)!;
  const tour = Tour.forTrack(track)!;
  const actor = tour.events.find(e => e.motion === motion)!;
  const prop = layout(tour, track).props.find(p => tour.placed.get(p.id) === actor && p.attack)!;
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const events = new R.EventQueue(true);
  const car = world.createRigidBody(R.RigidBodyDesc.dynamic());
  world.createCollider(R.ColliderDesc.cuboid(1.1, 0.85, 2), car);
  const physics = new SceneryPhysics(world, [prop], new Map());
  return {
    actor, tour,
    touch(time: number, x: number, z: number) {
      const p = offset(actor.pose, x, 0, z);
      car.setTranslation(p, true);
      physics.before(p, time);
      world.step(events);
      return physics.after(events, car, time);
    },
    dispose() { events.free(); world.free(); },
  };
}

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
it.each(["foundry-run", "custom:circuit-breaker"])(
  "%s presses strike a stopped driver once per contact, even after a clean pass", id => {
    const p = probe(id, "press");
    try {
      const { tour, actor } = p;
      const t = actor.period;
      expect(p.touch(t * 0.25, 0, 0)).toBeUndefined();
      tour.step(offset(actor.pose, 0, 0, -1), offset(actor.pose, 0, 0, 1), t * 0.25);
      expect(tour.reward).toBe(actor);
      const first = p.touch(t * 0.75, 0, 0);
      expect(first).toBeDefined();
      expect(p.touch(t * 0.76, 0, 0)).toBeUndefined();
      expect(p.touch(t * 1.25, 0, 0)).toBeUndefined();
      expect(p.touch(t * 1.75, 0, 0)).toBe(first);
      expect(tour.cleared).toBe(1);
    } finally { p.dispose(); }
  },
);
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
it.each(["custom:canyon-dust-run", "custom:wild-west-frontier-dream"])(
  "lets traffic keep moving and leaves the gaps between cars safe in %s", id => {
    const track = officialTracks.find(t => t.id === id)!;
    const tour = Tour.forTrack(track)!;
    const prop = layout(tour, track).props.find(p => p.label === "traffic-crossing")!;
    const world = new R.World({ x: 0, y: 0, z: 0 });
    const events = new R.EventQueue(true);
    try {
      const car = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(
        prop.pose.x, prop.pose.y, prop.pose.z,
      ));
      world.createCollider(R.ColliderDesc.cuboid(1, 0.85, 2), car);
      const physics = new SceneryPhysics(world, [prop], new Map());
      // A full crossing cycle includes the gap between the last car and the first.
      const spacing = 16.5, count = prop.attack!.children.length;
      expect(count).toBe(3);
      for (let i = 0; i <= count * 2; i++) {
        const t = (i * spacing / 2) / 6;
        physics.before(prop.pose, t);
        const xs = prop.attack!.children.map(c => c.position.x).sort((a, b) => a - b);
        for (let j = 1; j < xs.length; j++) expect(xs[j] - xs[j - 1]).toBeCloseTo(spacing);
        world.step(events);
        expect(physics.after(events, car, t)).toBe(i % 2 ? undefined : prop.label);
      }
      expect(prop.brokenAt).toBeUndefined();
    } finally { events.free(); world.free(); }
  },
);
it.each(["custom:meteor-storm", "custom:thunderhead-alley"])(
  "clears the impact hazard after its visible cooldown in %s",
  (id) => {
    for (const age of [0.1, 1.23, 1.27, 1.45]) {
      const p = probe(id, "impact");
      try {
        const time = p.actor.period * 0.75 + age;
        expect(!!p.touch(time, p.actor.side * 3, 0)).toBe(age < 1.25);
      } finally { p.dispose(); }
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
