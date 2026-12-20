import * as T from "three";
import { extension, type Trap } from "./prize-traps";

// One batch per material, even for a full double row. The lights are
// unlit strips, so firing a trap never allocates a light or shadow map.
const box = new T.BoxGeometry();
const spike = new T.ConeGeometry(0.42, 1, 5);
const piston = new T.CylinderGeometry(0.35, 0.4, 1, 8);
const steel = new T.MeshStandardMaterial({
  color: 0x41404b,
  metalness: 0.45,
  roughness: 0.52,
});
const light = new T.MeshBasicMaterial();
const finishes = {
  teeth: new T.MeshStandardMaterial({
    color: 0xffdfac,
    metalness: 0.54,
    roughness: 0.35,
  }),
  ice: new T.MeshStandardMaterial({
    color: 0xb6efff,
    emissive: 0x194883,
    roughness: 0.18,
  }),
  piston: new T.MeshStandardMaterial({
    color: 0xff8837,
    metalness: 0.36,
    roughness: 0.34,
  }),
};
const safe = new T.Color(0x3ee6b4),
  warning = new T.Color(0xffaa10),
  hot = new T.Color(0xff2613);
const pose = new T.Object3D();

export function trapBatch(t: Trap) {
  const group = new T.Group(),
    n = t.plates.length;
  const frames = new T.InstancedMesh(box, steel, n);
  const signals = new T.InstancedMesh(box, light, n * 2);
  const heads = new T.InstancedMesh(
    t.style === "piston" ? piston : spike,
    finishes[t.style],
    n * 4,
  );
  group.add(frames, signals, heads);
  group.position.copy(t.origin);
  group.rotation.y = t.yaw;
  group.visible = !t.invisible;
  const size=t.size??1;
  group.scale.setScalar(size);
  const c = Math.cos(t.yaw),
    s = Math.sin(t.yaw);
  const local = t.plates.map((p) => {
    const x = p.x - t.origin.x,
      z = p.z - t.origin.z;
    return {
      x: (x * c - z * s)/size,
      y: (p.y - t.origin.y)/size,
      z: (x * s + z * c)/size,
      phase: p.phase,
    };
  });
  function set(
    mesh: T.InstancedMesh,
    i: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    mesh.setMatrixAt(i, pose.matrix);
  }
  local.forEach(({ x, y, z }, i) => {
    set(frames, i, x, y + 0.04, z, 1.97, 0.19, 1.97);
    for (let j = 0; j < 2; j++)
      set(
        signals,
        2 * i + j,
        x,
        y + 0.145,
        z + (j ? -0.87 : 0.87),
        1.75,
        0.045,
        0.13,
      );
  });
  function update(time: number) {
    local.forEach(({ x, y, z, phase }, i) => {
      const wave = (time + phase) % t.period;
      const height = 0.13 + 2.2 * extension(time, t.period, phase);
      const led =
        wave < 0.86
          ? safe
          : wave >= 1.55
            ? hot
            : Math.sin(wave * 30) > 0
              ? warning
              : hot;
      for (let j = 0; j < 2; j++) signals.setColorAt(2 * i + j, led);
      for (let j = 0; j < 4; j++)
        set(
          heads,
          i * 4 + j,
          x + (j & 1 ? 0.46 : -0.46),
          y + 0.12 + height / 2,
          z + (j < 2 ? -0.4 : 0.4),
          1,
          height,
          1,
        );
    });
    heads.instanceMatrix.needsUpdate = true;
    signals.instanceColor!.needsUpdate = true;
  }
  update(0);
  heads.computeBoundingSphere();
  heads.boundingSphere!.radius += 3;
  return {
    group,
    update,
    dispose() {
      frames.dispose();
      signals.dispose();
      heads.dispose();
    },
  };
}

export class PrizeTrapView extends T.Group {
  private source?: Trap[];
  private batches: ReturnType<typeof trapBatch>[] = [];
  update(traps: Trap[] | undefined, time: number) {
    if (traps !== this.source) {
      for (const old of this.batches) old.dispose();
      this.clear();
      this.source = traps;
      this.batches = (traps ?? []).map(trapBatch);
      for (const b of this.batches) this.add(b.group);
    }
    for (const b of this.batches) b.update(time);
  }
}
