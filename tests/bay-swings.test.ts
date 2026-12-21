import { beforeAll, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import { DT } from "../src/clock";
import { blankLevel, prefabSection, registerCustomTrack, toTrack } from "../src/custom-level";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { layout } from "../src/tours/layout";

beforeAll(initPhysics);

const swings = [
  ["custom:palm-shore-sprint", "ocean-anchor-pendulum"],
  ["custom:cannon-cove", "ocean-shot-sweep-impact"],
] as const;

it.each(swings)("%s wrecks a parked truck only when %s swings into it", (id, kind) => {
  const track = officialFileTracks.find(t => t.id === id)!;
  registerCustomTrack(track);
  expect(prefabSection(kind)).toBe("lethal");
  const sim = new Simulation();
  try {
    sim.startTrack(id, "easy", 1);
    const run = sim.trackRun!;
    const p = track.custom!.prefabs.find(p => p.kind === kind)!;
    const prop = layout(run.tour!, track).props.find(prop => prop.id === p.id)!;
    const period = p.variant!.period!;
    // Start at the widest point in the swing. No forward crossing is needed.
    run.elapsed = period / 4;
    const at = new Vector3(p.x, 2, p.z);
    sim.body.setTranslation(at, true);
    sim.previousPosition.copy(at);
    sim.body.setRotation(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.yaw ?? 0), true);
    sim.run(0.4, { brake: 1 });
    expect(sim.integrity).toBeCloseTo(1);
    for (let i = 0; i < period / (4 * DT) && sim.status === "driving"; i++)
      sim.step({ brake: 1 });
    expect(sim.status).toBe("wrecked");
    expect(run.reason).toBe("wrecked");
    expect(sim.damageEvents.filter(e => e.source === kind)).toHaveLength(1);
    expect(prop.brokenAt).toBeUndefined();
  } finally {
    sim.dispose();
  }
});

it.each(swings)("honors the hurtbox switch for the %s hazard %s in custom levels", (_, kind) => {
  const level = blankLevel("Disabled swing");
  level.prefabs = [{ id: "trap", kind, x: 0, z: level.spawn.z, enableHurtbox: false }];
  const track = toTrack(level);
  registerCustomTrack(track);
  const sim = new Simulation();
  try {
    sim.startTrack(track.id);
    expect(sim.trackRun!.tour!.placed.get("trap")!.disabled).toBe(true);
    sim.run(0.5, { brake: 1 });
    expect(sim.integrity).toBeCloseTo(1);
  } finally {
    sim.dispose();
  }
});
