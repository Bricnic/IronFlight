import { beforeAll, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { DROP_TIME, ERUPTION } from "../src/journeys/chase";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";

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
        expect(c.gap).toBe(c.maxGap);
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
    s.run(1.1, { brake: 1 });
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
    s.run(6, { throttle: 1 });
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
