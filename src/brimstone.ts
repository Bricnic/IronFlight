import * as T from "three";
import type { Simulation } from "./simulation";

/** World-space embers retain the path through a turn. */
export class BrimstoneTrail extends T.Group {
  private light = new T.PointLight(0xff1500, 60, 7);
  private sparks = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 corner;
        varying vec3 fuel;
        void main(){
          vec4 center=modelViewMatrix*instanceMatrix[3];
          center.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
          gl_Position=projectionMatrix*center;
          corner=position.xy;
          fuel=instanceColor;
        }`,
      fragmentShader: `
        varying vec2 corner;
        varying vec3 fuel;
        void main(){
          float r2=dot(corner,corner);
          float core=exp(-6.0*r2);
          float halo=0.23*pow(max(0.,1.-r2),2.);
          gl_FragColor=vec4(fuel*(core+halo),1.);
        }`,
    }),
    512,
  );
  private history: { p: T.Vector3; q: T.Quaternion; t: number }[] = [];
  constructor() {
    super();
    this.sparks.frustumCulled = false;
    this.add(this.light, this.sparks);
  }
  update(s: Simulation, p: T.Vector3, q: T.Quaternion) {
    this.visible =
      s.vehicleId === "brimstone" &&
      s.status === "driving" &&
      !s.parts.get("bed")?.body;
    if (!this.visible) {
      this.history.length = 0;
      return;
    }
    const last = this.history.at(-1);
    if (last && (last.t > s.time || last.p.distanceToSquared(p) > 100))
      this.history.length = 0;
    // Resample long frames to avoid gaps between the exhaust plumes.
    if (last && this.history.length && s.time > last.t) {
      const n = Math.min(32, Math.ceil((s.time - last.t) * 90 - 0.00001));
      for (let i = 1; i < n; i++)
        this.history.push({
          p: last.p.clone().lerp(p, i / n),
          q: last.q.clone().slerp(q, i / n),
          t: last.t + ((s.time - last.t) * i) / n,
        });
    }
    if (last?.t !== s.time)
      this.history.push({ p: p.clone(), q: q.clone(), t: s.time });
    while (this.history.length && s.time - this.history[0].t > 0.46)
      this.history.shift();
    const o = new T.Object3D(),
      col = new T.Color();
    let count = 0;
    for (let i = this.history.length - 1; i >= 0 && count <= 504; i--) {
      const h = this.history[i],
        age = s.time - h.t,
        life = 1 - age / 0.46;
      for (let j = 0; j < 4; j++) {
        const phase = 247 * h.t + j * 41;
        o.position
          .set(
            (j % 2 ? 1 : -1) * (j < 2 ? 0.52 : 1.06) + age * Math.sin(phase),
            0.47 + age * (1.6 + Math.cos(phase)),
            -3.01 - age * 4,
          )
          .applyQuaternion(h.q)
          .add(h.p);
        o.quaternion.copy(h.q);
        const flicker = 0.95 + 0.15 * Math.sin(phase);
        o.scale.set(0.48, 0.68, 1).multiplyScalar(flicker * life ** 0.62);
        o.updateMatrix();
        this.sparks.setMatrixAt(count, o.matrix);
        this.sparks.setColorAt(
          count++,
          col.setRGB(0.92 * life, 0.24 * life ** 7, 0.02 * life ** 9),
        );
        // Individual sparks break away and drift above the red exhaust.
        if (i % 2 === 0) {
          o.position.add(
            new T.Vector3(
              Math.sin(phase) * age * 3,
              age * (2 + Math.cos(phase) * 2),
              age * 0.5,
            ).applyQuaternion(h.q),
          );
          o.scale.set(0.06, 0.15, 1).multiplyScalar(flicker * Math.sqrt(life));
          o.updateMatrix();
          this.sparks.setMatrixAt(count, o.matrix);
          this.sparks.setColorAt(
            count++,
            col.setRGB(2 * life, 0.65 * life, 0.02),
          );
        }
      }
    }
    this.sparks.count = count;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
    this.light.position.set(0, 0.43, -3.6).applyQuaternion(q).add(p);
    this.light.intensity = 59 + Math.sin(s.time * 37) * 14;
  }
}
