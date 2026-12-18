import * as T from "three";
import type { Nightmare } from "./nightmare";

// Rendering port. The cinematic runs on the independent script clock.
export type SunstoneRig = {
  star: T.Group;
  glow: T.PointLight;
  beam: T.Mesh<T.CylinderGeometry, T.MeshBasicMaterial>;
  flash: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>;
  chunks: T.InstancedMesh;
};
const u = new T.Vector3(0, 1, 0);
export function sunstone(nm: Nightmare, rig: SunstoneRig) {
  const time = nm.cinematic,
    power = Math.min(1, time / 3),
    position = nm.lightPosition;
  const target = nm.head.clone().addScaledVector(u, 4.8);
  const delta = target.clone().sub(position);
  rig.star.visible = rig.glow.visible = time < 3.4;
  rig.star.position.copy(position);
  // Keep the five-point silhouette readable from the charging camera.
  rig.star.rotation.set(
    0.18 * Math.sin(time * 4),
    nm.yaw - 0.66 + 0.51 * Math.sin(time * 6),
    time * (0.72 + time * 1.35),
    "YXZ",
  );
  rig.star.traverse((obj) => {
    if (obj instanceof T.Sprite) {
      obj.scale.setScalar(4.9 + power ** 3 * 5);
      obj.material.opacity = 0.44 + 0.4 * power ** 3;
    }
    if (
      obj instanceof T.Mesh &&
      obj.material instanceof T.MeshStandardMaterial
    ) {
      obj.material.emissive.setHex(0xff9507);
      obj.material.emissiveIntensity = 0.36 + power ** 3 * 1.94;
    }
  });
  rig.glow.position.copy(position);
  rig.glow.intensity = power ** 4 * 850;
  rig.beam.visible = time >= 3 && time < 3.56;
  const reach = Math.min(1, (time - 3) / 0.24);
  rig.beam.position.copy(position).addScaledVector(delta, reach / 2);
  rig.beam.scale.set(0.43, delta.length() * Math.max(0, reach), 0.43);
  rig.beam.quaternion.setFromUnitVectors(u, delta.normalize());
  rig.flash.visible = time >= 3.24 && time < 3.93;
  if (time < 3.24) return;
  rig.flash.position.copy(target);
  rig.flash.material.opacity = Math.max(0, 1 - (time - 3.24) / 0.69);
  rig.flash.scale.setScalar(2 + 12 * (time - 3.24));
  rig.chunks.visible = true;
  const age = time - 3.24,
    o = new T.Object3D();
  for (let i = 0; i < rig.chunks.count; i++) {
    const r = (i % 13) * 0.7 * age;
    o.position.copy(target);
    o.position.x += Math.sin(i * 7) * r;
    o.position.z += Math.cos(i * 7) * r;
    const size = 0.28 + (i % 7) * 0.19;
    o.position.y = Math.max(
      nm.head.y + size * 0.56,
      target.y + age * (4 + (i % 12)) - 10 * age * age,
    );
    o.scale.set(size, size * 0.55, size * 1.24);
    const spin = Math.min(age, 1.55);
    o.rotation.set(i + spin * 5, spin * 3, i * 2 + spin * 4);
    o.position.addScaledVector(
      new T.Vector3(Math.sin(nm.yaw), 0, Math.cos(nm.yaw)),
      -(i % 19) * 1.46,
    );
    o.updateMatrix();
    rig.chunks.setMatrixAt(i, o.matrix);
  }
  rig.chunks.instanceMatrix.needsUpdate = true;
}
