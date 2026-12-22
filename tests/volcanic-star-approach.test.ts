import {beforeAll,expect,it} from "vitest";
import {Simulation,initPhysics} from "../src/simulation";
import {officialFileTracks} from "../src/official-levels";
import {registerCustomTrack} from "../src/custom-level";

beforeAll(initPhysics);

// These hand-edited tracks have no recorded lap. Start on the road before
// the star and use the normal suspension and controls to cross the pickup.
it.each([
  // Start beside the hammer's sweep and aim down the outside edge of the road.
  {id:"custom:hot-heels",x:-119,y:3.95,z:184,yaw:1.3},
  {id:"custom:peak-danger",x:-123,y:95.3,z:67,yaw:1.26},
])("can drive along the upper road to collect the star in $id", ({id,x,y,z,yaw})=>{
  const track=officialFileTracks.find(t=>t.id===id)!;
  registerCustomTrack(track);
  const sim=new Simulation();
  try {
    sim.startTrack(track.id);
    sim.body.setTranslation({x,y,z},true);
    sim.body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true);
    sim.step({});
    expect(sim.trackRun!.stars.size).toBe(0);
    for(let j=0;j<360 && sim.trackRun!.stars.size===0;j++)sim.step({throttle:.75});
    expect([...sim.trackRun!.stars],JSON.stringify(sim.body.translation())).toEqual(["gold-star-1"]);
    expect(sim.status).toBe("driving");
  } finally {
    sim.dispose();
  }
});
