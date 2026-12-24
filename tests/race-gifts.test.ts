import { beforeAll, it, expect } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import { officialFileTracks, officialTracks } from "../src/official-levels";
import { slab } from "../src/road-surface";
import { TrackRun } from "../src/track-run";
import { registerCustomTrack } from "../src/custom-level";
import positions from "../src/race-gifts.json";
beforeAll(initPhysics);
it("reserves rings for arena pickups and physical finish gates", () => {
  for (const track of officialTracks) {
    for (const p of track.collectibles) {
      const kind = p.kind ?? "ring";
      expect(
        kind === "gift" || (kind === "ring" && track.mode === "arena"),
        track.id,
      ).toBe(true);
    }
    if (track.mode !== "arena")
      expect(track.rings?.some((r) => !r.goal) ?? false, track.id).toBe(false);
  }
});
it("places distinct gifts on race routes, including both Stormfall Canyon branches", () => {
  for (const track of officialTracks) {
    const r = new TrackRun(track),
      b = r.gifts.boxes;
    const expected = track.id === "custom:stormfall-canyon" ? 11 : 5;
    expect(b.length, track.id).toBe(track.mode === "race" ? expected : 0);
    if (track.mode !== "race") continue;
    expect(positions).toHaveProperty(track.id);
    expect(new Set(b.map((p) => [p.x, p.y, p.z].join())).size, track.id).toBe(
      expected,
    );
    r.step(4.99, b[0], b[0], 1);
    expect(r.gifts.count).toBe(0);
    for (const box of b) r.step(0.1, box, box, 1);
    expect(r.gifts.count, track.id).toBe(expected);
  }
});
it("keeps the bottom ribbon of every official gift clear of the road, including on banked turns", () => {
  const buried: string[] = [];
  for (const track of officialFileTracks) {
    const level = track.custom!;
    const floors = level.solids
      .filter(
        (s) =>
          ["road", "ground", "tile", "ramp"].includes(s.kind) &&
          s.enableHitbox !== false,
      )
      .map(slab);
    for (const g of new TrackRun(track).gifts.all) {
      const size = g.size ?? 1;
      // Sweep out to the spinning lid corners. Exclude elevated overpasses.
      let highest = -Infinity;
      for (let i = -1; i < 32; i++) {
        const radius = i < 0 ? 0 : 2 * size,
          a = (i * Math.PI) / 16;
        for (const floor of floors) {
          const top = floor(
            g.x + radius * Math.cos(a),
            g.z + radius * Math.sin(a),
          );
          if (top < g.y + 1.3 * size) highest = Math.max(highest, top);
        }
      }
      if (highest >= g.y - 1.17 * size)
        buried.push(
          `${track.name} (${g.x}, ${g.z}) bottom ${g.y - 1.17 * size} floor ${highest}`,
        );
    }
  }
  expect(buried).toEqual([]);
});
it("repairs once at five, restoring exactly one lost part and its collider", () => {
  const track = officialTracks.find(
    (t) => t.id === "custom:birthday-cake-circuit",
  )!;
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.startTrack(track.id);
    sim.applyHazardDamage("test", 0.54, { random: 2 });
    const lost = () => [...sim.parts.values()].filter((p) => p.body);
    expect(lost()).toHaveLength(2);
    const before = sim.integrity,
      run = sim.trackRun!;
    run.elapsed = 6;
    for (const box of run.gifts.boxes) {
      Object.assign(box, sim.body.translation());
      sim.step({});
    }
    expect(run.gifts.count).toBe(5);
    expect(lost()).toHaveLength(1);
    expect(sim.integrity).toBeGreaterThanOrEqual(before + 0.1999);
    const repaired = sim.parts.get(run.gifts.restored!.part)!;
    expect(repaired.body).toBeUndefined();
    expect(repaired.collider?.isValid()).toBeTruthy();
    const after = sim.integrity;
    sim.step({});
    expect(sim.integrity).toBe(after);
    expect(lost()).toHaveLength(1);
  } finally {
    sim.dispose();
  }
});
