import * as T from "three";
import type { Rig } from "./rig";

// All lanterns, mushroom gills and motes share one transparent draw.
// Depth test keeps the mist behind solid foliage, even without shadows.
export class MarshLights extends T.Mesh<
  T.InstancedBufferGeometry,
  T.ShaderMaterial
> {
  private spots: T.InstancedBufferAttribute;
  private tints: T.InstancedBufferAttribute;
  private point = new T.Vector3();
  constructor() {
    const quad = new T.PlaneGeometry(2, 2);
    const geo = new T.InstancedBufferGeometry();
    geo.setIndex(quad.index);
    geo.setAttribute("position", quad.attributes.position);
    super(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
    attribute vec4 spot;
    attribute vec3 tint;
    varying vec2 local;
    varying vec3 glow;
    void main(){
      vec4 p=modelViewMatrix*vec4(spot.xyz,1.);
      local=position.xy;
      p.xy+=local*spot.w;
      glow=tint*smoothstep(1.,10.,-p.z)*(1.-smoothstep(62.,135.,-p.z));
      gl_Position=projectionMatrix*p;
    }`,
        fragmentShader: `
    varying vec2 local;
    varying vec3 glow;
    void main(){
      float d=dot(local,local);
      float light=.28*pow(max(0.,1.-d),5.)+.6*exp(-38.*d);
      gl_FragColor=vec4(glow,light);
      #include <colorspace_fragment>
    }`,
      }),
    );
    this.spots = new T.InstancedBufferAttribute(
      new Float32Array(2048 * 4),
      4,
    ).setUsage(T.DynamicDrawUsage);
    this.tints = new T.InstancedBufferAttribute(
      new Float32Array(2048 * 3),
      3,
    ).setUsage(T.DynamicDrawUsage);
    geo.setAttribute("spot", this.spots);
    geo.setAttribute("tint", this.tints);
    this.frustumCulled = false;
  }
  update(rigs: Rig[], car: T.Vector3, t: number) {
    let n = 0;
    for (const r of rigs) {
      if (
        !r.active ||
        r.p.invisible ||
        r.origin.distanceToSquared(car) > 142 ** 2
      )
        continue;
      const spot = (
        x: number,
        y: number,
        z: number,
        size: number,
        red: number,
        green: number,
        blue: number,
      ) => {
        if (n >= this.spots.count) return;
        this.point
          .set(x, y, z)
          .multiplyScalar(r.scale)
          .applyQuaternion(r.basis)
          .add(r.origin);
        this.spots.setXYZW(
          n,
          this.point.x,
          this.point.y,
          this.point.z,
          size * r.scale,
        );
        this.tints.setXYZ(n++, red, green, blue);
      };
      const seed = r.origin.x * 0.11 + r.origin.z * 0.34;
      if (r.p.kind === "lantern-cap") {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          spot(
            4.7 * Math.sin(a),
            13.65,
            4.7 * Math.cos(a),
            4.2,
            0.35,
            0.19,
            0.98,
          );
        }
        for (let i = 0; i < 10; i++) {
          const a = i * 2.4 + seed + t * 0.42;
          spot(
            8 * Math.sin(a),
            3 + 2.4 * Math.sin(t + i + seed),
            7 * Math.cos(a),
            0.33 + 0.16 * Math.cos(t * 3 + i),
            0.13,
            1,
            0.57,
          );
        }
      } else if (r.p.kind === "dew-lantern") {
        spot(1.9, 5.76, -0.42, 5.1, 0.13, 1, 0.7);
        spot(1.94, 4.28, -0.22, 3.5, 0.21, 0.88, 1);
      } else if (r.p.kind === "spore-puff" && r.warning) {
        for (let j = 0; j < 13; j++) {
          const a = (t * 0.82 + j / 13) % 1;
          spot(
            6.6 * a * Math.sin(j * 11),
            5.6 - a * a * 4.1,
            6.6 * a * Math.cos(j * 11),
            3.8,
            1,
            0.15,
            0.6,
          );
        }
      }
    }
    this.geometry.instanceCount = n;
    this.spots.needsUpdate = this.tints.needsUpdate = true;
  }
  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
