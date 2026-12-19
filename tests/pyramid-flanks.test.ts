import {beforeAll, expect, it} from "vitest";
import {registerCustomTrack} from "../src/custom-level";
import {officialFileTracks} from "../src/official-levels";
import {initPhysics,Simulation} from "../src/simulation";

beforeAll(initPhysics);

it.each([-1,1])("sinks the truck on the %i flank before it can approach the back wall", side=>{
  const track=officialFileTracks.find(t=>t.id==="custom:pyramid-panic")!;
  registerCustomTrack(track);
  const sim=new Simulation();
  try {
    sim.startTrack(track.id);
    sim.body.setTranslation({x:side*55,y:2,z:-148},true);
    for(let tick=0; tick<720 && sim.trackRun!.status==="running"; tick++)
      sim.step({throttle:1});
    expect(sim.trackRun!.status).toBe("failed");
    expect(sim.damageEvents.some(event=>event.source==="slime")).toBe(true);
    expect(sim.trackRun!.checkpoint).toBe(0);
  } finally {
    sim.dispose();
  }
});
