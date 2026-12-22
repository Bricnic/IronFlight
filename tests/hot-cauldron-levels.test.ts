import { beforeAll, expect, it } from "vitest";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { registerCustomTrack } from "../src/custom-level";
import { DT } from "../src/clock";
import { DEATH_ANIMATION, RESPAWN_COUNTDOWN } from "../src/track-run";
import { driveHotCauldronLevelToCompletion } from "./hot-cauldron-drive";

beforeAll(initPhysics);

it("respawns on the road beyond the Hot Heels burner and can drive away unharmed", () => {
  const track = officialFileTracks.find(t => t.id === "custom:hot-heels")!;
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.startTrack(track.id, "easy", 2);
    const gate = track.checkpoints[0];
    // Jump the burner from the starting grid and earn the checkpoint in the air.
    for (let i = 0; i < 12 / DT && !sim.trackRun!.checkpoint; i++)
      sim.step({ throttle: 1 });
    expect(sim.trackRun!.checkpoint).toBe(1);
    sim.damage("chassis-front", 10000);
    sim.run(DEATH_ANIMATION + RESPAWN_COUNTDOWN + 2, { brake: 1 });
    expect(sim.trackRun!.respawns).toBe(1);
    expect(sim.status).toBe("driving");
    expect(sim.snapshot().wheelContacts).toBe(4);
    expect(sim.body.translation().z).toBeCloseTo(gate.z, 0);
    sim.run(1, { throttle: 0.5 });
    expect(sim.body.translation().z).toBeGreaterThan(gate.z + 3);
    expect(sim.fireDamageTaken).toBe(0);
    expect(sim.integrity).toBeCloseTo(1);
    expect(sim.trackRun!.checkpoint).toBe(1);
  } finally {
    sim.dispose();
  }
});

const HOT_IDS = [
  "custom:figure-eight-inferno",
  "custom:double-serpent",
  "custom:spiral-ascent",
  "custom:caldera-rim",
  "custom:ember-falls",
] as const;

for (const id of HOT_IDS) {
  // Full physics drives (spiral: 130+ sim-seconds); generous timeout so full-suite CPU contention can't flake them.
  it(`drives ${id} to completion and banks its gold star`, { timeout: 120_000 }, () => {
    const track = officialFileTracks.find((t) => t.id === id)!;
    expect(track, `${id} registered`).toBeDefined();
    expect(track.goldStars?.length ?? 0, `${id} has a gold star`).toBe(1);
    expect(track.checkpoints.length, `${id} has checkpoints`).toBeGreaterThanOrEqual(3);
    const { elapsed, stars } = driveHotCauldronLevelToCompletion(id);
    expect(stars, `${id} banks its star`).toContain(track.goldStars![0].id);
    expect(elapsed, `${id} finishes`).toBeLessThan(240);
  });
}
