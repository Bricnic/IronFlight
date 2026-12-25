import { beforeAll, expect, it } from "vitest";
import {
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Quaternion,
  Vector3,
} from "three";
import { HornetView } from "../src/journeys/hornet-view";
import { driver } from "./journey-driver";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { HORNET_SPEED, SNAP, STING } from "../src/journeys/hornets";
import { MS_TO_GAME_MPH } from "../src/vehicles";

beforeAll(initPhysics);
function race(test: (s: Simulation) => void) {
  const track = officialFileTracks.find(
    (t) => t.name === "Glowcap Hollow Nightmare",
  )!;
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 2);
    test(s);
  } finally {
    s.dispose();
  }
}

it("flies at 70 mph from two seconds back and collapses the car on one synchronized sting", () =>
  race((s) => {
    const h = s.journey.hornets!,
      run = s.trackRun!;
    const start = h.lead;
    s.run(1);
    expect((h.lead - start) * MS_TO_GAME_MPH).toBeCloseTo(70);
    expect(h.gap).toBeCloseTo(HORNET_SPEED, 1);
    s.run(1 - 2 * DT);
    expect(h.sting).toBe(-1);
    s.run(4 * DT);
    expect(h.sting).toBeGreaterThanOrEqual(0);
    const elapsed = run.elapsed;
    s.run(STING - 0.05);
    expect(run.elapsed).toBe(elapsed);
    expect(s.integrity).toBe(1);
    s.run(0.08);
    expect(s.status).toBe("wrecked");
    expect([...s.parts.values()].every((p) => !!p.body)).toBe(true);
    expect(s.damageEvents.filter((d) => d.source === "hornets")).toHaveLength(
      1,
    );
    for (let i = 0; i < 9 / DT && run.awaitingRespawn; i++) s.step();
    expect(run.lives).toBe(1);
    expect(h.sting).toBe(-1);
    expect(h.gap).toBeCloseTo(2 * HORNET_SPEED);
  }));

it("holds the win until the truck lands and the trap swallows the hornets", () =>
  race((s) => {
    const h = s.journey.hornets!,
      run = s.trackRun!;
    const origin = h.trap.origin,
      basis = h.trap.basis;
    const start = new Vector3(0, 5.2, -50).applyQuaternion(basis).add(origin);
    s.body.setTranslation(start, true);
    s.previousPosition.copy(start);
    s.body.setRotation(basis, true);
    s.body.setLinvel(new Vector3(0, 0, 30).applyQuaternion(basis), true);
    run.checkpoint = run.track.checkpoints.length - 1;
    s.journey.restore(s);
    const jaw = h.trap.pieces[0],
      open = jaw.world.y;
    for (let i = 0; i < 6 / DT && h.jump < 0; i++) s.step({ throttle: 1 });
    expect(h.jump).toBeGreaterThanOrEqual(0);
    expect(h.feast).toBe(-1);
    for (let i = 0; i < 4 / DT && h.feast < 0; i++) s.step();
    expect(h.feast).toBe(0);
    expect(run.checkpoint).toBe(run.track.checkpoints.length);
    expect(s.body.translation().y).toBeLessThan(-3);
    s.run(SNAP - 0.01);
    expect(jaw.world.y).toBeCloseTo(open);
    s.run(0.3);
    expect(jaw.world.y).toBeGreaterThan(open + 5);
    expect(run.status).toBe("running");
    s.run(1.3);
    expect(run.status).toBe("completed");
  }));

it("eases behind the truck, interpolates frames and resets at teleports", () =>
  race((s) => {
    const h = s.journey.hornets!,
      camera = new PerspectiveCamera();
    const car = new Vector3().copy(s.body.translation());
    const bearing = (alpha = 1) => {
      h.camera(camera, car, alpha);
      const behind = car.clone().sub(camera.position);
      return Math.atan2(behind.x, behind.z);
    };
    const start = bearing();
    s.body.setRotation(
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 1.1),
      true,
    );
    h.before(s);
    expect(bearing(0)).toBeCloseTo(start);
    expect(bearing(0.5)).toBeCloseTo((start + bearing()) / 2, 6);
    expect(bearing()).toBeGreaterThan(start);
    for (let i = 0; i < 120; i++) {
      const last = bearing();
      h.before(s);
      expect(bearing() - last).toBeLessThanOrEqual(2 * DT + 1e-6);
    }
    expect(bearing()).toBeCloseTo(1.1, 1);
    const gate = s.courseTrack!.custom!.checkpoints[2];
    h.relocate(gate);
    expect(bearing(0)).toBeCloseTo(gate.yaw!, 2);
    expect(bearing()).toBeCloseTo(gate.yaw!, 2);
  }));

it(
  "draws the swarm through both portals after the truck and preserves the pursuit gap",
  () =>
    race((s) => {
      s.magicPortals = true;
      const drive = driver(s.courseTrack!.custom!, true);
      for (let i = 0; i < 30 / DT && !s.portals.trip; i++) s.step(drive(s));
      const h = s.journey.hornets!,
        trip = s.portals.trip!,
        gap = h.gap;
      expect(trip.swarm).toBe(true);
      const view = new HornetView();
      const bodies = view.children[0] as InstancedMesh;
      const frame = (age: number) => {
        while (trip.age < age && s.portals.trip) s.step();
        view.update(h, new Vector3().copy(s.body.translation()), trip, s.time);
        const transform = new Matrix4();
        bodies.getMatrixAt(0, transform);
        return {
          distance: new Vector3()
            .setFromMatrixPosition(transform)
            .distanceTo(trip.center),
          scale: transform.getMaxScaleOnAxis(),
        };
      };
      try {
        const following = frame(0.67);
        expect(trip.carScale).toBe(0);
        expect(following.distance).toBeGreaterThan(8);
        expect(frame(1.22).distance).toBeLessThan(following.distance / 2);
        expect(frame(1.78).scale).toBe(0);
        const alone = frame(trip.transferTime + 0.58);
        expect(trip.carScale).toBe(1);
        expect(alone.scale).toBe(0);
        expect(alone.distance).toBeLessThan(0.001);
        const emerging = frame(trip.transferTime + 0.99);
        expect(emerging.scale).toBeGreaterThan(0);
        expect(emerging.distance).toBeLessThan(gap / 2);
        const back = frame(trip.duration - 0.04);
        expect(back.scale).toBeGreaterThan(emerging.scale);
        expect(back.distance).toBeGreaterThan(gap * 0.85);
        expect(h.gap).toBeCloseTo(gap);
        s.run(0.1, { throttle: 1 });
        expect(s.portals.trip).toBeUndefined();
        expect(s.trackRun!.checkpoint).toBe(2);
        expect(s.status).toBe("driving");
      } finally {
        view.dispose();
      }
    }),
  30000,
);
