import * as T from "three";
import { alternateLane } from "./routes";
import { TombArrows } from "./arrows";
import { pyramid } from "./pyramid";
import { habitat } from "./habitat";
import { approach } from "./approach";
import { Kit } from "./kit";
import { movingDeck } from "./platform";
import { trailer } from "./trailer";
import { prop, stage } from "./actors";
import { landmark } from "./scenery";
import { offset, trafficX, type Tour, type Frame } from "./tour";
import type { TrackRun } from "../track-run";
import type { CustomSolid } from "../custom-level";

const pi = Math.PI;
const both = [-1, 1];
function river(color: number, foam: number) {
  return new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      deep: { value: new T.Color(color) },
      shallow: { value: new T.Color(foam) },
    },
    vertexShader: `varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world;uniform float time;uniform vec3 deep,shallow;
 void main(){
 vec2 uv=world.xz*.18;
 float t=time*.65;
 float h=sin(uv.x*1.4+sin(uv.y*1.8+t)+t)+.65*cos(uv.y*3.2+sin(uv.x*2.-t))+.31*sin(uv.y*9.-uv.x*3.+t*3.);
 float ripple=sin(uv.y*12.+sin(uv.x*6.+t)*1.6+t*2.);
 vec3 col=mix(deep,shallow,clamp(.28+h*.16,0.,.95));
 col+=vec3(.76)*smoothstep(1.23,1.75,h+ripple*.22);
 float fade=smoothstep(85.,400.,distance(world,cameraPosition));
 gl_FragColor=vec4(mix(col,shallow,fade*.5),1.);
 #include <colorspace_fragment>
 }`,
  });
}
function waterLevel(key: string) {
  switch (key) {
    case "ocean":
      return [0x036482, 0x50d5ca];
    case "spring":
      return [0x166785, 0x6fe1bb];
    case "reef":
      return [0x033866, 0x31b9c9];
    case "castle":
      return [0x255570, 0x5faeb8];
    case "gorge":
      return [0x125d8c, 0x79dafa];
    case "fields":
      return [0x307981, 0xb0d282];
    default:
      return undefined;
  }
}
// Curve slabs store the two cross-sections as [left, right, right, left].
// Follow the two longitudinal edges, including the outside of tight hairpins.
function trimBend(k: Kit, r: CustomSolid, t: Tour) {
  const points = r.footprint!;
  // Editor cuts also use four-point footprints. Their cut faces are
  // internal seams, not a joined pair of road cross-sections.
  if (points.length !== 4 || r.invisible || r.yaw || r.angle || r.roll ||
      r.id.includes("-piece-") || !/^(r-)|-curve-/.test(r.id)) return;
  const [base, stripe] = t.theme.palette;
  for (const side of [0,2]) {
    const a=points[side+1], b=points[(side+2)%4];
    const x=(a.x+b.x)/2, z=(a.z+b.z)/2;
    const len=Math.hypot(b.x-a.x,b.z-a.z);
    if (len < .01) continue;
    const yaw=Math.atan2(b.x-a.x,b.z-a.z);
    const inset=Math.sign(z*Math.sin(yaw)-x*Math.cos(yaw))*.28;
    k.at({x:r.x+x+Math.cos(yaw)*inset,y:r.y+r.h/2,z:r.z+z-Math.sin(yaw)*inset,yaw},()=>{
      k.box(base,0,.05,0,.59,.11,len+.08);
      k.box(stripe,0,.129,0,.57,.09,len*.57);
    });
  }
}

function trimRoad(k: Kit, r: CustomSolid, t: Tour, roads: CustomSolid[]) {
  if (r.footprint) return trimBend(k,r,t);
  if (r.id.includes("-pad-")) return;
  const {
    landscape: w,
    palette: [c, b, d],
  } = t.theme;
  if (
    r.w < 5 ||
    r.w > 42 ||
    r.d < 3 ||
    r.invisible ||
    r.footprint ||
    r.pianoKey !== undefined
  )
    return;
  const pose = { x: r.x, y: r.y, z: r.z, yaw: r.yaw ?? 0 };
  const joins = roads.filter(other => other!==r && !other.footprint && other.w>=5 &&
    !other.invisible && Math.abs(other.y+other.h/2-r.y-r.h/2)<.18 &&
    Math.abs(Math.sin((other.yaw??0)-pose.yaw))>.08 &&
    Math.hypot(other.x-r.x,other.z-r.z)<(other.d+other.w+r.w+r.d)*.5);
  const count = Math.ceil(r.d / (joins.length ? 4 : 24));
  for (let j = 0; j < count; j++) {
    const length = r.d / count,
      u = (j + 0.5) * length - r.d / 2;
    const rot = new T.Euler(r.angle ?? 0, r.yaw ?? 0, r.roll ?? 0, "YXZ");
    const loc = new T.Vector3(0, r.h / 2, u)
      .applyEuler(rot)
      .add(new T.Vector3(r.x, r.y, r.z));
    k.at(
      { ...pose, x: loc.x, y: loc.y, z: loc.z },
      () => {
        const seg = k.group(0, 0, 0, 0, () => {
          for (const s of both) {
            const x = s * (r.w / 2 - 0.28);
            // At branches and crossover pads the shared pavement must stay clear.
            if (joins.some(other=>{
              const dx=loc.x+x*Math.cos(pose.yaw)-other.x, dz=loc.z-x*Math.sin(pose.yaw)-other.z;
              const c=Math.cos(other.yaw??0), s=Math.sin(other.yaw??0);
              return Math.abs(dx*c-dz*s)<other.w/2+.12 && Math.abs(dx*s+dz*c)<other.d/2+.12;
            })) continue;
            const electric = [
              "orbit",
              "city",
              "board",
              "volcano",
              "crypt",
              "works",
            ].includes(w);
            if (electric) {
              k.box(0x222037, x, 0.034, 0, 0.65, 0.13, length);
              k.light(
                w === "volcano" ? 0xff9031 : s > 0 ? d : b,
                x,
                0.116,
                0,
                0.19,
                0.05,
                length * 0.96,
              );
              k.light(
                w === "volcano" ? 0xffc852 : b,
                x - 0.5 * s,
                0.079,
                0,
                0.12,
                0.05,
                length * 0.63,
              );
            } else {
              k.box(c, x, 0.05, 0, 0.59, 0.11, length);
              k.box(
                w === "ocean" ? 0xf7df96 : b,
                x,
                0.129,
                0,
                0.57,
                0.09,
                length * 0.43,
              );
            }
            if (w === "ocean") {
              k.rod(0x693c24, x + s * 0.5, -2, 0, 0.79, 6.5);
              k.rod(0xffda87, x + s * 0.5, 0.65, 0, 0.84, 0.2);
              k.ring(0xb2ffff, x + s * 0.5, -0.02, 0, 2, 2, true, true, true);
            }
            if (w === "fields" || w === "desert" || w === "west") {
              for (let h = 0; h < 2; h++)
                k.box(
                  w === "fields" ? 0x704223 : 0xad6238,
                  x * 0.59 + s * h * 1.63,
                  0.058,
                  0,
                  0.24,
                  0.026,
                  length * 0.93,
                );
            }
            if (w === "board") {
              for (let j = 0; j < 3; j++)
                k.light(
                  b,
                  x - s * j * 0.66,
                  0.07,
                  0,
                  0.085,
                  0.045,
                  length * 0.62,
                );
              k.ball(d, x - s, 0.14, 0, 0.6, 0.26, 0.6, true);
            }
          }
        });
        seg.rotation.set(r.angle ?? 0, 0, r.roll ?? 0, "YXZ");
      },
      195,
    );
  }
}

function detail(
  k: Kit,
  tour: Tour,
  a: Frame,
  index: number,
  side: number,
  seed: number,
) {
  const {
    landscape: w,
    palette: [c, b, d],
  } = tour.theme;
  const { box, light, rod, ball } = k;
  const h = seed * 3;
  if (w === "volcano" || w === "crypt") return;
  if (w === "desert" || w === "jungle") {
    k.part(
      "stone",
      0xa69873,
      0,
      0,
      0,
      4 + h,
      3 + h,
      5,
      0,
      seed * 3,
      0,
      "rock_06",
    );
    rod(0x452622, 0, 3, 0, 0.43, 6);
    rod(0xffb366, 0, 5.8, 0, 1.12, 0.42);
    for (let j = 0; j < 4; j++)
      ball(
        j % 2 ? b : 0xffec9c,
        0.47 * Math.sin(j * 2),
        6 + j * 0.27,
        0.47 * Math.cos(j),
        0.86,
        1.4,
        0.88,
        true,
      );
  } else if (w === "west" || w === "fields" || w === "snow") {
    for (const x of [-3, 3]) box(0x8c4c2f, x, 1.3, 0, 0.45, 3.15, 0.41);
    for (const y of [1, 2])
      box(w === "snow" ? 0xf3f8ff : 0xa35830, 0, y, 0, 8.1, 0.36, 0.24);
    if (w === "snow") ball(0xeef9ff, 0, 0.3, 1, 9, 2.2, 4);
    if (w === "west")
      for (const x of [-1.8, 1.8]) {
        rod(0x207453, x, 2, 2, 0.82, 5);
        ball(0x439631, x, 4.6, 2, 1);
      }
  } else if (
    w === "spring" ||
    w === "castle" ||
    w === "park" ||
    w === "party" ||
    w === "toys"
  ) {
    rod(0x574033, 0, 3, 0, 0.25, 6);
    if (w === "spring") {
      ball(c, 0, 6, 0, 2.4, 3, 2.4, true);
      for (const y of [4.6, 7.4]) rod(0x302234, 0, y, 0, 1.3, 0.47);
    } else if (w === "castle") {
      box(b, 1.7, 5, 0, 3.4, 2.7, 0.15);
      box(d, 1.7, 5, 0, 0.38, 2.7, 0.27);
    } else {
      ball(index % 2 ? c : d, 0, 7, 0, 2.9, 3.8, 2.9);
      ball(0xffffbc, 0.55, 7.7, -1, 0.58, 0.87, 0.31, true);
    }
  } else if (w === "garden" || w === "reef") {
    for (let j = 0; j < 7; j++) {
      const x = Math.sin(j * 3.7) * 4;
      k.part(
        "cone",
        w === "reef" ? 0x24c39f : 0x679535,
        x,
        1 + h,
        Math.cos(j * 2) * 3,
        1.57,
        6 + h,
        1,
        0,
        0,
        x * 0.16,
      );
      ball(
        w === "reef" ? 0x71eeff : ivory,
        x,
        5 + h + x,
        1,
        0.38,
        0.38,
        0.38,
        true,
      );
    }
  } else if (w === "plant" || w === "works" || w === "kitchen") {
    for (let j = 0; j < 3; j++) {
      rod(j % 2 ? c : 0x584238, j * 1.76, 1.45, 0, 1.6, 3);
      rod(b, j * 1.76, 2.5, 0, 1.66, 0.28);
    }
  } else if (w === "ocean") {
    for (const x of [-2, 2]) {
      rod(wood, x, 0.2, 0, 1.1, 4);
      rod(0xcbb282, x, 1.75, 0, 1.15, 0.41);
    }
    box(wood, 0, 1.1, 0, 5, 0.33, 1);
  } else if (w === "cloud") {
    for (let j = 0; j < 4; j++) ball(ivory, j, 0, j * 0.5, 4, 3, 4);
  } else {
    box(ink, 0, 2, 0, 1.21, 5, 1.21);
    for (let i = 0; i < 4; i++)
      light(i % 2 ? d : b, 0, 3 + i * 0.37, 0, 1.27, 0.22, 1.27);
  }
}
const ivory = 0xffefdc,
  ink = 0x242431,
  wood = 0x623526;
function populate(k: Kit, tour: Tour, run: TrackRun) {
  if(tour.tomb) {
    pyramid(k,tour,tour.tomb,run.track.custom!.solids,run.track.id==="custom:pyramid-panic");
    return;
  }
  if (run.track.id === "haunted-hollow") return;
  if (run.track.id === "custom:catapult-field") {
    k.at({x:0, y:0, z:200, yaw:0}, () => {
      for (let j=-4;j<=4;j++) for(let i=-5;i<=5;i++)
        k.part("cone", (i+j)%2 ? 0xe9d9bc : 0xd69665, j,-10.8,i,.94,5,.94);
      for (const side of both) {
        k.box(0x412c20,5.12*side,-6,0,.24,12,12);
        k.box(0x412c20,0,-6,6.12*side,10,12,.24);
        for(let i=-4;i<=4;i++)
          k.box(i%2 ? 0xffc236 : 0x211820,i,.06,6.25*side,1,.11,.5);
      }
    });
  }
  if (run.track.id==="custom:fairground" || run.track.id==="custom:ring-chase"){
    // Authored rides and collectible rings are the navigation markers here.
    return;
  }
  if (run.track.legacy) {
    for(const side of [-1,1]){
      for(let z=-95;z<=115;z+=30)k.at({x:65*side,y:0,z,yaw:0},()=>{
        for(let row=0;row<7;row++){
          const x=side*row*3,y=row*1.6;
          k.box(0x293358,x,y-1,0,4.96,1.2,30);
          for(let j=0;j<12;j++){
            const color=[0xf46747,0xf7cb50,0x65d7da,0xf5eee0,0x5c7deb][(j+row*2)%5];
            k.ball(color,x,y+.3,j*2.5-14,1.28,1.68,1.29);
            k.ball(0xffc495,x,y+1.39,j*2.5-14,.9);
          }
        }
      },240);
      k.at({x:side*92,y:0,z:204,yaw:-side*.84},()=>landmark(k,tour.theme,0.5,true),370);
    }
    return;
  }
  const f = tour.theme,
    w = f.landscape,
    p = tour.path;
  let state = 1234;
  for (const ch of run.track.id)
    state = Math.imul(state, 31) + ch.charCodeAt(0);
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const safe = (a: Frame, r: number) =>
    !p.some((v) => (a.x - v.x) ** 2 + (a.z - v.z) ** 2 < r * r);
  const solids = run.track.custom?.solids ?? [];
  const roads = solids.filter(s=>s.kind==="road" || s.kind==="ramp" || s.kind==="tile");
  for (const s of roads) trimRoad(k, s, tour, roads);
  for (const deck of alternateLane(run.track)) {
    const at = { ...deck, yaw: deck.yaw ?? 0 };
    k.at(at, () => {
      if (tour.platform?.id === deck.id) {
        movingDeck(k, deck, tour.platform);
        return;
      }
      const surface = k.group(0, 0, 0, 0, () => {
        for (const x of [-2.52, 2.52]) {
          k.light(0x39ffdf, x, 0.2, 0, 0.18, 0.06, deck.d);
          for (let z = 1; z < deck.d; z += 2)
            k.box(0x252538, x, 0.245, z - deck.d / 2, 0.24, 0.06, 0.86);
        }
      });
      surface.rotation.set(deck.angle ?? 0, 0, deck.roll ?? 0, "YXZ");
    });
  }
  habitat(k, tour, solids, rand);
  if (
    [
      "party",
      "snow",
      "crypt",
      "toys",
      "plant",
      "park",
      "gorge",
      "orbit",
      "volcano",
      "spring",
      "fields",
      "kitchen",
    ].includes(w)
  )
    approach(k, tour);
  const occupied: Frame[] = [];
  const indoor = ["party", "toys", "kitchen"].includes(w);
  const stride = Math.max(2, Math.ceil(p.length / 60));
  for (let i = 0; i < p.length; i += stride) {
    const a = p[i];
    for (const s of both) {
      const seed = rand(),
        big = (i / stride + (s > 0 ? 0 : 1)) % 3 === 0;
      const terrain = ["volcano", "west", "gorge"].includes(w);
      const range = (big ? (indoor ? 64 : 46) : 30) + seed * (big ? 16 : 7);
      const b = offset(a, s * range, 0, rand() * 7);
      if (
        safe(b, big ? 23 : 14) &&
        !occupied.some(
          (q) => Math.hypot(q.x - b.x, q.z - b.z) < (big ? 23 : 12),
        )
      ) {
        b.y =
          w === "cloud" ? -12 : terrain ? a.y - 6 : Math.min(a.y - 2, 0) - 0.15;
        b.yaw += s * (1.54 + (rand() - 0.5) * 1.1);
        occupied.push(b);
        k.breakable(tour, b, () => landmark(k, f, seed, big), big ? 300 : 175);
      }
      const small = offset(a, s * (14 + rand() * 3), -2.26);
      if (
        safe(small, 10) &&
        !["chompworks", "bouncy-house"].includes(run.track.id.slice(7))
      ) {
        small.yaw -= (s * pi) / 2;
        k.breakable(tour, small, () => detail(k, tour, a, i / stride, s, seed), 115);
      }
    }
  }
  const star = run.track.goldStars?.[0];
  if (star && tour.scene === "lift" && w === "reef") {
    k.at({ ...star, yaw: 0 }, () => {
      for (let i = 0; i < 24; i++) {
        const a = 2.4 * i,
          r = 2.4 + (i % 6) * 0.51;
        const bubble = k.group(r * Math.cos(a), 0, r * Math.sin(a), 0, () => {
          k.ball(0x71f5ff, 0, 0, 0, 0.31, 0.43, 0.31, true);
          k.ball(0xeeffff, 0.07, 0.12, 0.09, 0.13, 0.13, 0.13, true);
        });
        k.animate((t) => {
          const h = (t * 0.63 + i / 24) % 1;
          bubble.position.y = -6.5 + 7 * h;
          bubble.scale.setScalar(Math.sin(Math.PI * h));
        });
      }
    });
  }
  if (tour.crossing) {
    const { pose, cars } = tour.crossing;
    k.at(pose, () => {
      k.box(0x4d4951,0,-pose.y-.02,0,51,.24,8);
      for(const side of both) k.box(0xf8c867,0,.12-pose.y,side*3.55,51,.04,.2);
      for(const car of cars){
        const color = [0xb33236,0x2a8482,0xffb433,0x659443][car.index];
        const node = k.group(0,0,0,0,()=>prop(k,"cart",color,0x191916,0xf8d662),.9);
        k.animate(time=>{
          const hit=car.crash;
          if(!hit) {node.position.x=trafficX(car,time);return;}
          const age=time-hit.time;
          node.position.set(hit.x+age*9,17*age-10*age*age,hit.direction*age*16);
          node.rotation.set(8*age,3*age,age*4);
          node.scale.setScalar(.9*Math.min(1,Math.max(0,(1.7-age)*5)));
          node.visible=age<1.7;
        });
      }
    });
  }
  for (const e of tour.events) stage(k, e, f);
}

export class TourView extends T.Group {
  private run?: TrackRun;
  private kit?: Kit;
  private arrows?: TombArrows;
  private trailer?: T.Object3D;
  private water?: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  update(
    run: TrackRun | undefined,
    focus: T.Vector3,
    camera: T.Vector3,
    low: boolean,
    rotation: T.Quaternion,
  ) {
    if (run !== this.run) {
      this.arrows?.dispose();
      this.arrows=undefined;
      this.kit?.dispose();
      this.water?.geometry.dispose();
      this.water?.material.dispose();
      this.clear();
      this.kit = undefined;
      this.trailer = undefined;
      this.water = undefined;
      this.run = run;
      if (run?.tour) {
        const tour = run.tour;
        this.kit = new Kit();
        tour.scenery.length = 0;
        populate(this.kit, tour, run);
        if (tour.scene === "delivery") this.trailer = trailer(this.kit, tour);
        this.kit.build();
        this.add(this.kit);
        if(tour.tomb)this.add(this.arrows=new TombArrows(tour.tomb));
        const colors = waterLevel(tour.theme.landscape);
        if (
          colors &&
          !["fields", "spring", "castle", "reef"].includes(tour.theme.landscape)
        ) {
          this.water = new T.Mesh(
            new T.PlaneGeometry(1500, 1500),
            river(colors[0], colors[1]),
          );
          this.water.rotation.x = -pi / 2;
          this.water.position.y =
            tour.theme.landscape === "ocean"
              ? 0.009
              : tour.theme.landscape === "gorge"
                ? -18
                : -2.3;
          this.add(this.water);
        }
      }
    }
    if (!run?.tour) return;
    if (this.water) {
      this.water.position.x = Math.round(focus.x / 200) * 200;
      this.water.position.z = Math.round(focus.z / 200) * 200;
      this.water.material.uniforms.time.value = run.elapsed;
    }
    if (this.trailer) {
      this.trailer.position.copy(focus);
      this.trailer.quaternion.copy(rotation);
      this.trailer.visible = !run.awaitingRespawn && run.status !== "failed";
    }
    this.arrows?.update(run.elapsed);
    this.kit?.update(run.elapsed, focus, camera, low);
  }
}
