import { it, expect } from 'vitest';
import { PARTS } from "../src/damage";
import { TrackRun } from "../src/track-run";
import { Tomb, arrowFlight } from "../src/tours/tomb";
import { officialTracks } from "../src/official-levels";
import { tombSolid } from "../src/tours/prefabs";

it.each(["custom:pyramid-panic","custom:curse-of-anubis"])("arms the trap corridors in %s", id=>{
  const level=officialTracks.find(t=>t.id===id)!.custom!;
  const solids=level.prefabs.map(tombSolid).filter(s=>s!==undefined);
  const tomb=new Tomb(solids);
  expect(level.solids.filter(s=>s.lightLumens===5000).length).toBeGreaterThanOrEqual(8);
  expect(tomb.mummies).toHaveLength(2);
  for(const m of tomb.mummies){
    const p={x:m.x+Math.sin(m.yaw)*30,y:2,z:m.z};
    const run = new Tomb(solids);
    for(let i=0;i<360 && !run.damage;i++)run.step(p,i/120,1/120);
    expect(run.damage).toBe(1);
  }
  const arrow=tomb.traps.find(s=>s.id.startsWith("arrows-"))!;
  expect(arrowFlight(1.79,arrow).flying).toBe(false);
  expect(arrowFlight(2.21,arrow).flying).toBe(false);
  expect(arrowFlight(2,arrow).x).toBeCloseTo(arrow.x);
  tomb.step({x:arrow.x,y:2,z:arrow.z},2,1/120);
  expect(tomb.damage).toBe(.50);
  tomb.step({x:arrow.x,y:2,z:arrow.z},2.01,1/120);
  expect(tomb.damage).toBe(0);
  const spike=tomb.traps.find(s=>s.id.startsWith("spikes-"))!;
  tomb.step({x:spike.x,y:2,z:spike.z},2.1,1/120);
  expect(tomb.damage).toBe(0);
  tomb.step({x:spike.x,y:8,z:spike.z},3,1/120);
  expect(tomb.damage).toBe(0);
  tomb.step({x:spike.x,y:2,z:spike.z},3.1,1/120);
  expect(tomb.damage).toBe(1);
});

it("banks Pyramid Panic's star one car length before waking the second mummy", () => {
  const track = officialTracks.find((t) => t.id === "custom:pyramid-panic")!;
  const run = new TrackRun(track);
  const mummy = run.tour!.tomb!.mummies.find((m) => m.home.id === "coffin-1")!;
  const [star] = track.goldStars!;
  const front = PARTS.find((p) => p.id === "bumper-front")!;
  const rear = PARTS.find((p) => p.id === "bumper-rear")!;
  const length = front.pos[2] - rear.pos[2] + (front.size[2] + rear.size[2]) / 2;

  expect(star.z).toBe(mummy.home.z);
  run.step(0.01, star, star, 1);
  expect(run.stars.has(star.id)).toBe(true);
  expect(mummy.wake).toBeUndefined();
  const edge = { ...star, x: star.x + length };
  run.step(0.01, star, { ...edge, x: edge.x - 0.01 }, 1);
  expect(mummy.wake).toBeUndefined();
  run.step(0.01, edge, { ...edge, x: edge.x + 0.01 }, 1);
  expect(mummy.wake).toBeDefined();
});
