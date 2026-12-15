import { beforeAll, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { initPhysics } from "../src/simulation";
import { getBackgroundTemplate } from "../src/backgrounds";
import { officialFileTracks } from "../src/official-levels";
import { idealLineSeconds } from "../scripts/ideal-line.mjs";
import {
  BOGGLEGOOK_ROUTE,
  driveBogglegookToCompletion,
  driveBogglegookToStar,
} from "./bogglegook-drive";

beforeAll(initPhysics);

const file = "levels/official/toybox-adventures/Bogglegook.json";

type Level = {
  name: string;
  backgroundTemplate: string;
  mode: string;
  spawn: { x: number; y: number; z: number; yaw: number };
  checkpoints: { name: string; x: number; z: number }[];
  solids: { id: string; kind: string; x: number; y: number; z: number; w: number; h: number; d: number; yaw?: number }[];
  prefabs: { id: string; kind: string; x: number; z: number; y?: number; scale?: number }[];
  medals: { gold: number; silver: number; bronze: number };
  limit: number;
};

function load(): Level {
  return JSON.parse(readFileSync(file, "utf8"));
}

it("stages the run: wall, dino loop, cactus jump, screws, flame road", () => {
  const level = load();
  expect(level.name).toBe("Bogglegook");
  expect(level.mode).toBe("race");
  expect(level.backgroundTemplate).toBe("toybox-volcano");
  expect(getBackgroundTemplate(level.backgroundTemplate).name).toBe("toybox-volcano");
  expect(level.limit).toBe(240);
  expect(level.checkpoints.map((c) => c.name)).toEqual([
    "Blockade",
    "Jaws Loop",
    "Finish",
  ]);
  const kinds = level.prefabs.map((p) => p.kind);
  for (const kind of ["wall-piece", "barrel", "spinosaurus", "cacti-patch", "gold-star", "screw-field", "road-flames"])
    expect(kinds, `prefab ${kind}`).toContain(kind);
  expect(level.prefabs.filter((p) => p.kind === "wall-piece")).toHaveLength(7);
  expect(level.prefabs.filter((p) => p.kind === "cacti-patch")).toHaveLength(6);
  expect(level.prefabs.filter((p) => p.kind === "road-flames")).toHaveLength(4);
  expect(level.prefabs.filter((p) => (p.scale ?? 1) !== 1).length).toBeGreaterThan(0);
  expect(level.medals.gold).toBeGreaterThan(0);
  expect(level.medals.silver).toBeGreaterThan(level.medals.gold);
  expect(level.medals.bronze).toBeGreaterThan(level.medals.silver);
  expect(level.medals.bronze).toBeLessThanOrEqual(level.limit);
  const track = officialFileTracks.find((t) => t.id === "custom:bogglegook")!;
  expect(track).toBeDefined();
  expect(track.thumbnail).toBe("/tracks/bogglegook.png");
});

it("needs at least 30 seconds on the ideal line", () => {
  expect(idealLineSeconds(load())).toBeGreaterThanOrEqual(30);
});

it("hides the star off the racing line but by the cacti", () => {
  const level = load();
  const star = level.prefabs.find((p) => p.kind === "gold-star")!;
  expect(star.id).toBe("gold-star-1");
  const line = [level.spawn, ...level.checkpoints];
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = line[i - 1].x, az = line[i - 1].z;
    const bx = line[i].x, bz = line[i].z;
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((star.x - ax) * dx + (star.z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(ax + dx * t - star.x, az + dz * t - star.z));
  }
  expect(best).toBeGreaterThanOrEqual(15);
  const cactus = level.prefabs.filter((p) => p.kind === "cacti-patch");
  expect(Math.min(...cactus.map((c) => Math.hypot(c.x - star.x, c.z - star.z)))).toBeLessThan(30);
});

it("keeps the whole driven route on tiles and ramps with no gaps", () => {
  const level = load();
  const slabs = level.solids.filter((s) => s.kind === "tile" || s.kind === "ramp");
  expect(slabs.length).toBeGreaterThan(0);
  const covered = (x: number, z: number) =>
    slabs.some((s) => {
      const yaw = s.yaw ?? 0;
      const dx = x - s.x, dz = z - s.z;
      const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
      const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      return Math.abs(lx) <= s.w / 2 && Math.abs(lz) <= s.d / 2;
    });
  for (let i = 1; i < BOGGLEGOOK_ROUTE.length; i++) {
    const [ax, az] = BOGGLEGOOK_ROUTE[i - 1];
    const [bx, bz] = BOGGLEGOOK_ROUTE[i];
    for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(covered(x, z), `route near (${x.toFixed(1)},${z.toFixed(1)})`).toBe(true);
    }
  }
});

it("smashes the wall, survives the hazards and finishes", () => {
  const elapsed = driveBogglegookToCompletion();
  expect(elapsed).toBeLessThan(240);
}, 180000);

it("collects the hidden star on the cactus detour", () => {
  driveBogglegookToStar();
}, 180000);
