import { beforeAll, expect, it } from "vitest";
import { Mesh, PerspectiveCamera, Vector3 } from "three";
import R from "@dimforge/rapier3d-compat";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { DROP_TIME, ERUPTION } from "../src/journeys/chase";
import { JourneyView } from "../src/journeys/view";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { driver } from "./journey-driver";

beforeAll(initPhysics);

function race(rail: boolean, test: (s: Simulation) => void) {
  const track = officialFileTracks.find(
    (t) =>
      t.name ===
      (rail ? "Midnight Switchyard Nightmare" : "Thunderfoot Valley Nightmare"),
  )!;
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 2);
    s.magicPortals = false;
    test(s);
  } finally {
    s.dispose();
  }
}

function place(s: Simulation, x: number, y: number, z: number, speed = 0) {
  s.body.setTranslation({ x, y, z }, true);
  s.body.setLinvel({ x: 0, y: 0, z: speed }, true);
  s.previousPosition.set(x, y, z);
  s.world.propagateModifiedBodyPositionsToColliders();
}

it("reuses the forest on retry while keeping scaled trunks and fronds solid", () =>
  race(false, (s) => {
    const view = new JourneyView();
    function forest() {
      const trees = s.journey.rigs
        .filter((r) => r.p.kind === "tree-fern")
        .sort((a, b) => a.scale - b.scale);
      expect(trees[0].scale).toBeLessThan(trees.at(-1)!.scale);
      view.update(s, new Vector3());
      const first = view.children.find((g) => g.position.equals(trees[0].origin))!;
      const geometry = (first.children[0] as Mesh).geometry;
      for (const tree of [trees[0], trees.at(-1)!]) {
        const part = tree.pieces[0];
        const col = part.body!.collider(0);
        // Bound the physics work by mesh size instead of wall time on CI.
        expect(col.indices()!.length).toBeLessThan(geometry.attributes.position.count / 2);
        const cast = (offset: Vector3, dir: Vector3) => {
          const origin = part.world.clone().add(
            offset.multiplyScalar(tree.scale).applyQuaternion(part.rotation),
          );
          return col.castRay(
            new R.Ray(origin, dir.applyQuaternion(part.rotation)),
            30 * tree.scale,
            false,
          ) / tree.scale;
        };
        const trunk = cast(new Vector3(5, -5, 0), new Vector3(-1, 0, 0));
        expect(trunk).toBeGreaterThan(3.4);
        expect(trunk).toBeLessThan(3.9);
        const leaf = cast(new Vector3(0, 13, 5), new Vector3(0, -1, 0));
        expect(leaf).toBeGreaterThan(2);
        expect(leaf).toBeLessThan(6);
      }
      return geometry;
    }
    const previous = forest();
    s.run(0.25);
    s.startTrack(s.trackRun!.track.id);
    expect(s.journey.chase!.elapsed).toBe(0);
    expect(forest()).toBe(previous);
  }));

it("keeps the train signal visible as the pursuit camera passes a clock", () =>
  race(true, (s) => {
    const view = new JourneyView();
    const camera = new PerspectiveCamera();
    const gate = s.journey.rigs.find((r) => r.p.kind === "station-clock")!;
    const signal = s.journey.rigs.find((r) => r.p.kind === "semaphore")!;
    const car = gate.origin.clone().add(new Vector3(0, 2, 42));
    place(s, car.x, car.y, car.z, 0);
    s.step();
    s.journey.chase!.camera(camera, car);
    view.update(s, car);
    const groupAt = (origin: Vector3) =>
      view.children.find((node) => node.position.equals(origin))!;
    expect(groupAt(gate.origin).visible).toBe(true);
    view.fadeClocks(camera.position, car, true);
    expect(groupAt(gate.origin).visible).toBe(false);
    expect(groupAt(signal.origin).visible).toBe(true);
    view.update(s, car);
    view.fadeClocks(camera.position, car, false);
    expect(groupAt(gate.origin).visible).toBe(true);
  }));

for (const rail of [true, false]) {
  it(
    "catches a stalled car and resets the " +
      (rail ? "engine" : "pack") +
      " on respawn",
    () =>
      race(rail, (s) => {
        const c = s.journey.chase!,
          run = s.trackRun!;
        run.checkpoint = 1;
        const here = run.track.checkpoints[0];
        place(s, 0, 2, here.z);
        for (let i = 0; i < 10 / DT && s.status === "driving"; i++)
          s.step({ brake: 1 });
        expect(s.status).toBe("wrecked");
        expect(
          s.damageEvents.some(
            (e) => e.source === (rail ? "runaway-express" : "velociraptors"),
          ),
        ).toBe(true);
        for (let i = 0; i < 9 / DT && run.awaitingRespawn; i++) s.step();
        expect(s.status).toBe("driving");
        expect(run.lives).toBe(1);
        s.run(1, { brake: 1 });
        expect(c.gap).toBeCloseTo((0.5 * 75) / 3.6, 1);
        expect(s.integrity).toBe(1);
      }),
  );
}

it("crossing freights have a lethal pass and a driveable waiting window under each catwalk", () =>
  race(true, (s) => {
    const rails = s.journey.rigs.filter(
      (r) => r.p.kind === "express-train" && r.p.motion?.crossing,
    );
    expect(rails.length).toBe(4);
    for (const train of rails) {
      const motion = train.p.motion!;
      train.pose(-motion.phase!);
      expect(train.pieces[1].live).toBe(true);
      expect(Math.abs(train.pieces[1].world.x)).toBeLessThan(0.1);
      train.pose(-motion.phase! + motion.duration! / 4);
      expect(train.pieces.every((p) => Math.abs(p.world.x) > 30)).toBe(true);
    }
    const first = rails[0];
    place(s, 0, 2, first.origin.z - 22, 23);
    s.journey.time = -first.p.motion!.phase! - 0.92;
    s.run(1.7, { throttle: 1 });
    expect(s.damageEvents.some((e) => e.source === "express-train")).toBe(true);
    expect(s.status).toBe("wrecked");
  }));

it("can wait at a freight crossing, then drive through the opening at road height", () =>
  race(true, (s) => {
    const first = s.journey.rigs.find((r) => r.p.kind === "express-train")!;
    place(s, 0, 2, first.origin.z - 18);
    s.journey.time = -first.p.motion!.phase!;
    s.run(0.7, { brake: 1 });
    s.run(2.5, { throttle: 1 });
    expect(s.body.translation().z).toBeGreaterThan(first.origin.z + 9);
    expect(s.status).toBe("driving");
  }));

it("funnels an outside finish onto the switch and holds the win through impact without a star", () =>
  race(true, (s) => {
    const c = s.journey.chase!,
      run = s.trackRun!;
    run.checkpoint = run.track.checkpoints.length - 1;
    place(s, 12, 2, c.goal.z - 93, 28);
    for (let i = 0; i < 5 / DT && !c.escaping; i++) s.step({ throttle: 1 });
    expect(c.escaping).toBe(true);
    expect(Math.abs(s.body.translation().x)).toBeLessThan(1);
    expect(
      Number.isFinite(
        s.journey.rigs.find((r) => r.p.kind === "brake-lever")!.started,
      ),
    ).toBe(true);
    expect(run.stars.size).toBe(0);
    const camera = new PerspectiveCamera();
    s.run(2.2);
    c.camera(camera, c.goal);
    expect(camera.position.y).toBeLessThan(c.engine(c.movie).position.y);
    const near = camera.position.distanceTo(c.engine(c.movie).position);
    s.run(DROP_TIME - 2.2);
    c.camera(camera, c.goal);
    expect(
      camera.position.distanceTo(c.engine(c.movie).position),
    ).toBeGreaterThan(near * 2);
    expect(c.engine(c.movie).position.y).toBeLessThan(-50);
    expect(run.status).toBe("running");
    s.run(3);
    expect(run.status).toBe("completed");
  }));

for (const water of [false, true]) {
  it(
    "lets the truck " +
      (water ? "drown beside the gift bridge" : "fall into the ravine") +
      " without a raptor attack",
    () =>
      race(false, (s) => {
        const run = s.trackRun!;
        const chase = s.journey.chase!;
        // Just clear of the edge, with the pack about to draw level.
        place(s, 31, 2, water ? 612 : 455);
        s.body.setLinvel({ x: 0, y: -2, z: 0 }, true);
        chase.gap = 0.5;
        s.run(0.1);
        expect(chase.gap).toBeLessThan(0);
        expect(chase.capture).toBeUndefined();
        expect(s.body.translation().y).toBeLessThan(2);
        for (let tick = 0; tick < 6 / DT && !run.awaitingRespawn; tick++)
          s.step();
        expect(chase.capture).toBeUndefined();
        expect(run.awaitingRespawn).toBe(true);
        expect(run.lives).toBe(1);
        if (water) expect(s.sinking).toBeGreaterThan(1);
        else
          expect(s.body.translation().y).toBeLessThan(run.track.custom!.fallY!);
        expect(
          s.damageEvents.some((e) => e.source.startsWith("velociraptors")),
        ).toBe(false);
        s.run(run.respawnIn()! + 2 * DT);
        expect(s.status).toBe("driving");
        expect(s.sinking).toBe(0);
        expect(chase.gap).toBeGreaterThan(0);
      }),
  );
}

it("requires wings at the cliff, then re-arms the pickup after a wreck", () =>
  race(false, (s) => {
    const c = s.journey.chase!,
      run = s.trackRun!;
    run.checkpoint = run.track.checkpoints.length - 1;
    place(s, 9, 13, c.cliff - 0.3, 25);
    s.run(0.2, { throttle: 1 });
    expect(s.status).toBe("wrecked");
    expect(s.damageEvents.some((e) => e.source === "lost-at-the-cliff")).toBe(
      true,
    );
    for (let i = 0; i < 9 / DT && run.awaitingRespawn; i++) s.step();
    expect(run.wings).toBe(false);
    const follow = driver(run.track.custom!, false);
    for (let i = 0; i < 6 / DT; i++) s.step(follow(s));
    expect(run.wings).toBe(true);
    expect(c.flight).toBeGreaterThan(0);
    expect(s.flying).toBe(true);
  }));

it("the flock can catch a stalled winged car", () =>
  race(false, (s) => {
    const c = s.journey.chase!,
      run = s.trackRun!;
    run.wings = true;
    place(s, 0, 142, c.cliff + 88);
    for (let i = 0; i < 7 / DT && s.status === "driving"; i++) s.step();
    expect(s.damageEvents.some((e) => e.source === "pterodactyls")).toBe(true);
  }));

it("escapes through the portal even when shortcuts are off and wins only after the eruption", () =>
  race(false, (s) => {
    const c = s.journey.chase!,
      run = s.trackRun!;
    run.checkpoint = run.track.checkpoints.length - 1;
    run.wings = true;
    place(s, 3, 21, c.goal.z - 95, 27);
    for (let i = 0; i < 5 / DT && !c.escaping; i++) s.step({ throttle: 1 });
    expect(c.escaping).toBe(true);
    expect(run.stars.size).toBe(0);
    expect(
      new Vector3().copy(s.body.translation()).distanceTo(c.goal),
    ).toBeLessThan(1);
    s.run(ERUPTION + 1.5);
    expect(run.status).toBe("running");
    s.run(4);
    expect(run.status).toBe("completed");
  }));

for (const rail of [true, false]) {
  const name = rail ? "locomotive" : "raptors";
  it(
    name + " travel at 75 HUD mph from launch and reach the start at 1.5s",
    () =>
      race(rail, (s) => {
        const c = s.journey.chase!;
        expect(c.lead).toBeCloseTo(-31.25);
        s.run(1, { brake: 1 });
        expect(c.lead).toBeCloseTo(-31.25 + 75 / 3.6, 3);
        expect(c.capture).toBeUndefined();
        s.run(0.5, { brake: 1 });
        expect(c.lead).toBeCloseTo(0, 2);
        expect(c.capture?.rail).toBe(rail);
        const clock = s.trackRun!.elapsed;
        s.run(0.87, { throttle: 1 });
        expect(s.trackRun!.elapsed).toBe(clock);
        if (rail) expect(s.body.translation().y).toBeGreaterThan(4);
        else
          expect(
            s.damageEvents.filter((e) => e.source === "velociraptors-part"),
          ).toHaveLength(1);
        s.run(2.1);
        expect(s.status).toBe("wrecked");
      }),
  );
  it(
    name +
      " follow through the shortcut after the car with the same pursuit gap",
    () =>
      race(rail, (s) => {
        const c = s.journey.chase!,
          p = s.portals.entries[0];
        s.trackRun!.checkpoint = 2;
        s.magicPortals = true;
        place(s, p.x, 2, p.z - 2, 28);
        s.run(0.2, { throttle: 1 });
        const trip = s.portals.trip!;
        const gap = c.gap;
        expect(trip.pursuer?.z).toBeLessThan(p.z);
        s.run(0.65);
        expect(trip.carScale).toBe(0);
        expect(trip.creatureScale).toBe(1);
        s.run(0.95);
        expect(trip.creatureScale).toBe(0);
        s.run(0.78);
        expect(trip.arrived).toBe(true);
        expect(trip.carScale).toBe(1);
        expect(trip.creatureScale).toBe(0);
        expect(c.lead).toBeCloseTo(s.body.translation().z - gap);
        s.run(0.7);
        expect(trip.creatureScale).toBe(1);
        expect(c.gap).toBe(gap);
        s.run(0.66, { throttle: 1 });
        expect(s.portals.trip).toBeUndefined();
        expect(s.trackRun!.checkpoint).toBe(3);
        expect(s.status).toBe("driving");
      }),
  );
}
for (const sky of [false, true]) {
  it(
    "tears off four parts before breaking the car " +
      (sky ? "in flight" : "on the grass"),
    () =>
      race(false, (s) => {
        const run = s.trackRun!,
          c = s.journey.chase!;
        if (sky) run.wings = true;
        place(s, sky ? 0 : 24, sky ? 65 : 2, sky ? c.cliff + 90 : 91);
        s.run(3.9, { brake: 1 });
        const attack = c.capture!;
        expect(attack.air).toBe(sky);
        if (!sky) {
          expect(attack.origin.x).toBeGreaterThan(16);
          expect(c.verge(1, attack.origin.z)).toBe(1);
        }
        const source = sky ? "pterodactyls" : "velociraptors";
        const stripped = s.damageEvents
          .filter((e) => e.source === source + "-part")
          .map((e) => e.part);
        expect(new Set(stripped).size).toBe(4);
        for (const id of stripped) expect(s.parts.get(id)!.body).toBeDefined();
        expect(s.status).toBe("driving");
        s.run(0.4);
        expect(s.status).toBe("wrecked");
        expect(run.lives).toBe(1);
        expect(s.damageEvents.some((e) => e.source === source)).toBe(true);
        s.run(3.6, { throttle: 1 });
        expect(c.capture).toBeUndefined();
        expect(s.status).toBe("driving");
      }),
  );
}

it("accepts a flight through the outer third of the enlarged portal", () =>
  race(false, (s) => {
    const run = s.trackRun!,
      c = s.journey.chase!;
    run.checkpoint = run.track.checkpoints.length - 1;
    run.wings = true;
    place(s, 21, c.goal.y + 15, c.goal.z - 0.3, 28);
    s.run(0.25, { throttle: 1 });
    expect(c.escaping).toBe(true);
    expect(c.finishRadius).toBeCloseTo(30.96);
  }));

it("thundercloud exposure costs 30% and one part per strike with independent 0.3–1s intervals", () =>
  race(false, (s) => {
    const c = s.journey.chase!,
      storms = c.storms!;
    const cell = storms.cells[0];
    const outside = cell.clone();
    outside.x -= 22;
    let previous = 0,
      count = 0;
    // Keep a stationary target inside to sample successive strikes without
    // the flight controller or the pursuing flock ending the exposure early.
    for (let i = 1; i <= 3 / DT && count < 3; i++) {
      c.elapsed += DT;
      storms.step(s, cell);
      expect(storms.inside).toBe(cell);
      if (storms.playerStrike?.at !== c.elapsed) continue;
      expect(i - previous).toBeGreaterThanOrEqual(0.3 / DT);
      expect(i - previous).toBeLessThanOrEqual(1 / DT);
      previous = i;
      count++;
      expect(s.integrity).toBeCloseTo(1 - 0.3 * count);
      expect(
        s.damageEvents.filter((e) => e.source === "thundercloud-part"),
      ).toHaveLength(count);
    }
    expect(count).toBe(3);
    for (let i = 0; i < 2 / DT; i++) storms.step(s, outside);
    expect(storms.inside).toBeUndefined();
    expect(s.integrity).toBeCloseTo(0.1);
  }));
it("a bird inside the cloud can be struck while the car stays clear, then its slot refills", () =>
  race(false, (s) => {
    const c = s.journey.chase!,
      storms = c.storms!;
    const cell = storms.cells[0],
      car = cell.clone();
    car.x -= 22;
    c.flight = 5;
    c.lead = cell.z + 8;
    c.height = cell.y;
    c.x = car.x;
    for (let i = 0; i < 1 / DT && !storms.fallen.size; i++) {
      c.elapsed += DT;
      storms.step(s, car);
    }
    expect(storms.fallen.size).toBe(1);
    expect(storms.birdStrike!.cell).toBe(cell);
    expect(s.integrity).toBe(1);
    c.lead = cell.z + 70;
    for (let i = 0; i < 4 / DT; i++) {
      c.elapsed += DT;
      storms.step(s, car);
    }
    expect(storms.fallen.size).toBe(0);
  }));
