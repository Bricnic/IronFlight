import * as T from "three";
import { geometries, type SceneryProp, type Stamp } from "./tours/kit";
import { layout } from "./tours/layout";
import { Tour } from "./tours/tour";
import type { Track } from "./tracks";

/** Inspect the same physical parts the simulation uses. Only shown while the
 * scenery panel is open, so generated objects don't obscure ordinary edits. */
export class SceneryOverlay extends T.Group {
  private material = new T.MeshStandardMaterial({ roughness: 0.75 });
  private highlight = new T.Box3Helper(new T.Box3(), 0x40fff0);
  private meshes = new Map<T.InstancedMesh, SceneryProp[]>();
  private key?: string;
  props: SceneryProp[] = [];
  onPick?: (prop: SceneryProp) => void;

  constructor() {
    super();
    this.visible = false;
    this.add(this.highlight);
  }

  load(track: Track) {
    if (this.key === track.id) return;
    this.clearMeshes();
    this.key = track.id;
    const tour = Tour.forTrack(track);
    if (!tour) return;
    this.props = layout(tour, track)
      .props.slice()
      .sort((a, b) => a.label.localeCompare(b.label) || a.pose.z - b.pose.z);
    const batches = new Map<
      Stamp["shape"],
      { prop: SceneryProp; part: Stamp }[]
    >();
    for (const prop of this.props) {
      prop.animate?.(0, prop.node);
      prop.node.updateMatrixWorld(true);
      for (const part of prop.parts) {
        let batch = batches.get(part.shape);
        if (!batch) batches.set(part.shape, (batch = []));
        batch.push({ part, prop });
      }
    }
    const matrix = new T.Matrix4();
    for (const [shape, batch] of batches) {
      const mesh = new T.InstancedMesh(
        geometries[shape],
        this.material,
        batch.length,
      );
      this.meshes.set(
        mesh,
        batch.map((entry) => entry.prop),
      );
      batch.forEach(({ part }, i) => {
        mesh.setMatrixAt(
          i,
          matrix.multiplyMatrices(part.parent.matrixWorld, part.local),
        );
        mesh.setColorAt(i, part.color);
      });
      this.add(mesh);
    }
  }

  pick(ray: T.Raycaster, distance: number) {
    if (!this.visible) return false;
    const hit = ray.intersectObjects([...this.meshes.keys()], false)[0];
    if (!hit || hit.distance > distance || hit.instanceId === undefined)
      return false;
    this.onPick?.(
      this.meshes.get(hit.object as T.InstancedMesh)![hit.instanceId],
    );
    return true;
  }

  select(prop: SceneryProp) {
    const bounds = this.highlight.box.makeEmpty();
    const matrix = new T.Matrix4();
    for (const part of prop.parts) {
      const geometry = geometries[part.shape];
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      bounds.union(
        geometry
          .boundingBox!.clone()
          .applyMatrix4(
            matrix.multiplyMatrices(part.parent.matrixWorld, part.local),
          ),
      );
    }
    return bounds;
  }

  private clearMeshes() {
    for (const mesh of this.meshes.keys()) {
      this.remove(mesh);
      mesh.dispose();
    }
    this.meshes.clear();
    this.highlight.box.makeEmpty();
    this.props = [];
  }

  dispose() {
    this.clearMeshes();
    this.material.dispose();
    this.highlight.dispose();
  }
}
