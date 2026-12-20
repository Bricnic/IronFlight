import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { arrowFlight, FADE_END, fallenArrow, type Tomb } from "./tomb";

function dartGeometry() {
  const sections = [
    new T.CylinderGeometry(0.1, 0.1, 4.5, 10).rotateZ(-Math.PI / 2),
    new T.ConeGeometry(0.36, 1.3, 10)
      .rotateZ(-Math.PI / 2)
      .translate(2.78, 0, 0),
    new T.BoxGeometry(0.94, 0.64, 0.08).translate(-1.93, 0, 0),
    new T.BoxGeometry(0.94, 0.08, 0.64).translate(-1.93, 0, 0),
  ].map((g, i) => {
    const color = new T.Color([0xe8a333, 0xffeccc, 0xa82516, 0xa82516][i]);
    const rgb = new T.BufferAttribute(
      new Float32Array(g.attributes.position.count * 3),
      3,
    );
    for (let j = 0; j < rgb.count; j++)
      rgb.setXYZ(j, color.r, color.g, color.b);
    g.setAttribute("color", rgb);
    return g;
  });
  const result = mergeGeometries(sections);
  for (const g of sections) g.dispose();
  return result;
}

/** One draw per volley. Keep the material alive through flight, bounce and fade. */
export class TombArrows extends T.Group {
  private readonly geometry = dartGeometry();
  private readonly arrow = new T.Object3D();
  private readonly traps;
  constructor(private readonly tomb: Tomb) {
    super();
    this.traps = tomb.traps
      .filter((t) => t.id.startsWith("arrows-"))
      .map((trap) => {
        const mat = new T.MeshStandardMaterial({
          vertexColors: true,
          transparent: true,
          roughness: 0.5,
        });
        const mesh = new T.InstancedMesh(this.geometry, mat, 3);
        mesh.position.set(trap.x, trap.y - trap.h / 4, trap.z);
        mesh.rotation.y = trap.yaw ?? 0;
        mesh.scale.setScalar(trap.h / 0.04);
        mesh.frustumCulled = false;
        this.add(mesh);
        return { trap, mesh, mat };
      });
  }

  update(time: number) {
    for (const { trap, mesh, mat } of this.traps) {
      const shot = arrowFlight(time, trap);
      const hit = this.tomb.impacts.get(trap.id);
      const bouncing = hit && time >= hit.time && time - hit.time < FADE_END;
      mesh.visible = !!bouncing || (shot.flying && hit?.volley !== shot.volley);
      if (!mesh.visible) continue;
      for (let j = -1; j <= 1; j++) {
        if (bouncing) {
          const p = fallenArrow(hit, time - hit.time, j);
          this.arrow.position.set(p.x, p.y, p.z);
          this.arrow.rotation.set(0, p.yaw, p.pitch, "YXZ");
          mat.opacity = p.opacity;
        } else {
          this.arrow.position.set(
            (shot.x - trap.x) / mesh.scale.x,
            2 + j * 0.74,
            0,
          );
          this.arrow.rotation.set(0, shot.direction > 0 ? 0 : Math.PI, 0);
          mat.opacity = 1;
        }
        this.arrow.updateMatrix();
        mesh.setMatrixAt(j + 1, this.arrow.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.geometry.dispose();
    for (const { mesh, mat } of this.traps) {
      mesh.dispose();
      mat.dispose();
    }
  }
}
