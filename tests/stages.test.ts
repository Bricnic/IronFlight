import { describe, expect, it, beforeAll } from "vitest";
import {
  registerCustomTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import { EditorStore } from "../src/editor-state";
import { Rig } from "../src/journeys/rig";
import { model } from "../src/journeys/models";
import { officialFileTracks } from "../src/official-levels";
import { initPhysics, Simulation } from "../src/simulation";
import { slab } from "../src/road-surface";

beforeAll(initPhysics);
const stages = {
  "brass-crescendo": [
    "concert-key",
    "clash-cymbals",
    "baton-sweep",
    "stage-arch",
    "concert-horn",
    "organ-pipes",
    "snare-drum",
    "score-stand",
  ],
} satisfies Record<string, CustomPrefab["kind"][]>;

for (const [world, kinds] of Object.entries(stages)) {
  describe(world, () => {
    const tracks = officialFileTracks.filter(
      (t) => t.custom?.backgroundTemplate === world,
    );
    it("round-trips scaled moving models in the editor", () => {
      const e = new EditorStore("Dress rehearsal");
      for (const [i, kind] of kinds.entries()) {
        e.addPrefab(kind, i * 42, 40);
        e.updateSelected({
          resizeScale: 1.25,
          motion: { phase: 1.3, mirror: true },
        });
      }
      e.copySelected();
      e.paste();
      e.undo();
      const l = validateCustomLevel(JSON.parse(JSON.stringify(e.level)));
      expect(l.prefabs.map((p) => p.kind)).toEqual(kinds);
      for (const p of l.prefabs) {
        const r = new Rig(p);
        r.pose(1.3);
        expect(r.scale).toBeCloseTo(1.25);
        for (const v of r.pieces) {
          const geo = model(v);
          geo.computeBoundingSphere();
          expect(geo.boundingSphere!.radius).toBeGreaterThan(0.1);
          geo.dispose();
        }
      }
    });
    it("has unique routes, safe pickups and real jumps", () => {
      expect(tracks).toHaveLength(8);
      const jumps = new Set<number>();
      for (const t of tracks) {
        const l = t.custom!;
        const lips = l.solids.filter((s) => s.id.startsWith("lip-"));
        expect(lips.length).toBeGreaterThan(0);
        jumps.add(lips.length);
        const deck = l.solids
          .filter((s) => !s.liquid && s.kind !== "trigger")
          .map(slab);
        const gifts = l.prefabs.filter(
          (p) => p.kind === "race-gift" || p.kind === "gold-gift",
        );
        expect(gifts.filter((p) => p.kind === "gold-gift")).toHaveLength(1);
        expect(l.prefabs.filter((p) => p.kind === "gold-star")).toHaveLength(1);
        expect(l.prefabs.some((p) => p.kind === "magic-portal")).toBe(true);
        for (const p of gifts)
          for (let j = 0; j < 12; j++) {
            const x = p.x + 1.99 * Math.sin((j * Math.PI) / 6),
              z = p.z + 1.99 * Math.cos((j * Math.PI) / 6);
            const top = Math.max(...deck.map((q) => q(x, z)));
            expect((p.y ?? 0) - top, t.name + " " + p.id).toBeGreaterThan(1.17);
          }
      }
      expect(jumps.has(2)).toBe(true);
      expect(
        new Set(tracks.map((t) => t.checkpoints.map((g) => g.yaw).join("/")))
          .size,
      ).toBe(8);
    });
  });
}

it("sounds each key once until the player clears it and strikes it again", () => {
  const t = officialFileTracks.find((t) => t.name === "Sound Check")!;
  registerCustomTrack(t);
  const s = new Simulation();
  try {
    s.startTrack(t.id);
    const key = s.journey.rigs.find((r) => r.p.kind === "concert-key")!;
    const enter = (z: number) => {
      s.body.setTranslation(
        key.origin
          .clone()
          .setY(2)
          .setZ(key.origin.z + z),
        true,
      );
      s.journey.before(s);
    };
    enter(0);
    enter(0.1);
    expect(s.journey.cue).toBe(1);
    expect(s.journey.pitch).toBe(262);
    expect(key.occupied).toBe(true);
    enter(4);
    enter(1);
    expect(s.journey.cue).toBe(2);
  } finally {
    s.dispose();
  }
});

it("keeps the cymbals solid but only strikes on the closing beat", () => {
  const r = new Rig({ id: "beat", kind: "clash-cymbals", x: 0, z: 0 });
  for (const time of [0, 1.1, 1.6, 2.35]) {
    r.pose(time);
    expect(r.pieces.every((v) => v.solid)).toBe(true);
    expect(r.pieces.some((v) => v.live)).toBe(time === 1.1);
  }
});
