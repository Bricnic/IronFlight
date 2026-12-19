import type { Tour } from "./tour";
import type { Kit } from "./kit";
import { arrowFlight, spikeHeight, type Tomb } from "./tomb";
import type { CustomSolid } from "../custom-level";

const gold=0xe8a32b, ochre=0xbf7030, blue=0x104b64, obsidian=0x1d2029,
  ivory=0xffdea1, sides=[-1,1], pi=Math.PI;
const pose=(x:number,z:number,yaw=0,y=0)=>({x,y,z,yaw});

function statue(k:Kit) {
  k.box(ochre,0,.7,0,6,1.4,5);
  k.box(gold,0,1.5,0,5.8,.22,4.9);
  for(const s of sides){
    k.rod(obsidian,s,4,0,1.46,5);
    k.part("block",obsidian,s,1.95,.45,1.6,.7,2.65);
    k.rod(gold,s,2.64,0,1.54,.64);
    k.rod(obsidian,2.2*s,8,.4,1.24,5.4,s*.08);
    k.rod(gold,2.3*s,6.1,.4,1.42,.86);
  }
  k.part("taper",blue,0,6,0,4.95,3.28,3.56);
  k.box(gold,0,6,1.7,.84,3.35,.32);
  k.ball(obsidian,0,9,0,4.8,6,3.5);
  for(let j=0;j<6;j++)
    k.part("taper",j%2?gold:blue,0,9.85+j*.31,0,4.69-j*.24,.45,3.78-j*.15);
  k.ball(obsidian,0,13,0,3.8,4.1,3.82);
  k.part("block",obsidian,0,12.58,1.94,2.2,1.63,3.15);
  k.ball(0x080908,0,12.99,3.43,1.4,.8,.72);
  for(const s of sides){
    k.part("cone",obsidian,s*1.22,15.65,0,1.67,4,1.39,0,0,-s*.14);
    k.part("cone",gold,s*1.22,15.47,.42,.71,3.12,.49,0,0,-s*.14);
    k.ball(gold,s*.97,13.56,1.5,1.04,.49,.58,true);
    k.ball(0x090606,s*.97,13.58,1.78,.21,.42,.13);
  }
  k.rod(gold,-2.4,7,1.35,.25,11);
  k.ring(gold,-2.4,13,1.35,1.17,1.67);
  k.box(gold,-2.4,12,1.35,1.52,.23,.28);
}

// Relief panels with alternating eyes, reeds, ankhs and water signs.
function panel(k:Kit,seed:number){
  k.box(blue,0,8,0,7.1,13,.22);
  for(const side of sides){
    k.box(gold,side*3.38,8,.15,.33,13.3,.23);
    k.box(gold,0,8+side*6.45,.15,6.45,.3,.25);
  }
  for(let row=0;row<5;row++)for(let j=-1;j<=1;j++){
    const x=2.02*j,y=3.24+row*2.35;
    const col=(row+j)%2?gold:ivory;
    switch((row*7+j+seed+1)%4){
      case 0:
        k.ring(col,x,y+.41,.26,.81,.92,false,false);
        k.box(col,x,y-.45,.26,.18,1.07,.12);
        k.box(col,x,y-.18,.27,1.4,.18,.15);break;
      case 1:
        k.ball(col,x,y,.27,1.68,.79,.17);
        k.ball(obsidian,x,y,.38,.56,.62,.15);
        k.box(col,x+.46,y-.62,.28,.74,.14,.14,-.6);break;
      case 2:
        for(const side of sides)k.box(col,x+side*.35,y,.3,.16,1.45,.16,-side*.5);
        k.ball(col,x,y+.77,.27,.45);break;
      case 3:
        for(let u=-1;u<=1;u++)k.box(col,x+.48*u,y,.29,.64,.21,.19,(u%2?.55:-.55));
    }
  }
}

function treasure(k:Kit) {
  k.box(0x452020,0,.78,0,4,1.58,2.51);
  for(const d of sides){
    k.box(gold,d*1.55,.8,0,.27,1.76,2.64);
    k.box(gold,0,1.57,1.24*d,4,.24,.23);
  }
  for(let j=0;j<47;j++){
    const x=Math.sin(3.7*j)*1.8,z=Math.cos(j*1.65);
    k.rod(j%3?gold:ivory,x,1.67+.48*(1-Math.abs(x/2)),z,.73,.17,Math.sin(j));
    if(j%7===0)k.part("gem",j%2?0x22cfcf:0xde3121,x,2.4,z,.79,.92,.8);
  }
}

export function pyramid(k:Kit, tour:Tour, tomb:Tomb, solids:readonly CustomSolid[], panic:boolean){
  const gate=panic?22:312, sign=panic?1:-1;
  if (panic) for (const side of sides) {
    for(let j=0;j<6;j++){
      k.at(pose(side*31,-120+24*j),()=>{
        k.rod(ochre,0,1.6,0,.46,3.4);
        k.box(0x482915,0,3.12,0,3,1.78,.42);
        for (const dz of sides) {
          k.box(0xffbc31,0,3.38,dz*.24,1.8,.53,.14);
          for (const x of sides) k.ball(obsidian,x*.58,3.16,dz*.29,.44);
          for (let r=-2;r<=2;r++) k.box(ivory,r*.47,2.75,dz*.25,.61,.14,.17,r%2?.37:-.37);
        }
      });
    }
  }
  // A stepped, hollow shell leaves the entire route open under its roof.
  for(let i=0;i<35;i++){
    const r=215-i*6;
    k.at(pose(0,gate+sign*215,0,24+i*4.5),()=>{
      k.box(i>31?gold:0xebbb70,0,0,0,r*2,4.55,r*2,0,"temple_stone_01");
    },840);
  }
  k.at(pose(0,gate,panic?pi:0),()=>{
    for(const s of sides){
      k.box(blue,s*13.5,10,1.9,4,20,2.3);
      for(let j=0;j<7;j++)k.box(gold,s*13.5,2.7*j+1,3.12,4.35,.42,.32);
      k.group(s*19,0,5,0,()=>statue(k),1.25);
      for(let j=0;j<8;j++)k.group(s*(29+10*j),0,1.64,0,()=>panel(k,j));
    }
    k.box(blue,0,17,2,24,6,1.6);
    k.ball(gold,0,17,3,4.6,4.6,1.1,true);
    for(const s of sides)for(let j=0;j<9;j++)
      k.box(j%2?gold:ivory,s*(2.65+j),17.1+.1*j,3,.78,3.5-.15*j,.47,-s*.3);
  },400);
  for(const s of solids){
    if(s.id.startsWith("tomb-wall")){
      const along=s.w>s.d, length=Math.max(s.w,s.d);
      for(const side of sides){
        const count=Math.floor(length/11);
        for(let i=0;i<count;i++){
          const t=length*((i+.5)/count-.5);
          k.at(pose(s.x+(along?t:side*1.65),s.z+(along?side*1.65:t),
              (along?0:pi/2)+(side<0?pi:0)),()=>{
            panel(k,i);
            k.box(blue,0,18.5,0,length/count,2.25,.4);
            k.box(gold,0,17.36,.1,length/count,.28,.41);
            k.box(ochre,0,.84,0,length/count,1.68,.6);
          },130);
        }
      }
    }else if(s.id.startsWith("flame-")){
      const sign=s.lightOffset!.x>0?1:-1;
      k.at(pose(s.x+sign*1.15,s.z,0,s.y+.36),()=>{
        k.part("taper",obsidian,0,0,0,1.17,.9,1.17,pi);
        const f=k.group(0,.52,0,0,()=>{
          k.part("cone",0xff7620,0,.64,0,1.02,2.41,1.02,0,0,.1,"lit");
          k.ball(0xffe99c,0,.23,0,1.08,1.56,1.08,true);
        });
        k.animate(time=>{f.scale.y=.91+.14*Math.sin(time*17+s.z);f.rotation.z=.13*Math.sin(time*8);});
      });
    }else if(s.id.endsWith("-base")){
      k.at(pose(s.x,s.z),()=>{
        for(let x=-s.w/2+1;x<s.w/2;x+=2) for(let z=-6;z<=6;z+=2)
          k.part("cone",0xa98252,x,-10,z,1.86,6.5,1.86);
        for(const d of sides)k.box(gold,d*(s.w/2+.27),.06,0,.54,.11,s.d);
      });
    }
  }
  for(const t of tomb.traps){
    k.at(pose(t.x,t.z),()=>{
      if(t.id.startsWith("arrows-")){
        for(const s of sides)k.box(obsidian,s*t.w/2,2,0,.85,2.85,3);
        const dart=k.group(0,2,0,0,()=>{
          for(let i=-1;i<=1;i++){
            k.box(gold,0,i*.74,0,4.4,.16,.16);
            k.part("cone",ivory,2.6,i*.74,0,.69,1.29,.68,0,0,-pi/2);
          }
        });
        const warn=sides.map(side=>k.group(side*(t.w/2-.51),2,0,0,()=>{
          for(let j=-1;j<=1;j++) k.light(0xff491b,0,.74*j,0,.21,.34,2.5);
        }));
        k.animate(time=>{
          const shot=arrowFlight(time,t);
          dart.position.x=shot.x-t.x;
          dart.rotation.y=shot.direction>0?0:pi;
          dart.visible=shot.flying;
          warn.forEach((lamp,i)=>{
            lamp.visible=sides[i]===-shot.direction && shot.age<0 && shot.age>-.62;
          });
        });
      }else{
        const teeth=k.group(0,0,0,0,()=>{
          for(let x=-4;x<=4;x+=2)for(let z=-2;z<=2;z+=2)
            k.part("cone",ivory,x,-2.2,z,1.59,4.4,1.59);
        });
        for(const d of sides)k.light(0xff4125,d*4.9,.08,0,.2,.09,6);
        k.animate(time=>{teeth.position.y=spikeHeight(time);});
      }
    });
  }
  const chambers=panic?[[0,48,16],[0,116,16],[95,231,17],[95,320,17],[95,360,17]]
    :[[0,0,18],[0,83,18],[35,177,18],[0,259,15],[0,304,16]];
  for(const [x,z,width] of chambers)for(const s of sides){
    const pos=pose(x+width*s,z,-s*pi/2);
    k.breakable(tour,pos,()=>statue(k));
    k.breakable(tour,{...pos,z:z+6},()=>treasure(k));
  }
  for(const m of tomb.mummies){
    const home=m.home;
    k.at(pose(home.x,home.z,home.yaw),()=>{
      const lid=k.group(0,0,1.83,0,()=>{
        k.part("block",gold,0,5,0,5.81,10.42,1);
        k.ball(blue,0,7.8,.5,4.47,5.04,1.4);
        k.ball(gold,0,7.77,1.21,2.97,3.91,1.76);
        for(const s of sides)k.box(0x0f0e10,.66*s,8.08,2,.83,.25,.21);
        for(let j=0;j<6;j++)k.box(j%2?blue:obsidian,0,1+j*.68,.53,4.6,.38,.31);
      });
      k.animate(time=>{lid.rotation.x=m.wake===undefined?0:Math.min(1.57,(time-m.wake)*3.4);});
    });
    k.at(pose(m.x,m.z),()=>{
      const doll=k.group(0,0,0,0,()=>{
        for(let i=0;i<13;i++)
          k.rod(i%3?ivory:0xbc9d71,0,2.4+i*.31,0,2.2+Math.sin(i)*.17,.39,i%2?.08:-.06);
        k.ball(0x352c27,0,7.1,0,2.19,2.5,2.23);
        for(const y of [6.3,6.62,7.62,7.99])k.rod(ivory,0,y,0,2.2,.36);
        for(const side of sides){
          k.ball(0x40fbff,side*.44,7.17,1,.43,.3,.29,true);
          for(let j=0;j<8;j++){
            k.rod(j%2?ivory:0xcfaf86,side*.65,j*.35,0,.88,.42);
            k.part("tube",j%2?ivory:0xcfaf86,side*1.32,5.8,j*.49,.88,.53,.88,pi/2);
          }
        }
      });
      k.animate((time,node)=>{
        node.position.set(m.x,.25*Math.abs(Math.sin(time*8)),m.z);
        node.rotation.y=m.yaw;
        doll.visible=m.wake!==undefined;
        doll.scale.setScalar(m.wake===undefined?0:Math.min(1,(time-m.wake)*2));
      });
    });
  }
  if(panic)k.at(pose(95,350),()=>{
    const crown=k.group(0,6,0,0,()=>{
      k.rod(gold,0,0,0,6.2,1.8);
      for(let i=0;i<12;i++){
        const a=pi*i/6,x=Math.sin(a)*2.67,z=Math.cos(a)*2.67;
        k.part("cone",gold,x,1.87,z,1.61,i%2?3:4.6,1.61);
        k.ball(i%2?0xde263a:0x18d7ed,x*1.15,0,z*1.15,.79,.93,.79,true);
        k.ball(ivory,x,i%2?3.37:4.12,z,.54,.54,.54,true);
      }
    });
    k.animate(time=>{crown.rotation.y=time;crown.position.y=5+.6*Math.sin(2*time);});
  });
}
