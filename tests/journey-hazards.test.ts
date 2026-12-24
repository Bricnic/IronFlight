import { beforeAll, it, expect } from "vitest";
import { Vector3 } from "three";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { buildRigs, Rig } from "../src/journeys/rig";
import { slab } from "../src/road-surface";

beforeAll(initPhysics);

it("anchors the presses and mail cranes to their floors and sweeps the intended lanes", () => {
  for (const t of officialFileTracks) {
    const l = t.custom!;
    for (const r of buildRigs(
      l.prefabs.filter(
        (p) => p.kind === "mail-crane" || p.kind === "book-press",
      ),
    )) {
      const p = r.p,
        label = t.name + " / " + p.id;
      const surface = (point: Vector3) =>
        l.solids.some(
          (s) =>
            s.kind !== "trigger" &&
            Math.abs(slab(s)(point.x, point.z) - point.y) < 0.002,
        );
      if (p.kind === "book-press") {
        r.pose(1.6 - (p.motion?.phase ?? 0));
        const [press, left, right] = r.pieces;
        for (const step of [press, left, right])
          expect(
            surface(
              step.world
                .clone()
                .addScaledVector(new Vector3(0, 1, 0), (-step.h * r.scale) / 2),
            ),
            label,
          ).toBe(true);
        continue;
      }
      const duration = p.motion?.duration ?? 6.5;
      r.pose(duration / 4 - (p.motion?.phase ?? 0));
      const [cage, , pole] = r.pieces;
      const bottom = pole.world.clone();
      bottom.y -= (pole.h * r.scale) / 2;
      expect(surface(bottom), label).toBe(true);
      const road = l.solids.find(
        (s) =>
          s.kind !== "trigger" &&
          Math.abs(slab(s)(cage.world.x, cage.world.z) - r.origin.y) < 0.002,
      );
      expect(road, label).toBeDefined();
      const dist =
        (cage.world.x - road!.x) * Math.cos(road!.yaw ?? 0) -
        (cage.world.z - road!.z) * Math.sin(road!.yaw ?? 0);
      expect(Math.abs(dist), label).toBeLessThan(0.02);
      expect(cage.live, label).toBe(true);
    }
  }
});

it("has continuous pendulum motion on both sides of each reversal", () => {
  const r = new Rig({
    id: "swing",
    kind: "mail-crane",
    x: 0,
    z: 0,
    motion: { duration: 6, phase: 0.7, mirror: true },
  });
  const [cage, chain] = r.pieces;
  const path = (t: number) => {
    r.pose(t - 0.7);
    const tip = new Vector3(0, chain.h / 2, 0)
      .applyQuaternion(chain.rotation)
      .add(chain.world);
    const end = new Vector3(0, -chain.h / 2, 0)
      .applyQuaternion(chain.rotation)
      .add(chain.world);
    expect(end.distanceTo(cage.world)).toBeLessThan(1e-6);
    expect(tip.distanceTo(new Vector3(-10.8, 15.7, 0))).toBeLessThan(1e-6);
    return cage.world.x;
  };
  for (const t of [0, 3, 6]) {
    expect(path(t - 0.15)).toBeCloseTo(path(t + 0.15));
    expect(Math.abs(path(t - 0.1) - path(t))).toBeGreaterThan(0.01);
    expect(Math.abs(path(t + 0.1) - path(t))).toBeGreaterThan(0.01);
  }
});

for (const [name, kind, time] of [
  ["First Edition", "book-press", 0.8],
  ["Across the Aisle", "mail-crane", 0],
] as const) {
  it(
    "wrecks a car caught by the " + kind + " in " + name,
    () => {
      const t = officialFileTracks.find((t) => t.name === name)!;
      registerCustomTrack(t);
      const s = new Simulation();
      try {
        s.startTrack(t.id, "easy", 1);
        const r = s.journey.rigs.find((r) => r.p.kind === kind)!;
        s.journey.time =
          kind === "mail-crane"
            ? (r.p.motion?.duration ?? 6.5) - (r.p.motion?.phase ?? 0)
            : time;
        r.pose(s.journey.time);
        const p = r.origin.clone();
        if (kind === "mail-crane")
          p.add(new Vector3(10.8 * r.side, 0, 0).applyQuaternion(r.basis));
        p.y += 1.95;
        s.body.setTranslation(p, true);
        s.body.setRotation(r.basis, true);
        s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        for (let i = 0; i < 240 && s.status === "driving"; i++)
          s.step({ brake: 1 });
        expect(s.status).toBe("wrecked");
        expect(s.damageEvents.some((e) => e.source === kind)).toBe(true);
      } finally {
        s.dispose();
      }
    },
    30000,
  );
}
