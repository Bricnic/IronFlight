import { Box3, Matrix4 } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { DT } from "../src/clock";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { geometries, type SceneryProp } from "../src/tours/kit";
import { layout } from "../src/tours/layout";
import { Tour } from "../src/tours/tour";
import { Simulation, initPhysics } from "../src/simulation";

beforeAll(initPhysics);

const EGYPT_IDS = [
  "custom:pharaohs-freeway",
  "custom:scarab-sprint",
  "custom:pyramid-panic",
  "custom:curse-of-anubis",
  "custom:tomb-of-the-sun",
  "custom:sphinx-sprint",
] as const;

const PYRAMIDS = new Set(["custom:pyramid-panic", "custom:curse-of-anubis"]);
const LETHAL = ["sandstone-crusher", "anubis-sweeper", "scarab-mortar"];
const UNIQUE_SMASH = ["canopic-jar", "scarab-idol"];
const SMASHABLE = ["sign", "barrel", ...UNIQUE_SMASH];

function prefs(id: string) {
  return officialFileTracks.find((t) => t.id === id)!.custom!.prefabs;
}

function pyramidProps(id: string) {
  const track = officialFileTracks.find((t) => t.id === id)!;
  return layout(Tour.forTrack(track)!, track).props;
}

// Pyramid scenery is assembled from meshes rather than single scaled prefabs.
function propHeight(prop: SceneryProp) {
  const bounds = new Box3();
  prop.node.updateMatrixWorld(true);
  for (const part of prop.parts) {
    const mesh = geometries[part.shape];
    if (!mesh.boundingBox) mesh.computeBoundingBox();
    const transform = new Matrix4().multiplyMatrices(part.parent.matrixWorld, part.local);
    bounds.union(mesh.boundingBox!.clone().applyMatrix4(transform));
  }
  return bounds.max.y - bounds.min.y;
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

describe("egyptian collection constraints", () => {
  it("guards the route with outdoor hazards or the pyramid's trap corridors", () => {
    EGYPT_IDS.forEach((id, i) => {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const line = [track.spawn, ...track.checkpoints].map((p) => [p.x, p.z]);
      if (PYRAMIDS.has(id)) {
        const tomb = Tour.forTrack(track)!.tomb!;
        const spikes = tomb.traps.filter((s) => s.id.startsWith("spikes-"));
        const arrows = tomb.traps.filter((s) => s.id.startsWith("arrows-"));
        expect(spikes, id).toHaveLength(3);
        expect(arrows, id).toHaveLength(2);
        expect(tomb.mummies, id).toHaveLength(2);
        for (const trap of arrows)
          expect(distToRoute(trap.x, trap.z, line), trap.id).toBeLessThan(trap.w / 2);
        for (const trap of spikes) {
          tomb.step({ x: trap.x, y: 2, z: trap.z }, 0.5, DT);
          expect(tomb.damage, trap.id).toBe(1);
        }
        return;
      }
      const lethals = prefs(id).filter((p) => LETHAL.includes(p.kind));
      expect(lethals.length, `${id} lethal count`).toBe(i + 1);
      const blocking = lethals.filter(
        (p) => distToRoute(p.x, p.z, line) < 9,
      ).length;
      expect(blocking / lethals.length, `${id} blocking share`).toBeGreaterThanOrEqual(0.5);
    });
  });

  it("stages 5+ smashables per level with a collection-unique novelty", () => {
    for (const id of EGYPT_IDS) {
      if (PYRAMIDS.has(id)) {
        // The tomb builds its own breakable treasure chests in five chambers.
        const chests = pyramidProps(id).filter((p) => p.label === "Treasure");
        expect(chests, id).toHaveLength(10);
        for (const chest of chests) expect(chest.mode, chest.id).toBe("destructible");
        continue;
      }
      const smash = prefs(id).filter((p) => SMASHABLE.includes(p.kind));
      expect(smash.length, `${id} smashable count`).toBeGreaterThanOrEqual(5);
      const novel = smash.filter((p) => UNIQUE_SMASH.includes(p.kind));
      expect(novel.length, `${id} unique novelty`).toBeGreaterThanOrEqual(1);
    }
  });

  it("requires jumps: a ramp gap per level, two in Tomb of the Sun", () => {
    for (const id of EGYPT_IDS) {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const ramps = track.custom!.solids.filter((s) => s.kind === "ramp");
      // Curse of Anubis also climbs to the pyramid deck on a ramp.
      const need = id === "custom:tomb-of-the-sun" ? 2 : 1;
      expect(ramps.length, `${id} jump ramps`).toBeGreaterThanOrEqual(need);
    }
  });

  it("keeps every gold star off the naive straight line", () => {
    for (const id of EGYPT_IDS) {
      const star = prefs(id).find((p) => p.kind === "gold-star")!;
      // Every Egyptian spawn faces +Z from x=0: the naive line is x=0, y=2.
      // Curse of Anubis' star hangs over its jump gap instead (only reachable mid-flight).
      const offLine = Math.abs(star.x) >= 6 || (star.y ?? 2) > 4;
      expect(offLine, `${id} star offset`).toBe(true);
    }
  });

  it("varies outdoor prefab scale and towers the tomb statues over their treasure", () => {
    for (const id of EGYPT_IDS) {
      if (PYRAMIDS.has(id)) {
        const props = pyramidProps(id);
        const statues = props.filter((p) => p.label === "Statue");
        const chests = props.filter((p) => p.label === "Treasure");
        expect(statues, id).toHaveLength(10);
        expect(chests, id).toHaveLength(10);
        const tallestChest = Math.max(...chests.map(propHeight));
        expect(tallestChest, id).toBeGreaterThan(2);
        for (const statue of statues)
          expect(propHeight(statue), statue.id).toBeGreaterThan(4 * tallestChest);
        continue;
      }
      const scaled = prefs(id).filter((p) => (p.scale ?? 1) * (p.resizeScale ?? 1) !== 1);
      expect(scaled.length, `${id} scaled prefabs`).toBeGreaterThanOrEqual(2);
    }
  });

  it("turns every level (no straight-line courses)", () => {
    for (const id of EGYPT_IDS) {
      const track = officialFileTracks.find((t) => t.id === id)!;
      const pts = [track.spawn, ...track.checkpoints];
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

describe("egyptian naive-line QA", () => {
  for (const id of EGYPT_IDS) {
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
