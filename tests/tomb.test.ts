import { it, expect } from 'vitest';
import { Tomb, arrowX } from "../src/tours/tomb";
import { officialTracks } from "../src/official-levels";

it.each(["custom:pyramid-panic","custom:curse-of-anubis"])("arms the trap corridors in %s", id=>{
  const solids=officialTracks.find(t=>t.id===id)!.custom!.solids;
  const tomb=new Tomb(solids);
  expect(solids.filter(s=>s.lightLumens===5000).length).toBeGreaterThanOrEqual(8);
  expect(tomb.mummies).toHaveLength(2);
  for(const m of tomb.mummies){
    const p={x:m.x+Math.sin(m.yaw)*30,y:2,z:m.z};
    const run = new Tomb(solids);
    for(let i=0;i<360 && !run.damage;i++)run.step(p,i/120,1/120);
    expect(run.damage).toBe(1);
  }
  const arrow=tomb.traps.find(s=>s.id.startsWith("arrows-"))!;
  tomb.step({x:arrow.x+arrowX(.9,arrow.w),y:2,z:arrow.z},.9,1/120);
  expect(tomb.damage).toBe(.10);
  tomb.step({x:arrow.x+arrowX(.91,arrow.w),y:2,z:arrow.z},.91,1/120);
  expect(tomb.damage).toBe(0);
  const spike=tomb.traps.find(s=>s.id.startsWith("spikes-"))!;
  tomb.step({x:spike.x,y:2,z:spike.z},.4,1/120);
  expect(tomb.damage).toBe(.18);
});
