import { beforeAll, expect, it } from "vitest";
import { initPhysics, Simulation } from "../src/simulation";
import {
  LOOP,
  dragonFiring,
  loopScenerySolids,
  loopRingSolids,
  loopSupportSolids,
} from "../src/loop";
import { DEFAULT_TUNING } from "../src/tuning";
import { loopDriver } from "./loop-driver";
beforeAll(initPhysics);
it("dragon jets have deterministic firing and safe timing windows", () => {
  expect(dragonFiring(0)).toBe(true);
  expect(dragonFiring(3.5)).toBe(false);
  expect(dragonFiring(8)).toBe(true);
});
it("dragon ignition delays center damage while prolonged exposure burns the truck", () => {
  const s = new Simulation("easy");
  s.setTuning({ dragonDamage: 1 });
  s.body.setTranslation({ x: -24, y: 2, z: LOOP.dragonZ[0] }, true);
  s.run(1.5);
  expect(s.snapshot().integrity).toBeGreaterThan(0.55);
  expect(s.snapshot().integrity).toBeLessThan(0.58);
  s.dispose();
});
it("builds parameterized loop rings and supports for custom levels", () => {
  const segs = loopRingSolids(10, 0, 100);
  expect(segs).toHaveLength(96);
  expect(segs[0].x).toBeCloseTo(10, 2);
  expect(segs[95].x).toBeCloseTo(22, 2);
  expect(Math.max(...segs.map((s) => s.x))).toBeCloseTo(22, 2);
  expect(segs[0].angle).toBeCloseTo(-0.0327, 3);
  expect(segs[0].y).toBeCloseTo(-0.18, 1);
  expect(segs[0].z).toBeCloseTo(101.5, 0);
  expect(Math.max(...segs.map((s) => s.y))).toBeCloseTo(90.2, 0);
  expect(segs[95].z).toBeCloseTo(98.5, 0);
  const posts = loopSupportSolids(10, 0, 100);
  expect(posts).toHaveLength(4);
  expect(posts.map((p) => [p.x, p.y, p.z]).sort()).toEqual(
    [
      [3, 12.5, 66],
      [3, 12.5, 134],
      [17, 12.5, 66],
      [17, 12.5, 134],
    ].sort(),
  );
});
it("the safe interval causes no dragon damage and an off-pad truck gets no boost", () => {
  const s = new Simulation("easy");
  s.setTuning({ dragonDamage: 1 });
  s.run(3.5);
  s.body.setTranslation({ x: -24, y: 2, z: LOOP.dragonZ[0] }, true);
  s.run(1);
  expect(s.snapshot().integrity).toBe(1);
  expect(s.snapshot().boostTicks).toBe(0);
  s.dispose();
});
it("the boosted truck physically passes the loop apex and returns upright", () => {
  const s = new Simulation("easy");
  s.setTuning({ dragonDamage: 1 });
  s.body.setTranslation({ x: -24, y: 2, z: LOOP.boostStart - 15 }, true);
  let maxY = 0;
  for (let i = 0; i < 3600 && !s.snapshot().loopCompleted; i++) {
    s.step(loopDriver(s.snapshot(), -24));
    maxY = Math.max(maxY, s.body.translation().y);
  }
  expect(maxY).toBeGreaterThan(LOOP.radius * 1.9);
  expect(s.snapshot().boostTicks).toBeGreaterThan(10);
  expect(s.snapshot().loopApex).toBe(true);
  expect(s.snapshot().loopCompleted).toBe(true);
  expect(s.snapshot().upDot).toBeGreaterThan(0.85);
  expect(s.snapshot().integrity).toBeGreaterThan(0.8);
  s.dispose();
});
it("records a boost-power feasibility sweep using production physics", async () => {
  const { mkdirSync, writeFileSync } = await import("node:fs");
  const results = [];
  for (const power of new Set([1, 1.5, 2, 2.5, 3, 4, DEFAULT_TUNING.boostPower])) {
    const s = new Simulation("easy");
    s.setTuning({ dragonDamage: 1 });
    s.setTuning({ boostPower: power, gravity: 1 });
    s.body.setTranslation({ x: -24, y: 2, z: LOOP.boostStart - 15 }, true);
    let peakSpeed = 0,
      maxY = 0,
      apexContacts = 0;
    for (let i = 0; i < 3000 && !s.loopCompleted; i++) {
      s.step(loopDriver(s.snapshot(), -24));
      const state = s.snapshot();
      peakSpeed = Math.max(peakSpeed, state.signedSpeed);
      maxY = Math.max(maxY, state.position.y);
      if (state.position.y > 85)
        apexContacts = Math.max(apexContacts, state.wheelContacts);
    }
    results.push({
      power,
      peakSpeed,
      maxY,
      apexContacts,
      completed: s.loopCompleted,
      integrity: s.snapshot().integrity,
    });
    s.dispose();
  }
  mkdirSync("artifacts", { recursive: true });
  writeFileSync("artifacts/boost-sweep.json", JSON.stringify(results, null, 2));
  const chosen = results.find((r) => r.power === DEFAULT_TUNING.boostPower)!;
  expect(chosen.completed).toBe(true);
  expect(chosen.apexContacts).toBe(4);
  expect(chosen.peakSpeed).toBeGreaterThan(45);
  expect(results.find((r) => r.power === 1)?.completed).toBe(true);
});
it("statues have physical cores and destroyed chassis cannot boost", () => {
  const s = new Simulation("easy");
  s.setTuning({ dragonDamage: 1 });
  expect(loopScenerySolids().length).toBe(48);
  s.body.setTranslation({ x: -34, y: 6, z: LOOP.dragonZ[0] }, true);
  s.run(0.7);
  expect(s.body.translation().y).toBeGreaterThan(4);
  s.body.setTranslation({ x: -24, y: 2, z: LOOP.boostStart + 10 }, true);
  s.damage("chassis-front", 10000);
  s.run(0.25);
  expect(s.boostTicks).toBe(0);
  s.dispose();
});
it("the boost pad does not accelerate a truck flying over it", () => {
  const s = new Simulation("easy");
  s.setTuning({ dragonDamage: 1 });
  s.body.setTranslation({ x: -24, y: 3.8, z: LOOP.boostStart + 10 }, true);
  s.body.setLinvel({ x: 0, y: 30, z: 10 }, true);
  s.run(0.1);
  expect(s.boostTicks).toBe(0);
  s.dispose();
});
it("guides each official lane through inverted travel even with full brake and steering",()=>{
  for(const [lane,x] of [["easy",-24],["medium",0],["hard",24]] as const){
    const s=new Simulation();
    try{
      s.startTrack("triple-loop",lane);
      s.body.setTranslation({x,y:2,z:LOOP.z-2},true);
      s.body.setLinvel({x:0,y:0,z:13},true);
      for(let j=0;j<1800&&!s.loopCompleted;j++)s.step({brake:1,steer:-1});
      expect(s.loopCompleted).toBe(true);
      expect(s.loopApex).toBe(true);
      expect(s.body.translation().x).toBeCloseTo(x+12,0);
      expect(s.body.isDynamic()).toBe(true);
    }finally{s.dispose();}
  }
});
