import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { validateCustomLevel, type CustomLevel } from "../src/custom-level";

/**
 * The race-level generators take --seed/--out. Seed 0 is the base layout;
 * other seeds must still emit valid levels that obey the layout rules.
 * (Keep the kind lists in sync with each collection's QA file.)
 */
const COLLECTIONS = [
  {
    id: "farm",
    script: "scripts/generate-farm-levels.mjs",
    committed: "levels/official/farm-frenzy",
    // Farm's generator predates its hand-tuning, so seed 0 is checked for
    // self-consistency instead of a committed byte match.
    syncCommitted: false,
    levels: [
      "Barnyard Dash",
      "Corn Maze Chase",
      "Mud Pit Run",
      "Windmill Way",
      "Harvest Haul",
      "Silo Summit Sprint",
    ],
    // Farm's generator predates hand-tuning that reshaped its ramp, so counts
    // are checked for preservation across seeds rather than absolute values.
    absoluteRamp: false,
    lethal: [
      "pitchfork-slammer",
      "combine-harvester",
      "windmill-sweeper",
    ],
    smash: ["sign", "barrel", "corn-stalk", "milk-churn"],
    uniqueSmash: ["corn-stalk", "milk-churn"],
  },
  {
    id: "underwater",
    script: "scripts/generate-underwater-levels.mjs",
    committed: "levels/official/underwater-kingdom",
    syncCommitted: true,
    absoluteRamp: true,
    levels: [
      "Coral Causeway",
      "Electric Eel Alley",
      "Sunken Palace",
      "Tidal Trench",
      "Abyssal Descent",
      "Leviathan Lair",
    ],
    lethal: ["clam-snapper", "eel-arc", "bubble-geyser"],
    smash: ["sign", "barrel", "pearl-orb", "kelp-bundle"],
    uniqueSmash: ["pearl-orb", "kelp-bundle"],
  },
  {
    id: "insect",
    script: "scripts/generate-insect-levels.mjs",
    committed: "levels/official/insect-kingdom",
    syncCommitted: true,
    absoluteRamp: true,
    levels: [
      "Backyard Blitz",
      "Ant Colony Assault",
      "Lily Pad Leap",
      "Honeycomb Havoc",
      "Mantis Meadow",
      "Firefly Hollow",
    ],
    lethal: ["flytrap-snapper", "frog-gulp", "centipede-patrol"],
    smash: ["sign", "barrel", "dew-drop", "pollen-puff"],
    uniqueSmash: ["dew-drop", "pollen-puff"],
  },
  {
    id: "clockwork",
    script: "scripts/generate-clockwork-levels.mjs",
    committed: "levels/official/clockwork-kingdom",
    syncCommitted: true,
    absoluteRamp: true,
    levels: [
      "Gearshift",
      "Pendulum Panic",
      "Piston Passage",
      "Against the Clock",
      "Midnight Mechanism",
      "Mainspring Mile",
    ],
    lethal: ["pendulum-swinger", "clockhand-sweeper", "spring-launcher"],
    smash: ["sign", "barrel", "loose-cog", "mainspring-coil"],
    uniqueSmash: ["loose-cog", "mainspring-coil"],
  },
];

function run(script: string, seed: number, out: string) {
  execFileSync(
    "node",
    [script, "--seed", String(seed), "--out", out],
    { stdio: "pipe", timeout: 60000 },
  );
}

function readJson(dir: string, name: string): CustomLevel {
  return JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"));
}

function distToPoly(
  x: number,
  z: number,
  pts: { x: number; z: number }[],
): number {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = pts[i].x;
    const az = pts[i].z;
    const dx = pts[i + 1].x - ax;
    const dz = pts[i + 1].z - az;
    const t = Math.min(
      1,
      Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
    );
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}

/** Layout rules shared by every generated race level. */
function checkRules(
  cfg: (typeof COLLECTIONS)[number],
  dir: string,
  name: string,
  expectedRamp: number | null,
) {
  const level = readJson(dir, name);
  validateCustomLevel(level);
  expect(level.checkpoints.length, `${name} checkpoints`).toBeGreaterThan(2);
  const ramps = level.solids.filter((s) => s.kind === "ramp");
  expect(ramps.length, `${name} jumps`).toBeGreaterThanOrEqual(1);
  const pts = [
    { x: level.spawn.x, z: level.spawn.z },
    ...level.checkpoints,
  ];
  let turn = 0;
  for (let i = 0; i + 2 < pts.length; i++) {
    const a1 = Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
    const a2 = Math.atan2(pts[i + 2].x - pts[i + 1].x, pts[i + 2].z - pts[i + 1].z);
    let d = Math.abs(a2 - a1);
    if (d > Math.PI) d = 2 * Math.PI - d;
    turn = Math.max(turn, d);
  }
  expect(turn, `${name} turn`).toBeGreaterThan(0.3);
  const stars = level.prefabs.filter((p) => p.kind === "gold-star");
  expect(stars.length, `${name} star count`).toBe(1);
  const star = stars[0] as unknown as { x: number; y?: number };
  expect(
    Math.abs(star.x - level.spawn.x) >= 6 || (star.y ?? 0) > 4,
    `${name} star offset`,
  ).toBe(true);
  const smash = level.prefabs.filter((p) => cfg.smash.includes(p.kind));
  expect(smash.length, `${name} smashables`).toBeGreaterThanOrEqual(5);
  expect(
    smash.filter((p) => cfg.uniqueSmash.includes(p.kind)).length,
    `${name} unique smashable`,
  ).toBeGreaterThanOrEqual(1);
  const lethal = level.prefabs.filter((p) => cfg.lethal.includes(p.kind));
  if (expectedRamp !== null)
    expect(lethal.length, `${name} lethal ramp`).toBe(expectedRamp);
  const blocking = lethal.filter(
    (p) => distToPoly(p.x, p.z, pts) < 9,
  ).length;
  expect(blocking / lethal.length, `${name} blocking share`).toBeGreaterThanOrEqual(
    0.5,
  );
  return ramps.length;
}

for (const cfg of COLLECTIONS) {
  it(`${cfg.id}: seed 0 reproduces the base layout`, () => {
    const out = mkdtempSync(join(tmpdir(), `genvar-${cfg.id}-0-`));
    run(cfg.script, 0, out);
    expect(
      readdirSync(out).sort(),
      `${cfg.id} file set`,
    ).toEqual(cfg.levels.map((n) => `${n}.json`).sort());
    if (cfg.syncCommitted) {
      for (const name of cfg.levels) {
        expect(
          readJson(out, name),
          `${name} matches committed`,
        ).toEqual(readJson(cfg.committed, name));
      }
    } else {
      const again = mkdtempSync(join(tmpdir(), `genvar-${cfg.id}-0b-`));
      run(cfg.script, 0, again);
      for (const name of cfg.levels) {
        expect(readJson(out, name), `${name} self-consistent`).toEqual(
          readJson(again, name),
        );
      }
    }
    let most = 0;
    cfg.levels.forEach((name, i) => {
      most = Math.max(
        most,
        checkRules(cfg, out, name, cfg.absoluteRamp ? i + 1 : null),
      );
    });
    expect(most, `${cfg.id} has a two-jump level`).toBeGreaterThanOrEqual(2);
  });

  for (const seed of [7, 42]) {
    it(`${cfg.id}: seed ${seed} varies yet stays valid`, () => {
      const base = mkdtempSync(join(tmpdir(), `genvar-${cfg.id}-b-`));
      const out = mkdtempSync(join(tmpdir(), `genvar-${cfg.id}-${seed}-`));
      const rerun = mkdtempSync(join(tmpdir(), `genvar-${cfg.id}-${seed}r-`));
      run(cfg.script, 0, base);
      run(cfg.script, seed, out);
      run(cfg.script, seed, rerun);
      let most = 0;
      let differed = false;
      cfg.levels.forEach((name, i) => {
        const baseCount = readJson(base, name).prefabs.filter((p) =>
          cfg.lethal.includes(p.kind),
        ).length;
        most = Math.max(
          most,
          checkRules(cfg, out, name, cfg.absoluteRamp ? i + 1 : baseCount),
        );
        expect(readJson(out, name), `${name} seed ${seed} deterministic`).toEqual(
          readJson(rerun, name),
        );
        if (
          JSON.stringify(readJson(out, name)) !==
          JSON.stringify(readJson(base, name))
        )
          differed = true;
      });
      expect(most, `${cfg.id} seed ${seed} two-jump level`).toBeGreaterThanOrEqual(2);
      expect(differed, `${cfg.id} seed ${seed} differs`).toBe(true);
    });
  }
}
