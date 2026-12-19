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

type Mummy = {x:number; z:number; yaw:number; wake?:number; home:CustomSolid; trail:Position[]};
export class Tomb {
  readonly mummies: Mummy[]=[];
  readonly traps: CustomSolid[]=[];
  private lastHit = new Map<string,number>();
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
      const hit=shot
        ? shot.flying && Math.abs(p.z-s.z)<2.75 && Math.abs(p.x-shot.x)<4.5 && Math.abs(p.y-2)<2
        : Math.abs(p.x-s.x)<s.w/2+1 && Math.abs(p.z-s.z)<s.d/2+1 && p.y<spikeHeight(time)+.9;
      if(hit){
        if(shot)this.arrowDirection=shot.direction;
        this.lastHit.set(s.id,time);
        this.damage=Math.max(this.damage,arrows ? .50 : .18);
      }
    }
  }
}
