import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const CHUNK_SIZE = 32;

class RoadChunk extends T.Group {
  private bounds?: T.Box3;
  private batchableRoads = new Map<T.Mesh, string>();
  private batches = new Map<T.Mesh, T.Mesh[]>();

  addRoad(mesh: T.Mesh, materialKey?: string) {
    this.add(mesh);
    if (materialKey !== undefined) this.batchableRoads.set(mesh, materialKey);
    this.bounds = undefined;
  }

  forgetRoad(mesh: T.Mesh) {
    this.batchableRoads.delete(mesh);
  }

  batchRoads() {
    const materials = new Map<string, T.Mesh[]>();
    for (const [mesh, key] of this.batchableRoads) {
      const group = materials.get(key);
      if (group) group.push(mesh);
      else materials.set(key, [mesh]);
    }
    for (const roads of materials.values()) {
      if (roads.length < 2) continue;
      const geometries = roads.map((mesh) => {
        mesh.updateWorldMatrix(true, false);
        const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        return geometry.applyMatrix4(mesh.matrix);
      });
      const geometry = mergeGeometries(geometries);
      geometries.forEach((source) => source.dispose());
      if (!geometry) continue;
      const batch = new T.Mesh(geometry, roads[0].material);
      batch.castShadow = batch.receiveShadow = true;
      this.batches.set(batch, roads);
      for (const road of roads) road.removeFromParent();
      this.add(batch);
      this.bounds = undefined;
    }
  }

  restoreRoads() {
    for (const [batch, roads] of this.batches) {
      batch.removeFromParent();
      batch.geometry.dispose();
      for (const road of roads) this.add(road);
    }
    this.batches.clear();
    this.bounds = undefined;
  }

  intersects(ray: T.Ray) {
    this.bounds ??= new T.Box3().setFromObject(this);
    return !this.bounds.isEmpty() && ray.intersectsBox(this.bounds);
  }
}

/** Static road meshes grouped by location for culling and contact shadows. */
export class RoadChunks extends T.Group {
  private chunks = new Map<string, RoadChunk>();
  private owners = new WeakMap<T.Mesh, RoadChunk>();

  addRoad(mesh: T.Mesh, materialKey?: string) {
    const key = `${Math.floor(mesh.position.x / CHUNK_SIZE)},${Math.floor(mesh.position.z / CHUNK_SIZE)}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      chunk = new RoadChunk();
      this.chunks.set(key, chunk);
      this.add(chunk);
    }
    chunk.addRoad(mesh, materialKey);
    this.owners.set(mesh, chunk);
  }

  invalidate(mesh: T.Mesh) {
    this.owners.get(mesh)?.restoreRoads();
  }

  removeRoad(mesh: T.Mesh) {
    const chunk = this.owners.get(mesh);
    chunk?.restoreRoads();
    chunk?.forgetRoad(mesh);
    this.owners.delete(mesh);
  }

  batchRoads() {
    for (const chunk of this.chunks.values()) chunk.batchRoads();
  }

  restoreRoads() {
    for (const chunk of this.chunks.values()) chunk.restoreRoads();
  }

  shadowChunks(ray: T.Ray) {
    return [...this.chunks.values()].filter((chunk) => chunk.intersects(ray));
  }
}
