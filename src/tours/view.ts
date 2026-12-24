import * as T from "three";
import { TombArrows } from "./arrows";
import type { Kit } from "./kit";
import { layout } from "./layout";
import { BAY_DEPTH, GORGE_WATER_Y } from "./tour";
import { trailer } from "./trailer";
import type { TrackRun } from "../track-run";

const pi = Math.PI;
function river(color: number, foam: number) {
  return new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      opacity: { value: 1 },
      deep: { value: new T.Color(color) },
      shallow: { value: new T.Color(foam) },
    },
    vertexShader: `varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world;uniform float time,opacity;uniform vec3 deep,shallow;
 void main(){
 vec2 uv=world.xz*.18;
 float t=time*.65;
 float h=sin(uv.x*1.4+sin(uv.y*1.8+t)+t)+.65*cos(uv.y*3.2+sin(uv.x*2.-t))+.31*sin(uv.y*9.-uv.x*3.+t*3.);
 float ripple=sin(uv.y*12.+sin(uv.x*6.+t)*1.6+t*2.);
 vec3 col=mix(deep,shallow,clamp(.28+h*.16,0.,.95));
 col+=vec3(.76)*smoothstep(1.23,1.75,h+ripple*.22);
 float fade=smoothstep(85.,400.,distance(world,cameraPosition));
 gl_FragColor=vec4(mix(col,shallow,fade*.5),opacity);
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
export class TourView extends T.Group {
  private run?: TrackRun;
  private kit?: Kit;
  private arrows?: TombArrows;
  private trailer?: T.Object3D;
  private water?: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private seabed?: T.MeshBasicMaterial;
  update(
    run: TrackRun | undefined,
    focus: T.Vector3,
    camera: T.Vector3 | undefined,
    low: boolean,
    rotation: T.Quaternion,
  ) {
    if (run !== this.run) {
      this.arrows?.dispose();
      this.arrows=undefined;
      this.kit?.dispose();
      this.water?.geometry.dispose();
      this.water?.material.dispose();
      this.seabed?.dispose();
      this.seabed = undefined;
      this.clear();
      this.kit = undefined;
      this.trailer = undefined;
      this.water = undefined;
      this.run = run;
      if (run?.tour) {
        const tour = run.tour;
        this.kit = layout(tour, run.track);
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
                ? GORGE_WATER_Y
                : -2.3;
          if (tour.theme.landscape === "ocean" || run.track.id === "sky-slide") {
            this.water.material.transparent = true;
            this.water.material.uniforms.opacity.value = 0.78;
            this.seabed = new T.MeshBasicMaterial({ color: 0x04374b });
            const bottom = new T.Mesh(this.water.geometry, this.seabed);
            // The parent's local Z points up after the surface rotation.
            bottom.position.z = -BAY_DEPTH - (tour.theme.landscape === "ocean" ? this.water.position.y : 0);
            this.water.add(bottom);
          }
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
