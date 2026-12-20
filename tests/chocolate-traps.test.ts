import { beforeAll, expect, it } from "vitest";
import { Quaternion, Vector3 } from "three";
import { DT } from "../src/clock";
import { prefabSection, registerCustomTrack } from "../src/custom-level";
import { buildDungeonModel } from "../src/dungeon-view";
import { officialTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";

const track = officialTracks.find(t => t.id === "custom:mistletoe-mile")!;
beforeAll(async () => {
  await initPhysics();
  registerCustomTrack(track);
});

it.each(["chocolate-pendulum", "chocolate-stomper"] as const)(
  "%s follows the visible slab and wrecks a stopped driver on contact",
  kind => {
    const sim = new Simulation();
    try {
      sim.startTrack(track.id, "easy", 1);
      const traps = sim.dungeon.mechanisms.filter(m => m.h.kind === kind);
      expect(traps).toHaveLength(1);
      expect(prefabSection(kind)).toBe("lethal");
      const { h, colliders } = traps[0];
      const model = buildDungeonModel(h);
      const at = new Vector3(h.x, (h.y ?? 0) + 2, h.z);
      sim.body.setTranslation(at, true);
      sim.previousPosition.copy(at);
      sim.ticks = Math.round(1 / DT);
      sim.time = sim.ticks * DT;
      sim.step({});
      expect(sim.status).toBe("driving");
      model.chocolate!(sim.time);
      const block = model.root.children[0];
      expect(block.getWorldPosition(new Vector3()).distanceTo(colliders[0].translation())).toBeLessThan(0.0001);
      expect(block.getWorldQuaternion(new Quaternion()).angleTo(
        new Quaternion().copy(colliders[0].rotation()).normalize()
      )).toBeLessThan(0.0001);
      for (let i = 0; i < 2 / DT && sim.status === "driving"; i++) sim.step({ brake: 1 });
      expect(sim.status).toBe("wrecked");
      expect(sim.damageEvents.filter(e => e.source === kind)).toHaveLength(1);
      expect(colliders[0].isValid()).toBe(true);
    } finally {
      sim.dispose();
    }
  },
);
