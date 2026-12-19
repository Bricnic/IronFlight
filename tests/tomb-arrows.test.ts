import { beforeAll, it, expect } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import { officialFileTracks } from "../src/official-levels";
import { registerCustomTrack } from "../src/custom-level";
import { arrowFlight, fallenArrow } from "../src/tours/tomb";
import { TombArrows } from "../src/tours/arrows";

beforeAll(initPhysics);
it.each([0,1])("volley %i throws the truck and drops three arrows without a second hit",volley=>{
  const track=officialFileTracks.find(t=>t.id==="custom:pyramid-panic")!;
  registerCustomTrack(track);
  const sim=new Simulation();
  sim.startTrack(track.id);
  const run=sim.trackRun!, tomb=run.tour!.tomb!;
  const trap=tomb.traps.find(t=>t.id.startsWith("arrows-"))!;
  const visual=new TombArrows(tomb);
  try{
    run.elapsed=volley*2.6+1.9;
    sim.body.setTranslation({x:trap.x,y:2,z:trap.z},true);
    const dir=arrowFlight(run.elapsed,trap).direction;
    for(let i=0;i<25 && !tomb.impacts.has(trap.id);i++)sim.step({});
    const hit=tomb.impacts.get(trap.id)!;
    expect(hit.direction).toBe(dir);
    expect(sim.integrity).toBeCloseTo(.5,4);
    expect(new Set(sim.damageEvents.filter(e=>e.source==="tomb-arrow-part").map(e=>e.part)).size).toBe(3);
    expect(sim.body.linvel().x*dir).toBeGreaterThan(15);
    expect(sim.body.linvel().y).toBeGreaterThan(10);
    expect(sim.body.angvel().z*dir).toBeLessThan(-6);
    for(const lane of [-1,0,1]){
      const bounce=fallenArrow(hit,.19,lane);
      expect((bounce.x-hit.x)*dir).toBeLessThan(0);
      expect(bounce.y).toBeGreaterThan(2+lane*.74);
      const down=fallenArrow(hit,1.4,lane);
      expect(down.y).toBeCloseTo(.37);
      expect(down.pitch).toBeCloseTo(0);
      expect(fallenArrow(hit,1.8,lane).opacity).toBeLessThan(down.opacity);
    }
    visual.update(hit.time+.2);
    expect(visual.children[0].visible).toBe(true);
    visual.update(hit.time+2.01);
    expect(visual.children[0].visible).toBe(false);
    for(let i=0;i<25;i++)sim.step({});
    expect(sim.damageEvents.filter(e=>e.source==="tomb-arrow")).toHaveLength(1);
  }finally{visual.dispose();sim.dispose();}
});
