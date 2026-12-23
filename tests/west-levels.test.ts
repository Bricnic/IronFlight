import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { DEATH_ANIMATION, RESPAWN_COUNTDOWN } from "../src/track-run";
import { driveWestLevelToCompletion } from "./west-drive";

beforeAll(initPhysics);

it("respawns under the first arch beyond Canyon Dust Run traffic", () => {
  const track = officialFileTracks.find(t => t.id === "custom:canyon-dust-run")!;
  const arch = track.custom!.prefabs.find(p => p.id === "canyon-arch-3")!;
  expect(track.checkpoints[0]).toMatchObject({ x: arch.x, z: arch.z });
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.startTrack(track.id, "easy", 2);
    sim.body.setTranslation({ x: arch.x, y: 2, z: arch.z - 4 }, true);
    sim.run(1, { throttle: 0.5 });
    expect(sim.trackRun!.checkpoint).toBe(1);
    sim.damage("chassis-front", 10000);
    // Wait through the respawn and an entire traffic loop without driving away.
    sim.run(DEATH_ANIMATION + RESPAWN_COUNTDOWN + 9, { brake: 1 });
    expect(sim.trackRun!.respawns).toBe(1);
    expect(sim.status).toBe("driving");
    expect(sim.integrity).toBeCloseTo(1);
    expect(sim.body.translation().x).toBeCloseTo(arch.x, 0);
    expect(sim.body.translation().z).toBeCloseTo(arch.z, 0);
    expect(sim.snapshot().wheelContacts).toBe(4);
  } finally {
    sim.dispose();
  }
});

const WEST_IDS: `custom:${string}`[] = [
  "custom:canyon-dust-run",
  "custom:gold-mine-gauntlet",
  "custom:train-crossing",
  "custom:desperado-ridge",
];

for (const id of WEST_IDS) {
  it(`drives ${id} to completion and banks its gold star`, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThan(2);
    const { elapsed, stars } = driveWestLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}
