import { readFileSync } from "node:fs";
import { CameraCollision } from "../src/camera-collision";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { prefabLightSettings } from "../src/prefab-lights";
import { Simulation, initPhysics } from "../src/simulation";
import { scanLevel } from "../scripts/level-zfight.mjs";
import { DT } from "../src/clock";

const courses = officialFileTracks.filter((t) =>
  t.sourceFile.includes("/magical-mines/"),
);
beforeAll(initPhysics);
it("ships eight descents with clipped turns, full-width jumps and staggered hazards", () => {
  expect(courses).toHaveLength(8);
  const jumps = [];
  for (const [n, t] of courses.entries()) {
    const l = t.custom!;
    expect(scanLevel(l).suspects, t.name).toEqual([]);
    expect(l.checkpoints.at(-1)!.y).toBeLessThanOrEqual(-100);
    expect(!!l.forceNight).toEqual(n !== 0);
    const lanes = l.solids.filter(
      (s) => s.kind === "road" || s.kind === "ramp",
    );
    const changes = lanes.map((p, i) =>
      i ? Math.abs((p.yaw ?? 0) - (lanes[i - 1].yaw ?? 0)) : 0,
    );
    expect(Math.max(...changes)).toBeLessThan(Math.PI / 18);
    expect(
      changes.filter((x, i) => x && !changes[i - 1]).length,
    ).toBeGreaterThanOrEqual(Math.ceil((n === 7 ? 180 : 120 + n * 30) / 20));
    const offset = (p: { x: number; z: number }) =>
      Math.min(
        ...lanes.map((r) => {
          const dx = p.x - r.x,
            dz = p.z - r.z,
            c = Math.cos(r.yaw ?? 0),
            s = Math.sin(r.yaw ?? 0);
          return Math.hypot(
            dx * c - dz * s,
            Math.max(0, Math.abs(dx * s + dz * c) - r.d / 2),
          );
        }),
      );
    const nitro = l.prefabs.filter((p) => p.kind === "nitro-barrel");
    expect(nitro.length).toBeGreaterThan(1);
    expect(nitro.filter((p) => offset(p) < 2).length).toBe(nitro.length / 2);
    const stars = l.prefabs.filter((p) => p.kind === "gold-star");
    expect(stars).toHaveLength(1);
    expect(offset(stars[0])).toBeCloseTo(9, 2);
    const star = stars[0],
      lane = lanes.at(-1)!;
    const left =
      (star.x - lane.x) * Math.cos(lane.yaw ?? 0) -
      (star.z - lane.z) * Math.sin(lane.yaw ?? 0);
    const hint = readFileSync("secret_hints.txt", "utf8")
      .split("\n")
      .find((s) => s.startsWith(t.name + ":"));
    // A gift may be on the opposite side. Check only the star clue.
    const starHint = hint?.split("Gold star — ")[1];
    expect(starHint, t.name).toMatch(left > 0 ? /\bleft\b/ : /\bright\b/);
    const shafts = l.solids.filter((s) => s.script === "shaft.ts");
    for (const s of shafts) {
      const bottom = s.y - s.h / 2;
      expect(l.fallY).toBeLessThan(bottom);
      const walls = l.solids.filter(
        (w) => w.id.startsWith(s.id + "-") && w.kind === "barrier",
      );
      expect(walls).toHaveLength(4);
      for (const wall of walls) {
        const lowerLip =
          s.id.startsWith("chasm-") && wall.id.endsWith("-end-1");
        expect(wall.y - wall.h / 2).toBeLessThan(bottom);
        expect(wall.y + wall.h / 2).toBeGreaterThan(
          s.y + s.h / 2 + 3 - 1.2 - (lowerLip ? 5.2 : 0),
        );
      }
    }
    const gaps = shafts.filter((s) => s.id.startsWith("chasm-"));
    expect(gaps.length).toBeGreaterThanOrEqual(1);
    jumps.push(gaps.length);
    for (const s of gaps) {
      expect(s.w).toBeGreaterThan(29);
      expect(s.d).toBeGreaterThan(11);
      expect(s.h).toBeGreaterThan(80);
    }
    const lights = l.prefabs.filter((p) => p.kind === "mine-torch");
    expect(lights.length % 2).toBe(0);
    expect(prefabLightSettings(lights[0]).lumens / (4 * Math.PI)).toBeCloseTo(
      15000,
    );
    // Track the midpoints of opposing sconces through both curves and slopes.
    let prev;
    for (let j = 0; j < lights.length; j += 2) {
      const a = lights[j],
        b = lights[j + 1];
      const x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2;
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(29, 2);
      expect(
        (b.x - a.x) * Math.sin(a.yaw!) + (b.z - a.z) * Math.cos(a.yaw!),
      ).toBeCloseTo(29, 2);
      if (prev) expect(Math.hypot(x - prev.x, z - prev.z)).toBeCloseTo(20, 0);
      prev = { x, z };
    }
  }
  expect(Math.max(...jumps)).toBeGreaterThanOrEqual(2);
});
it("keeps the camera inside every mine when struck against either side of the gallery", () => {
  for (const t of courses) {
    const solids = t.custom!.solids;
    const camera = new PerspectiveCamera();
    const collision = new CameraCollision();
    const walls = solids.filter(
      (p) => p.kind === "barrier" || p.id.startsWith("vault-"),
    );
    expect(
      walls.every((w) => w.cameraCollision),
      t.name,
    ).toBe(true);
    const lane = solids.find(
      (p) =>
        p.kind === "road" &&
        p.d > 40 &&
        p.w === 30 &&
        [-1, 1].every((side) =>
          solids.some(
            (w) =>
              w.id === p.id.replace("lane-", "wall-") + "-" + side && w.h > 15,
          ),
        ),
    )!;
    const side = new Vector3(Math.cos(lane.yaw!), 0, -Math.sin(lane.yaw!));
    const center = new Vector3(lane.x, lane.y + 3, lane.z);
    for (const sign of [-1, 1]) {
      const car = center.clone().addScaledVector(side, sign * 12);
      camera.position.copy(car).addScaledVector(side, sign * 14);
      camera.position.y += 5;
      collision.constrain(camera, car, solids);
      expect(
        Math.abs(camera.position.clone().sub(center).dot(side)),
        t.name,
      ).toBeLessThan(15);
      expect(camera.position.distanceTo(car)).toBeGreaterThan(4);
    }
  }
});

// Open pits have a fixed landing lip. Plank bridges have a separate
// collapse-and-fall test below, with the deck intact until the wheels arm it.
for (const t of courses)
  for (const shaft of t.custom!.solids.filter(
    (p) => p.script === "shaft.ts" && !p.id.startsWith("bridge-"),
  ))
    it(`keeps control reversing over the lip and catches a later fall in ${t.name} ${shaft.id}`, () => {
      const yaw = shaft.yaw!;
      const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const endWall = t.custom!.solids.find(
        (p) => p.id === shaft.id + "-end-1",
      )!;
      // The shaft lining is tucked 0.95 units into the landing.
      const deck = endWall.y + endWall.h / 2 + 0.95;
      registerCustomTrack(t);
      const s = new Simulation();
      try {
        s.startTrack(t.id);
        const place = (distance: number, y: number) => {
          const pos = new Vector3(shaft.x, y, shaft.z).addScaledVector(
            forward,
            distance,
          );
          s.body.setTranslation(pos, true);
          s.body.setRotation(
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
            true,
          );
          s.body.setLinvel(new Vector3(), true);
          s.body.setAngvel(new Vector3(), true);
          s.previousPosition.copy(pos);
        };
        const contact = shaft.d / 2 + 1.8;
        place(contact + 0.15, deck + 2);
        s.run(0.4, { throttle: -0.25 });
        const edge = new Vector3().copy(s.body.translation());
        expect(edge.clone().sub(shaft).dot(forward)).toBeLessThan(contact);
        expect(edge.y).toBeGreaterThan(deck);
        expect(s.scripts.shaft).toBeUndefined();
        s.run(0.6, { throttle: 1 });
        expect(
          new Vector3().copy(s.body.translation()).sub(edge).dot(forward),
        ).toBeGreaterThan(1);

        place(0, deck);
        s.run(0.2);
        expect(s.scripts.shaft).toBeUndefined();
        s.run(0.85);
        expect(s.scripts.shaft?.trigger.id).toBe(shaft.id);
        s.run(3);
        expect(s.damageEvents.some((e) => e.source === "shaft")).toBe(true);
      } finally {
        s.dispose();
      }
    }, 30000);

for (const t of courses)
  it(
    "cannot coast straight through " + t.name,
    () => {
      registerCustomTrack(t);
      const s = new Simulation();
      try {
        s.startTrack(t.id);
        for (let i = 0; i < 320 / DT && s.trackRun!.status === "running"; i++)
          s.step({ throttle: 1, steer: 0 });
        console.log(
          "Straight",
          t.name,
          s.trackRun!.elapsed.toFixed(2),
          s.trackRun!.status,
          s.trackRun!.checkpoint,
        );
        expect(s.trackRun!.status).not.toBe("completed");
      } finally {
        s.dispose();
      }
    },
    150000,
  );

for (const t of courses) {
  const l = t.custom!;
  const ramps = l.solids.filter((p) => p.id.startsWith("high-up-"));
  it(
    "provides split lanes and the intended millipede count on " + t.name,
    () => {
      expect(ramps.length).toBeGreaterThanOrEqual(2);
      expect(l.prefabs.filter((p) => p.kind === "rickety-plank")).toHaveLength(
        ramps.length * 12,
      );
      const walls = l.prefabs.filter((p) => p.kind === "millipede-wall");
      if (t === courses[0]) expect(walls).toHaveLength(0);
      else if (t !== courses.at(-1)) {
        expect(
          Math.abs(walls.length - l.checkpoints.length * 3),
        ).toBeLessThanOrEqual(1);
        const openings = l.solids.filter(
          (p) => p.id.startsWith("wall-") && p.id.endsWith("-back"),
        );
        const sides = new Map<string, number[]>();
        for (const p of openings) {
          const [, lane, side] = p.id.match(/^wall-(\d+)-(-?1)-back$/)!;
          sides.set(lane, [...(sides.get(lane) ?? []), Number(side)]);
        }
        expect(openings).toHaveLength(walls.length);
        [...sides.values()].forEach((group, i) =>
          expect(group).toEqual([[1], [-1], [-1, 1]][i % 3]),
        );
      }
      for (const ramp of ramps) {
        const k = ramp.id.slice(8);
        expect(ramp.w).toBe(10);
        // Looking across the low lanes, overlapping side faces must be
        // staggered but every layer must still close against both rims.
        const bridge = (suffix: string) =>
          l.solids.find((p) => p.id === "bridge-" + k + "-" + suffix);
        const floor = bridge("floor")!;
        const pool = bridge("pool");
        for (const side of [-1, 1]) {
          const rim = bridge("rim-" + side)!;
          const center = Math.hypot(rim.x - floor.x, rim.z - floor.z);
          const end = bridge("end-" + side)!;
          const edges = [ramp.w / 2, center + rim.w / 2, end.w / 2, floor.w / 2];
          if (pool) edges.push(pool.w / 2);
          edges.push(center - rim.w / 2);
          for (let i = 1; i < edges.length; i++)
            expect(edges[i - 1] - edges[i], end.id).toBeGreaterThan(0.01);
        }
        const lows = l.solids.filter((p) => p.id.startsWith("low-" + k + "-"));
        expect(lows).toHaveLength(2);
        for (const lane of lows) {
          expect(lane.w).toBe(10);
          const hazards = l.prefabs.filter((p) =>
            p.id.startsWith("low-hazard-" + lane.id.slice(4) + "-"),
          );
          expect(hazards.map((p) => p.kind)).toEqual([
            "tnt-pile",
            "mole-hole",
            "tnt-pile",
            "mine-rubble",
            "tnt-pile",
            "mole-hole",
            "tnt-pile",
          ]);
        }
      }
    },
  );
  for (const ramp of ramps) {
    const id = "bridge-" + ramp.id.slice(8);
    const shaft = l.solids.find((p) => p.id === id);
    const lava = l.solids.find((p) => p.id === id + "-pool");
    it(
      "drops a stopped car through " +
        id +
        " into " +
        (lava ? "lava" : "a shaft") +
        " on " +
        t.name,
      () => {
        expect(Boolean(shaft)).not.toBe(Boolean(lava));
        const pit = (shaft ?? lava)!;
        registerCustomTrack(t);
        const s = new Simulation();
        try {
          s.startTrack(t.id);
          const y =
            ramp.y +
            (ramp.h / 2) * Math.cos(ramp.angle!) -
            (ramp.d / 2) * Math.sin(ramp.angle!);
          s.body.setTranslation({ x: pit.x, y: y + 2, z: pit.z }, true);
          s.body.setRotation(
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ramp.yaw!),
            true,
          );
          s.previousPosition.copy(s.body.translation());
          s.run(0.45);
          expect(s.fragileIce.tiles.some((tile) => tile.armed)).toBe(true);
          expect(s.scripts.shaft).toBeUndefined();
          expect(s.body.translation().y).toBeGreaterThan(y);
          s.run(0.4);
          expect(s.fragileIce.tiles.some((tile) => tile.shattered)).toBe(true);
          s.run(3.4);
          if (shaft)
            expect(s.damageEvents.some((e) => e.source === "shaft")).toBe(true);
          else expect(s.parts.get("chassis-front")?.lava).toBeDefined();
          expect(s.status).toBe("wrecked");
        } finally {
          s.dispose();
        }
      },
      30000,
    );
  }
}

it("repeats left, right, both across nine evenly spaced Nightmare encounters", () => {
  const t = courses.find((t) => t.name === "Magical Mines Nightmare")!;
  const walls = t.custom!.prefabs.filter((p) => p.kind === "millipede-wall");
  expect(walls).toHaveLength(12);
  registerCustomTrack(t);
  const s = new Simulation();
  try {
    s.startTrack(t.id);
    const encounters: string[][] = [];
    let distance = 0,
      last = 0;
    for (const lane of t.custom!.solids) {
      if (lane.kind !== "road" && lane.kind !== "ramp") continue;
      const yaw = lane.yaw ?? 0;
      const length = lane.d * Math.cos(lane.angle ?? 0);
      const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const left = new Vector3(forward.z, 0, -forward.x);
      const here = walls.filter((p) => {
        const offset = new Vector3(p.x - lane.x, 0, p.z - lane.z);
        return (
          Math.abs(Math.abs(offset.dot(left)) - 16.44) < 0.01 &&
          Math.abs(offset.dot(forward)) < length / 2
        );
      });
      if (here.length) {
        const along = new Vector3(
          here[0].x - lane.x,
          0,
          here[0].z - lane.z,
        ).dot(forward);
        const station = distance + length / 2 + along;
        expect(station - last).toBeGreaterThan(450);
        expect(station - last).toBeLessThan(650);
        last = station;
        const center = new Vector3().copy(lane).addScaledVector(forward, along);
        center.y = here[0].y! + 4;
        const sides = here.map((p) => {
          const offset = new Vector3(p.x - center.x, 0, p.z - center.z);
          expect(offset.dot(forward)).toBeCloseTo(0, 3);
          return offset.dot(left) > 0 ? "left" : "right";
        });
        encounters.push(sides.sort());
        s.body.setTranslation(center, true);
        const before = s.mines.broken.size;
        s.mines.step(s);
        expect(s.mines.broken.size - before).toBe(here.length);
      }
      distance += length;
    }
    const cycle = [["left"], ["right"], ["left", "right"]];
    expect(encounters).toEqual([...cycle, ...cycle, ...cycle]);
  } finally {
    s.dispose();
  }
});

it("holds the Nightmare boulders on slopes and releases them across the lane", () => {
  const t = courses.at(-1)!;
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  const rocks = s.dungeon.mechanisms.filter((m) => m.h.kind === "boulder");
  expect(rocks.length).toBeGreaterThan(0);
  s.run(4);
  for (const rock of rocks) {
    const pos = rock.body!.translation();
    expect(Math.hypot(pos.x - rock.h.x, pos.z - rock.h.z)).toBeLessThan(0.25);
    expect(rock.triggered).toBe(false);
  }
  const r = rocks[0],
    p = r.body!.translation(),
    a = r.h.yaw ?? 0;
  s.body.setTranslation(
    { x: p.x + 8 * Math.sin(a), y: p.y, z: p.z + 8 * Math.cos(a) },
    true,
  );
  s.step();
  expect(r.triggered).toBe(true);
  const v = r.body!.linvel();
  expect(v.x * Math.sin(a) + v.z * Math.cos(a)).toBeGreaterThan(17);
  s.dispose();
});

it("gives a Nitro wreck room to rise six truck heights inside a gallery", () => {
  const t = courses[1];
  registerCustomTrack(t);
  const s = new Simulation();
  s.startTrack(t.id);
  const p = t.custom!.prefabs.filter((p) => p.kind === "nitro-barrel")[1];
  s.body.setTranslation({ x: p.x, y: p.y! + 2, z: p.z }, true);
  s.step();
  const front = s.parts.get("chassis-front")!.body!;
  const initial = front.translation().y;
  let highest = initial;
  for (let i = 0; i < 3 / DT; i++) {
    s.step();
    highest = Math.max(highest, front.translation().y);
  }
  s.dispose();
  expect((highest - initial) / 3.81).toBeCloseTo(6, 0);
}, 30000);
