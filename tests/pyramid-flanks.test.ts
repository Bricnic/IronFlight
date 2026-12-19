import {beforeAll, expect, it} from "vitest";
import {registerCustomTrack} from "../src/custom-level";
import {officialFileTracks} from "../src/official-levels";
import {initPhysics,Simulation} from "../src/simulation";

beforeAll(initPhysics);

it.each(["custom:pyramid-panic","custom:curse-of-anubis"])("wrecks the truck on the first raised spike contact in %s",id=>{
  const track=officialFileTracks.find(t=>t.id===id)!;
  registerCustomTrack(track);
  const sim=new Simulation();
  try {
    sim.startTrack(track.id);
    const run=sim.trackRun!;
    const trap=run.tour!.tomb!.traps.find(t=>t.id.startsWith("spikes-"))!;
    sim.body.setTranslation({x:trap.x,y:2,z:trap.z},true);
    run.elapsed=.45;
    sim.step({});
    expect(sim.status).toBe("wrecked");
  } finally {
    sim.dispose();
  }
});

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
