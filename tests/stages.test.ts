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
  "aurora-relay": ["flux-coil","plasma-rotor","ice-drill","relay-dish","aurora-beacon","battery-cell","relay-pack"],
  "porcelain-court": ["potter-wheel","shard-blade","kiln-pounder","tea-pagoda","willow-vase","tea-cup","plate-stack"],
  "windward-festival": ["wind-sock","pinwheel-cutter","drum-beater","kite-tower","festival-pole","paper-lantern","reel-box"],
  "saffron-bazaar": ["spice-brazier","saber-disc","pestle-press","silk-kiosk","minaret","spice-jar","date-box"],
  "pearlwater-reef": ["bubble-pump","clam-bite","urchin-wheel","coral-spire","conch-tower","pearl-pot","shell-basket"],
  "clockwork-observatory": ["orbit-well","eclipse-saw","comet-hammer","star-dome","sundial","lens-case","gear-stack"],
  "silver-screen-studios": [
    "silver-star",
    "stunt-flat",
    "slate-trap",
    "camera-dolly",
    "marquee-set",
    "klieg-light",
    "prop-crate",
    "film-can",
  ],
  "glowcap-hollow": [
    "spring-cap",
    "snap-bloom",
    "spore-puff",
    "lantern-cap",
    "dew-lantern",
    "puffball",
    "curl-fern",
  ],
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

it("spring caps kick once per landing and the marsh drowns a missed crossing", () => {
  const track = officialFileTracks.find((t) => t.name === "Little Lanterns")!;
  registerCustomTrack(track);
  const s = new Simulation();
  try {
    s.startTrack(track.id, "easy", 2);
    const cap = s.journey.rigs.find((r) => r.p.kind === "spring-cap")!;
    for (const offset of [0, 2.82]) {
      s.body.setTranslation(
        { x: cap.origin.x + offset, y: 2.15, z: cap.origin.z },
        true,
      );
      s.body.setLinvel({ x: 0, y: -1, z: 0 }, true);
      s.journey.before(s);
      expect(s.body.linvel().y).toBeGreaterThan(5);
      s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.journey.before(s);
      expect(s.body.linvel().y).toBe(0);
      s.body.setTranslation(
        { x: cap.origin.x + 6, y: 2, z: cap.origin.z },
        true,
      );
      s.journey.before(s);
    }
    const pool = track.custom!.solids.find((v) => v.id.startsWith("water-"))!;
    const p = { x: pool.x, y: pool.y + pool.h / 2 + 4, z: pool.z };
    s.body.setTranslation(p, true);
    s.previousPosition.copy(p);
    s.world.propagateModifiedBodyPositionsToColliders();
    for (let j = 0; j < 720 && !s.trackRun!.awaitingRespawn; j++) s.step();
    expect(s.trackRun!.awaitingRespawn).toBe(true);
    expect(s.sinking).toBeGreaterThan(1);
  } finally {
    s.dispose();
  }
});

it("closes the flower in a short lethal bite, with solid harmless leaves on the return", () => {
  const r = new Rig({ kind: "snap-bloom", id: "bud", x: 0, z: 0 });
  for (const t of [0, 0.88, 1.12, 1.8, 2.73]) {
    r.pose(t);
    expect(r.pieces.every((v) => v.solid)).toBe(true);
    expect(r.pieces[0].live).toBe(t > 0.81 && t < 1.33);
    expect(r.pieces[0].world.x).toBeCloseTo(-r.pieces[1].world.x);
  }
});

it("keeps the base of a falling stunt flat pinned to its hinge", () => {
  const r = new Rig({
    kind: "stunt-flat", id: "street", x: 17, y: 4, z: 22, yaw: 0.78, resizeScale: 1.5,
  });
  for (const t of [0, 1.5, 2.5, 4]) {
    r.pose(t);
    const panel = r.pieces[0];
    const foot = panel.world.clone().set(0, -6 * r.scale, 0)
      .applyQuaternion(panel.rotation).add(panel.world);
    expect(foot.x).toBeCloseTo(17);
    expect(foot.y).toBeCloseTo(4 + 0.37 * r.scale);
    expect(foot.z).toBeCloseTo(22);
    expect(panel.live).toBe(t === 1.5);
  }
});

it("swings the clapper smoothly down and back on both sides of the slate", () => {
  for (const mirror of [false, true]) {
    const r = new Rig({
      kind: "slate-trap", id: "take", x: 0, y: 0, z: 0, motion: { mirror },
    });
    r.started = 12;
    const bar = r.pieces[0];
    const height = (phase: number) => {
      r.pose(r.started + 3.65 * phase);
      return bar.world.y;
    };
    const open = height(0);
    expect(open).toBeGreaterThan(5);
    const down = height(0.3775);
    expect(bar.live).toBe(true);
    expect(down).toBeLessThan(open);
    expect(down).toBeGreaterThan(height(0.5));
    expect(bar.live).toBe(false);
    expect(height(0.8)).toBeCloseTo(down);
    expect(bar.live).toBe(false);
    expect(height(0.99)).toBeCloseTo(open);
  }
});
