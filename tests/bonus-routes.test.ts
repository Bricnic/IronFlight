import { it, beforeAll, expect } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";

beforeAll(initPhysics);
it("can drive through every optional explosive lane, bridge and jump and leave alive", () => {
  const s = new Simulation();
  for (const t of officialFileTracks) {
    const charges = t.custom!.prefabs.filter((p) =>
      p.id.startsWith("bonus-charge-"),
    );
    if (!charges.length) continue;
    registerCustomTrack(t);
    const yaw = charges[0].yaw!,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const boards = t.custom!.prefabs.filter((p) =>
      p.id.startsWith("bonus-board-"),
    ).length;
    const dist = boards === 5 ? 39 : boards === 1 ? 31 : 24;
    const speed = boards === 1 ? 15 : 17;
    s.startTrack(t.id);
    s.step({});
    const b = s.trackRun!.gifts.bonus!;
    const p = { x: b.x - dx * dist, y: 1.98, z: b.z - dz * dist };
    s.body.setTranslation(p, true);
    s.previousPosition.copy(p);
    s.body.setRotation(
      { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
      true,
    );
    s.body.setLinvel({ x: dx * speed, y: 0, z: dz * speed }, true);
    let progress = -dist;
    for (let j = 0; j < 600 && progress < dist - 3 && s.integrity > 0; j++) {
      s.step({ throttle: 0.54 });
      const q = s.body.translation();
      progress = (q.x - b.x) * dx + (q.z - b.z) * dz;
    }
    expect(b.taken, t.name).toBe(true);
    expect(progress, t.name).toBeGreaterThanOrEqual(dist - 3);
    expect(s.integrity, t.name).toBeGreaterThan(0.85);
  }
}, 120000);
