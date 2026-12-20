import * as T from "three";
import type { CourseSolid } from "./course";
import type { CustomLevel } from "./custom-level";
import { playableLevel } from "./level-store";
import { magneticTileMaterial, pbr, slimeMaterial } from "./materials";
import { scaleSolidUVs } from "./solid-uv";
import { TourView } from "./tours/view";
import { TrackRun } from "./track-run";

export function editorSolidGeometry(s: CourseSolid) {
  return s.footprint
    ? new T.ExtrudeGeometry(
        new T.Shape(s.footprint.map(({ x, z }) => new T.Vector2(x, -z))),
        { depth: s.h, bevelEnabled: false },
      )
        .rotateX(-Math.PI / 2)
        .translate(0, -s.h / 2, 0)
    : new T.BoxGeometry(s.w, s.h, s.d);
}

export function previewSolid(s: CourseSolid) {
  const geometry = editorSolidGeometry(s);
  scaleSolidUVs(geometry, s, s.kind === "ground" || !!s.footprint);
  const surface = { color: s.color, roughness: 0.9 };
  let material: T.MeshStandardMaterial;
  if (s.kind === "slime") material = slimeMaterial(s.color);
  else if (s.texture) material = pbr(s.texture, 1, surface);
  else if (s.kind === "tile") material = magneticTileMaterial(s.color);
  else material = new T.MeshStandardMaterial(surface);
  return new T.Mesh(geometry, material);
}

export function disposeSubtree(root: T.Object3D) {
  root.traverse((o) => {
    if (o instanceof T.Light) o.dispose();
    if (o instanceof T.Mesh) {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (!o.userData.sharedBuffer) o.geometry.dispose();
      for (const material of Array.isArray(o.material)
        ? o.material
        : [o.material])
        material.dispose();
    }
  });
}

/** Only road trim, ambient effects, water remain procedural. */
export class GeneratedPreview extends T.Group {
  private key?: string;
  hidesGround = false;
  private tour = new TourView();

  constructor() {
    super();
    this.add(this.tour);
  }

  sync(level?: CustomLevel) {
    // Levels are edited in place. Reuse the snapshot across selection changes.
    // Placed models are rendered separately, with their own pick targets.
    // Moving one shouldn't rebuild all of the road trim.
    const environment = level?.sourcePath
      ? { ...level, prefabs: [] }
      : undefined;
    const key = environment && JSON.stringify(environment);
    if (key === this.key) return;
    const track = environment && playableLevel(environment);
    const run = track?.sourceFile ? new TrackRun(track) : undefined;
    const landscape = run?.tour?.theme.landscape;
    this.hidesGround = landscape === "cloud" || landscape === "ocean";
    const spawn = run?.track.spawn;
    const focus = new T.Vector3();
    const rotation = new T.Quaternion();
    if (spawn) {
      focus.copy(spawn);
      rotation.setFromAxisAngle(new T.Vector3(0, 1, 0), spawn.yaw);
    }
    this.tour.update(run, focus, undefined, false, rotation);
    this.key = key;
  }
}
