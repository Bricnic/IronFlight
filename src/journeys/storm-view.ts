import * as T from "three";
import { STORM_RADIUS, type Storms, type Strike } from "./storms";

// Soft backlit cloud lobes in a single batch per bank. Thin the near side
// between camera and car so the player can still pick out their own vehicle.
function bank(center: T.Vector3, index: number) {
  const geo = new T.InstancedBufferGeometry();
  const quad = new T.PlaneGeometry(2, 2);
  geo.setIndex(quad.index);
  geo.setAttribute("position", quad.attributes.position);
  const lobes: number[] = [];
  for (let i = 0; i < 80; i++) {
    const u = i / 80,
      angle = i * 2.39996 + index,
      y = 2 * u - 1;
    const r = Math.sqrt(1 - y * y);
    const radius = STORM_RADIUS * (0.42 + 0.18 * Math.cos(i * 37));
    const offset = STORM_RADIUS * 1.06 - radius * 0.87;
    lobes.push(
      Math.cos(angle) * r * offset,
      y * offset,
      Math.sin(angle) * r * offset,
      radius,
    );
  }
  geo.setAttribute(
    "lobe",
    new T.InstancedBufferAttribute(new Float32Array(lobes), 4),
  );
  geo.instanceCount = lobes.length / 4;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), STORM_RADIUS * 1.25);
  const material = new T.ShaderMaterial({
    uniforms: { flash: { value: 0 }, time: { value: 0 }, carZ: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      uniform float carZ;
      attribute vec4 lobe;
      varying vec2 local;
      varying float height, weight, mist;
      void main(){
        vec3 puff=lobe.xyz;
        puff.x+=.72*sin(time*.67+puff.z);
        puff.y+=.45*cos(time+puff.x);
        vec4 view=modelViewMatrix*vec4(puff,1.);
        height=puff.y/18.;
        weight=smoothstep(-18.,3.,puff.z-carZ);
        mist=1.-smoothstep(135.,340.,-view.z);
        local=position.xy;
        view.xy+=local*lobe.w;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader: `
      uniform float flash;
      varying vec2 local;
      varying float height, weight, mist;
      void main(){
        float r=length(local);
        float density=1.-smoothstep(.36,1.,r);
        float lit=clamp(.26+.53*height+.23*local.y+.07*local.x,0.,1.);
        vec3 cloud=mix(vec3(.009,.011,.028),vec3(.21,.25,.36),lit);
        cloud+=vec3(.43,.65,1.)*flash*(1.-.6*r);
        gl_FragColor=vec4(cloud, .8*density*mist*mix(.025,1.,weight));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.position.copy(center);
  return mesh;
}
export class StormView extends T.Group {
  private banks: ReturnType<typeof bank>[];
  private bolts = new T.InstancedMesh(
    new T.CylinderGeometry(1, 1, 1, 5),
    new T.MeshBasicMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
    }),
    96,
  );
  private stamp = new T.Object3D();
  private tint = new T.Color();
  constructor(private storms: Storms) {
    super();
    this.banks = storms.cells.map(bank);
    this.bolts.frustumCulled = false;
    this.bolts.renderOrder = 4;
    this.bolts.count = 0;
    this.add(...this.banks, this.bolts);
  }
  private arc(
    start: T.Vector3,
    end: T.Vector3,
    thickness: number,
    color: number,
  ) {
    const b = this.stamp;
    b.position.lerpVectors(start, end, 0.5);
    b.scale.set(thickness, start.distanceTo(end) + 0.06, thickness);
    b.quaternion.setFromUnitVectors(
      this.up,
      end.clone().sub(start).normalize(),
    );
    b.updateMatrix();
    this.bolts.setMatrixAt(this.bolts.count, b.matrix);
    this.bolts.setColorAt(this.bolts.count++, this.tint.setHex(color));
  }
  private bolt(hit: Strike, age: number) {
    const { point, cell } = hit;
    const from = cell.clone().add(new T.Vector3(0, STORM_RADIUS, 0));
    const seed = Math.floor(age * 28) + hit.at * 13;
    let last = from;
    for (let i = 1; i <= 15; i++) {
      const v = from.clone().lerp(point, i / 15);
      const w = i === 15 ? 0 : 1.7;
      v.x += Math.sin(i * 137 + seed) * w;
      v.z += Math.cos(i * 13 - seed) * w;
      this.arc(last, v, 0.24, 0x6193ff);
      this.arc(
        last.clone().addScalar(-0.15),
        v.clone().addScalar(-0.15),
        0.14,
        0xffffff,
      );
      if (i % 4 === 2)
        this.arc(
          v,
          v.clone().add(new T.Vector3(Math.sin(i) * 5, -3, -2)),
          0.075,
          0xc8edff,
        );
      last = v;
    }
  }
  update(time: number, carZ: number) {
    this.bolts.count = 0;
    for (const cloud of this.banks) {
      const u = cloud.material.uniforms;
      u.time.value = time;
      u.carZ.value = carZ - cloud.position.z;
      u.flash.value = 0;
    }
    for (const strike of [this.storms.playerStrike, this.storms.birdStrike]) {
      if (!strike) continue;
      const age = time - strike.at;
      if (age > 0.28) continue;
      const u =
        this.banks[this.storms.cells.indexOf(strike.cell)].material.uniforms;
      u.flash.value = Math.max(u.flash.value, 1 - age / 0.28);
      if (age < 0.2) this.bolt(strike, age);
    }
    this.bolts.instanceMatrix.needsUpdate = true;
    if (this.bolts.instanceColor) this.bolts.instanceColor.needsUpdate = true;
  }
  dispose() {
    this.banks.forEach((b) => b.material.dispose());
    this.bolts.material.dispose();
    this.bolts.dispose();
  }
}
