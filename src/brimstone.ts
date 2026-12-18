import * as T from "three";
import type { Simulation } from "./simulation";

/** World-space embers retain the path through a turn. */
export class BrimstoneTrail extends T.Group {
  private light = new T.PointLight(0xff1500, 60, 7);
  private sparks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.8,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    192,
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
    if (last?.t !== s.time)
      this.history.push({ p: p.clone(), q: q.clone(), t: s.time });
    while (this.history.length && s.time - this.history[0].t > 0.46)
      this.history.shift();
    const o = new T.Object3D(),
      col = new T.Color();
    let count = 0;
    for (let i = this.history.length - 1; i >= 0 && count < 192; i--) {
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
        o.scale
          .set(0.22, 0.27, 0.52)
          .multiplyScalar(life * (0.8 + 0.21 * Math.sin(phase)));
        o.updateMatrix();
        this.sparks.setMatrixAt(count, o.matrix);
        this.sparks.setColorAt(
          count++,
          col.setRGB(life * 1.6, 0.12 * life ** 7, 0.004),
        );
      }
    }
    this.sparks.count = count;
    this.sparks.instanceMatrix.needsUpdate = true;
    if (this.sparks.instanceColor) this.sparks.instanceColor.needsUpdate = true;
    this.light.position.set(0, 0.43, -3.6).applyQuaternion(q).add(p);
    this.light.intensity = 59 + Math.sin(s.time * 37) * 14;
  }
}
