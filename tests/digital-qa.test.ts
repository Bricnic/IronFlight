import { beforeAll, describe, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

const DIGITAL_IDS = [
  "custom:circuit-breaker",
  "custom:memory-leak",
  "custom:firewall-frenzy",
  "custom:corrupted-sector",
  "custom:fatal-exception",
  "custom:kernel-panic",
] as const;

const LETHAL = ["firewall-gate", "antivirus-sweeper", "glitch-mortar"];
const UNIQUE_SMASH = ["data-chip", "pixel-cube"];
const SMASHABLE = ["sign", "barrel", ...UNIQUE_SMASH];

function prefs(id: string) {
  return (officialFileTracks.find((t) => t.id === id)!.custom!.prefabs as any[]);
}

function distToRoute(x: number, z: number, route: number[][]) {
  let best = Infinity;
  for (let i = 0; i < route.length - 1; i++) {
    const [ax, az] = route[i], [bx, bz] = route[i + 1];
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

describe("digital collection constraints", () => {
  it("ramps lethals 1..6 with at least half blocking the drive line", () => {
    DIGITAL_IDS.forEach((id, i) => {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const lethals = prefs(id).filter((p) => LETHAL.includes(p.kind));
      expect(lethals.length, `${id} lethal count`).toBe(i + 1);
      // Course centerline from spawn + checkpoints.
      const line = [{ x: 0, z: -20 }, ...(track.custom!.checkpoints as any[])]
        .map((p) => [p.x, p.z]);
      const blocking = lethals.filter(
        (p) => distToRoute(p.x, p.z, line) < 9,
      ).length;
      expect(blocking / lethals.length, `${id} blocking share`).toBeGreaterThanOrEqual(0.5);
    });
  });

  it("stages 5+ smashables per level with a collection-unique novelty", () => {
    for (const id of DIGITAL_IDS) {
      const smash = prefs(id).filter((p) => SMASHABLE.includes(p.kind));
      expect(smash.length, `${id} smashable count`).toBeGreaterThanOrEqual(5);
      const novel = smash.filter((p) => UNIQUE_SMASH.includes(p.kind));
      expect(novel.length, `${id} unique novelty`).toBeGreaterThanOrEqual(1);
    }
  });

  it("requires jumps: a ramp gap per level, two in Fatal Exception", () => {
    for (const id of DIGITAL_IDS) {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const ramps = (track.custom!.solids as any[]).filter((s) => s.kind === "ramp");
      // Corrupted Sector also climbs to the rack deck on a ramp.
      const need = id === "custom:fatal-exception" ? 2 : 1;
      expect(ramps.length, `${id} jump ramps`).toBeGreaterThanOrEqual(need);
    }
  });

  it("keeps every gold star off the naive straight line", () => {
    for (const id of DIGITAL_IDS) {
      const star = prefs(id).find((p) => p.kind === "gold-star")!;
      // Every Digital spawn faces +Z from x=0: the naive line is x=0, y=2.
      // Corrupted Sector's star hangs over its jump gap instead (only reachable mid-flight).
      const offLine = Math.abs(star.x) >= 6 || (star.y ?? 2) > 4;
      expect(offLine, `${id} star offset`).toBe(true);
    }
  });

  it("varies prefab scale across every level", () => {
    for (const id of DIGITAL_IDS) {
      const scaled = prefs(id).filter((p) => p.scale !== undefined && p.scale !== 1);
      expect(scaled.length, `${id} scaled prefabs`).toBeGreaterThanOrEqual(2);
    }
  });

  it("turns every level (no straight-line courses)", () => {
    for (const id of DIGITAL_IDS) {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const pts = [{ x: 0, z: -20 }, ...(track.custom!.checkpoints as any[])];
      let maxTurn = 0;
      for (let i = 1; i < pts.length - 1; i++) {
        const a = Math.atan2(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
        const b = Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
        let d = Math.abs(b - a) % (Math.PI * 2);
        if (d > Math.PI) d = Math.PI * 2 - d;
        maxTurn = Math.max(maxTurn, d);
      }
      expect(maxTurn, `${id} max turn`).toBeGreaterThan(0.3);
    }
  });
});

describe("digital naive-line QA", () => {
  for (const id of DIGITAL_IDS) {
    it(`naive full throttle does not beat ${id}`, () => {
      registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
      const sim = new Simulation();
      try {
        sim.startTrack(id);
        for (let i = 0; i < 150 / DT && sim.trackRun!.status === "running"; i++)
          sim.step({ steer: 0, throttle: 1, brake: 0 });
        const run = sim.trackRun!;
        const pristine =
          run.status === "completed" &&
          sim.damageEvents.length === 0;
        expect(pristine, `${id} naive must not complete pristine`).toBe(false);
      } finally {
        sim.dispose();
      }
    });
  }
});
