import type { CustomSolid } from "../custom-level";
import type { Position } from "../track-run";

export const spikeHeight = (t:number) => 4.4*Math.min(1, Math.max(0, Math.sin(t*2.4)*3));
export const ARROW_PERIOD = 2.6;
export const ARROW_FLIGHT = .4;
export const ARROW_LAUNCH = 1.8;

export function arrowFlight(time:number,trap:CustomSolid) {
  const volley=Math.floor(time/ARROW_PERIOD);
  const age=time-volley*ARROW_PERIOD-ARROW_LAUNCH;
  const direction=volley%2===0 ? 1 : -1;
  return {volley,age,direction,
    x:trap.x+direction*(age/ARROW_FLIGHT-.5)*trap.w,
    flying:age>=0 && age<ARROW_FLIGHT};
}

export type ArrowHit={volley:number;time:number;direction:number;x:number};
export const FADE_END=2;
export function fallenArrow(hit:ArrowHit,age:number,lane:number) {
  // Solve the first arc to the floor, then one low bounce. The arrows
  // lose horizontal speed on contact and lie flat for the final fade.
  const floor=.37, g=23, vy=4+lane*.75, lift=2+lane*.74-floor;
  const landing=(vy+Math.sqrt(vy*vy+2*g*lift))/g;
  const rebound=Math.max(0,age-landing);
  const air=Math.min(landing,age);
  const high=Math.max(0,lift+vy*air-g*air*air/2)+Math.max(0,2.65*rebound-g*rebound*rebound/2);
  const drift=air+Math.min(.24,rebound)*.36;
  const pitch=Math.sin(air*(8+lane))*Math.min(1,high/3);
  return {
    x:hit.x-hit.direction*drift*(7.5+lane),
    y:floor+high,z:lane*drift*3.8,
    yaw:(hit.direction>0?0:Math.PI)+lane*.61*drift,
    pitch,opacity:Math.max(0,Math.min(1,(FADE_END-age)/.55)),
  };
}

type Mummy = {x:number; z:number; yaw:number; wake?:number; home:CustomSolid; trail:Position[]};
export class Tomb {
  readonly mummies: Mummy[]=[];
  readonly traps: CustomSolid[]=[];
  private lastHit = new Map<string,number>();
  readonly impacts=new Map<string,ArrowHit>();
  arrowDirection = 0;
  damage = 0;
  constructor(solids:readonly CustomSolid[]) {
    for(const s of solids){
      if(s.id.startsWith("coffin-"))
        this.mummies.push({home:s,trail:[],x:s.x,z:s.z,yaw:s.yaw??0});
      if(s.id.startsWith("arrows-") || s.id.startsWith("spikes-")) this.traps.push(s);
    }
  }

  step(p:Position,time:number,dt:number) {
    this.damage=0;
    this.arrowDirection=0;
    for(const m of this.mummies){
      const home=m.home;
      if(m.wake===undefined) {
        if(Math.abs(p.z-home.z)<10 && Math.abs(p.x-home.x)<40)m.wake=time;
        continue;
      }
      const tail=m.trail.at(-1);
      if(!tail || Math.hypot(tail.x-p.x,tail.z-p.z)>3)m.trail.push({...p});
      if(time<m.wake+.5)continue;
      const dx=p.x-m.x,dz=p.z-m.z;
      // Follow the driven line around corners, keeping the mummy in the passage.
      const goal=m.trail[0]??p;
      if(Math.hypot(goal.x-m.x,goal.z-m.z)<1)m.trail.shift();
      m.yaw=Math.atan2(goal.x-m.x,goal.z-m.z);
      m.x+=Math.sin(m.yaw)*dt*14;
      m.z+=Math.cos(m.yaw)*dt*14;
      if(Math.hypot(dx,dz)<4 && p.y<7)this.damage=1;
    }
    for(const s of this.traps) {
      if((this.lastHit.get(s.id)??-2)+1.1>time)continue;
      const arrows=s.id.startsWith("arrows-");
      const shot=arrows ? arrowFlight(time,s) : undefined;
      const height=shot ? 0 : spikeHeight(time);
      const hit=shot
        ? shot.flying && Math.abs(p.z-s.z)<2.75 && Math.abs(p.x-shot.x)<4.5 && Math.abs(p.y-2)<2
        : Math.abs(p.x-s.x)<s.w/2+1 && Math.abs(p.z-s.z)<s.d/2+1 && height>0 && p.y<height+1.4;
      if(hit){
        if(shot){
          this.arrowDirection=shot.direction;
          this.impacts.set(s.id,{volley:shot.volley,time,direction:shot.direction,x:shot.x});
        }
        this.lastHit.set(s.id,time);
        this.damage=Math.max(this.damage,arrows ? .50 : 1);
      }
    }
  }
}
