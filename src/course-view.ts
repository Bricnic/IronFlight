import * as T from "three";
import { courseHazards } from "./course";
import { flameIntensity, hammerRotation, type Hazard } from "./hazards";
import {
  pbr,
  lavaMaterial,
  lavaMaterialLow,
  bulkLavaMaterial,
  bulkLavaMaterialLow,
  magneticTileMaterial,
  slimeMaterial,
  textureLoadErrors,
  dragonFlameMaterial,
} from "./materials";
import { DRAGON_MOUTH, DRAGON_MOUTH_FRONT, dragonFlame } from "./loop";
import {
  buildDragonStatue,
  addDragonJetFan,
  updateDragonGlow,
  updateDragonJets,
} from "./loop-view";
import { flameMaterial } from "./materials";
import { buildWingsPickup, poseWings } from "./wings-view";
import { courseSolids, type CourseSolid } from "./course";
import { RoadChunks } from "./road-chunks";
import { BOOST_PAD } from "./custom-level";
import { solidQuaternion } from "./euler";
import { scaleSolidUVs, solidNeedsUVScaling } from "./solid-uv";
import { createRockField, updateRockField, ROCK_SPAWN_RADIUS, MAX_LAVA_ROCKS, type LavaLake, type LavaRock, type RockCover, type RockFocus } from "./lava-rocks";
import { mergeStaticChildren } from "./merge-meshes";
const rockDummy = new T.Object3D();
import { slideProfileY, type Checkpoint, type Track } from "./tracks";
import type { Simulation } from "./simulation";
import { buildToyCheckpoint } from "./toy-track-view";
import { PIANO_FADE_SECONDS, pianoKeyColorAt } from "./piano-keys";
/** Implicit ground texture per track; shared by the renderer and the editor. */
export function groundMapForTrack(trackId: string) {
  return trackId === "canyon-plunge"
    ? "cracked_red_ground"
    : trackId === "haunted-hollow"
      ? "brown_mud_leaves_01"
      : trackId === "sky-slide"
        ? "grass_ground"
        : ["foundry-run", "inferno-vault"].includes(trackId)
          ? "concrete_layers_02"
          : "concrete_floor_02";
}
/** Implicit road/ramp/loop texture per track; shared by renderer and editor. */
export function roadMapForTrack(trackId: string) {
  return trackId === "canyon-plunge"
    ? "coast_sand_rocks_02"
    : trackId === "sky-slide"
      ? "blue_plaster_wall"
      : "asphalt_02";
}
function isStoneId(id: string) {
  return (
    id.startsWith("vault-wall") ||
    id.startsWith("vault-floor") ||
    (id.startsWith("crypt-") && id !== "crypt-door")
  );
}
/**
 * Implicit texture for a solid without an explicit override; undefined when
 * the renderer uses a plain material. Mirrors buildSolidMaterial.
 */
export function defaultTextureFor(
  trackId: string,
  s: { id: string; kind: string },
) {
  if (s.kind === "lava" || s.kind === "slime") return undefined;
  if (s.id.startsWith("gorge-")) return "dark_rock_02";
  if (isStoneId(s.id))
    return trackId === "haunted-hollow" ? "monastery_stone_floor" : "rock_06";
  if (s.kind === "road" || s.kind === "ramp" || s.kind === "loop")
    return roadMapForTrack(trackId);
  if (s.kind === "ground") return groundMapForTrack(trackId);
  return undefined;
}
/** Large-scale lava lakes (>100x100) use the procedural bulk material instead of image textures. */
export function isBulkLava(s: { kind: string; w: number; d: number }) {
  return s.kind === "lava" && s.w > 100 && s.d > 100;
}

/** Gate banner caption. Closed circuits finish where they start, so the arch reads both. */
export function gateCaption(track: Track, gate: Checkpoint, index: number, total: number): string {
  if (index !== total - 1 || track.ring) return `CHECKPOINT ${index + 1}`;
  const atStart = Math.hypot(gate.x - track.spawn.x, gate.z - track.spawn.z) < 10;
  return atStart ? "START \u00B7 FINISH" : "FINISH";
}
export class CourseView extends T.Group {
  private key = "";
  private hazardTime = 0;
  private lavaMaterials: T.MeshStandardMaterial[] = [];
  private slimeMaterials: T.MeshStandardMaterial[] = [];
  private rockField: LavaRock[] = [];
  private rockLakes: LavaLake[] = [];
  private rockInstances: T.InstancedMesh | null = null;
  private rockMaterial: T.MeshStandardMaterial | null = null;
  private rockTime = 0;
  private rockFocus: RockFocus | null = null;
  private rockCovers: RockCover[] = [];
  private hazards: {
    h: Hazard;
    root: T.Group;
    rotor?: T.Group;
    flames?: T.Group;
    lamp?: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>;
  }[] = [];
  private gateModels: T.Group[] = [];
  private trampolineModels: T.Group[] = [];
  private boostPadModels: T.Group[] = [];
  private gateGlowLevel = 0;
  private wetSurfaces: Wettable[] = [];
  private wetSurfaceRain?: boolean;
  private wetGlossLevel = 0;
  private lampGlowLevel = 0;
  private ringModels: T.Group[] = [];
  private dragonModels: T.Group[] = [];
  private dragonJets: T.Group[] = [];
  private dragonGlow: {
    bronze: T.MeshStandardMaterial;
    eyes: T.MeshStandardMaterial;
  }[] = [];
  private lampModels: T.Group[] = [];
  private grandstandModels: T.Group[] = [];
  private loopSegmentModels = 0;
  private axeModels: { root: T.Group; rotor: T.Group }[] = [];
  private ghostGroup: T.Group | null = null;
  private pickupModels = new Map<string, T.Group>();
  private starModels = new Map<string, T.Group>();
  private wingModels = new Map<string, T.Group>();
  private meshes: T.Mesh[] = [];
  private roads = new RoadChunks();
  private builtTrack: Track | null = null;
  private label(text: string, color: number) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 80;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#14212a";
    ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
    ctx.font = "bold 42px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 42);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(6, 1),
      new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
    );
    return mesh;
  }
  private solidMaps(track: Track, s: CourseSolid) {
    const stone = isStoneId(s.id);
    const cliff = s.id.startsWith("gorge-");
    const groundMap = groundMapForTrack(track.id);
    const roadMap = roadMapForTrack(track.id);
    const groundTint =
      groundMap === "cracked_red_ground"
        ? 0xffffff
        : groundMap === "brown_mud_leaves_01"
          ? 0x8a7a6a
          : groundMap === "grass_ground"
            ? 0xa8c795
            : track.id === "scrapyard-sweep"
              ? 0xb8a990
              : 0xc4c8c8;
    return { stone, cliff, groundMap, roadMap, groundTint };
  }
  private buildSolidMaterial(track: Track, s: CourseSolid) {
    if (s.kind === "slime") return slimeMaterial(s.color);
    if (s.kind === "tile" && !s.texture) return magneticTileMaterial(s.color);
    const { stone, cliff, groundMap, roadMap, groundTint } = this.solidMaps(
      track,
      s,
    );
    const mat =
      s.kind === "lava"
        ? isBulkLava(s)
          ? bulkLavaMaterial()
          : lavaMaterial()
        : s.texture
          ? pbr(s.texture, 1, { color: s.color, roughness: 0.9 })
          : cliff
          ? pbr("dark_rock_02", 1, { color: 0xd89060, roughness: 0.95 })
          : stone
            ? pbr(
                track.id === "haunted-hollow"
                  ? "monastery_stone_floor"
                  : "rock_06",
                1,
                { color: 0xb9b2a7, roughness: 0.94 },
              )
            : s.kind === "road" || s.kind === "ramp" || s.kind === "loop"
              ? pbr(roadMap, 1, {
                  color:
                    roadMap === "blue_plaster_wall"
                      ? 0x6fa8d8
                      : roadMap === "coast_sand_rocks_02"
                        ? 0xd8b88a
                        : 0xc3c4c5,
                  roughness:
                    roadMap === "blue_plaster_wall" ? 0.35 : 0.95,
                })
              : s.kind === "ground"
                ? pbr(groundMap, 1, {
                    color: groundTint,
                    roughness:
                      groundMap === "concrete_floor_02" ||
                      groundMap === "concrete_layers_02"
                        ? 0.96
                        : 1,
                  })
                : new T.MeshStandardMaterial({
                    color: s.color,
                    roughness: s.kind === "container" ? 0.65 : 0.95,
                    metalness: s.kind === "container" ? 0.3 : 0,
                  });
    return mat;
  }
  private buildSolidMesh(track: Track, s: CourseSolid) {
    const mat = this.buildSolidMaterial(track, s);
    const { stone, cliff, groundMap, roadMap } = this.solidMaps(track, s);
    if (s.kind === "lava") this.lavaMaterials.push(mat);
    if (s.kind === "slime") this.slimeMaterials.push(mat);
    this.addWetSurface(s, mat);
    const geometry = s.footprint
      ? new T.ExtrudeGeometry(
          new T.Shape(s.footprint.map(({ x, z }) => new T.Vector2(x, -z))),
          { depth: s.h, bevelEnabled: false },
        )
          .rotateX(-Math.PI / 2)
          .translate(0, -s.h / 2, 0)
      : new T.BoxGeometry(s.w, s.h, s.d);
    if (solidNeedsUVScaling(s, stone, cliff)) {
      scaleSolidUVs(geometry, s, s.kind === "ground" || !!s.footprint, s.kind === "lava" ? (isBulkLava(s) ? 33 : 9) : s.kind === "slime" ? 33 : s.texture?.startsWith("mine_") ? 13 : 3);
    }
    if (
      stone ||
      cliff ||
      s.texture ||
      ["ground", "road", "ramp", "loop"].includes(s.kind)
    ) {
      mat.userData.surface = s.texture
        ? s.texture
        : stone
        ? "stone"
        : cliff
          ? "cliff"
          : s.kind === "ground"
            ? groundMap === "concrete_floor_02" ||
              groundMap === "concrete_layers_02"
              ? "concrete"
              : groundMap === "grass_ground"
                ? "grass"
                : "dirt"
            : roadMap === "asphalt_02"
              ? "asphalt_02"
              : roadMap === "blue_plaster_wall"
                ? "plaster"
                : "sand";
    }
    const mesh = new T.Mesh(geometry, mat);
    mesh.position.set(s.x, s.y, s.z);
    mesh.quaternion.copy(solidQuaternion(s));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = s.id;
    if (s.kind === "lava") {
      mesh.userData.lavaHigh = mat;
      mesh.userData.lavaLow = isBulkLava(s)
        ? bulkLavaMaterialLow(mat)
        : lavaMaterialLow(mat);
    }
    if (s.kind === "container")
      for (let i = -3; i <= 3; i++) {
        const rib = new T.Mesh(
          new T.BoxGeometry(0.07, s.h - 0.2, s.d + 0.04),
          new T.MeshStandardMaterial({
            color: s.color,
            roughness: 0.75,
          }),
        );
        rib.position.x = i;
        mesh.add(rib);
      }
    return mesh;
  }

  private addWetSurface(s: CourseSolid, mat: T.Material) {
    if (
      (s.kind === "road" || s.kind === "ramp" || s.kind === "loop" || s.kind === "ground") &&
      mat instanceof T.MeshStandardMaterial
    ) {
      this.wetSurfaces.push({ mat, roughness: mat.roughness, env: mat.envMapIntensity, color: mat.color.getHex() });
      this.wetSurfaceRain = undefined;
    }
  }

  private removeWetSurface(mat: T.Material) {
    const index = this.wetSurfaces.findIndex((surface) => surface.mat === mat);
    if (index < 0) return;
    this.wetSurfaces.splice(index, 1);
    this.wetSurfaceRain = undefined;
  }

  private buildGate(track: Track, gate: Checkpoint, index: number, total: number) {
    const g = new T.Group();
    g.name = `checkpoint-${gate.id}`;
    g.position.set(gate.x, gate.prefabScale === undefined ? (gate.y < 0 ? gate.y - 2 : Math.max(0, gate.y - 2.6)) : gate.y - 2 * gate.prefabScale, gate.z);
    g.scale.setScalar(gate.prefabScale ?? 1);
    g.rotation.y = Math.atan2(gate.nx, gate.nz);
    if (gate.appearance) {
      g.add(buildToyCheckpoint(gate.appearance));
      g.userData.keepFrame = true;
    } else {
      g.add(buildCheckpointFrame(gate.width / (gate.prefabScale ?? 1), track.color));
    }
    const caption = gateCaption(track, gate, index, total);
    g.userData.label = caption;
    const label = this.label(caption, track.color);
    label.name = "gate-label";
    label.position.y = gate.appearance === "blue-tile" ? 22.4 : gate.appearance ? 20.2 : 5.7;
    label.rotation.y = Math.PI;
    g.add(label);
    return g;
  }
  private addGateModel(g: T.Group) {
    this.add(g);
    this.gateModels.push(g);
  }
  /** Live placement: append one gate, demoting the old FINISH label. */
  addCheckpointGate(track: Track, gate: Checkpoint) {
    const prev = this.gateModels[this.gateModels.length - 1];
    if (prev && !track.ring) {
      const old = prev.getObjectByName("gate-label") as T.Mesh | undefined;
      if (old) {
        prev.remove(old);
        old.geometry.dispose();
        const material = old.material as T.MeshBasicMaterial;
        (material.map as T.CanvasTexture | null)?.dispose();
        material.dispose();
        prev.userData.label = `CHECKPOINT ${this.gateModels.length}`;
        const label = this.label(prev.userData.label, track.color);
        label.name = old.name;
        label.position.copy(old.position);
        label.rotation.y = Math.PI;
        prev.add(label);
      }
    }
    this.addGateModel(this.buildGate(track, gate, this.gateModels.length, track.checkpoints.length));
  }
  /** Live editing: reposition one gate model by index. */
  moveGateModel(index: number, gate: Checkpoint) {
    const g = this.gateModels[index];
    if (!g) return;
    g.position.set(gate.x, gate.prefabScale === undefined ? (gate.y < 0 ? gate.y - 2 : Math.max(0, gate.y - 2.6)) : gate.y - 2 * gate.prefabScale, gate.z);
    g.scale.setScalar(gate.prefabScale ?? 1);
    g.rotation.y = Math.atan2(gate.nx, gate.nz);
  }
  /** Live editing: rebuild gate models so delete/duplicate relabels. */
  rebuildCheckpointGates(track: Track) {
    for (const g of this.gateModels) {
      g.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (
              m instanceof T.MeshBasicMaterial &&
              m.map instanceof T.CanvasTexture
            )
              m.map.dispose();
            m.dispose();
          }
        } else if (o instanceof T.Sprite) {
          (o.material as T.Material).dispose();
        }
      });
      g.removeFromParent();
    }
    this.gateModels = [];
    for (const [i, gate] of track.checkpoints.entries())
      this.addGateModel(
        this.buildGate(track, gate, i, track.checkpoints.length),
      );
  }
  /** Test hook: gate label captions in track order. */
  gateLabels(): string[] {
    return this.gateModels.map((g) => g.userData.label as string);
  }
  /** Live placement: add one solid mesh without rebuilding. */
  addSolidMesh(s: CourseSolid) {
    const track = this.builtTrack;
    if (!track || track.legacy) return;
    const mesh = this.buildSolidMesh(track, s);
    if (s.kind === "road") this.roads.addRoad(mesh);
    else this.add(mesh);
    this.meshes.push(mesh);
  }
  private solidMesh(id: string) {
    return this.meshes.find((m) => m.name === id);
  }
  /** Live editing: relocate one solid mesh by id. */
  moveSolidMesh(id: string, x: number, y: number, z: number) {
    const mesh = this.solidMesh(id);
    if (!mesh) return;
    mesh.position.set(x, y, z);
    this.roads.invalidate(mesh);
  }
  /** Live editing: rotate one solid mesh by id. */
  rotateSolidMesh(id: string, yaw: number, angle: number, roll: number) {
    const mesh = this.solidMesh(id);
    if (!mesh) return;
    mesh.quaternion.copy(solidQuaternion({ yaw, angle, roll }));
    this.roads.invalidate(mesh);
  }
  /** Live editing: drop one solid mesh by id. */
  removeSolidMesh(id: string) {
    const mesh = this.solidMesh(id);
    if (!mesh) return;
    const lava = this.lavaMaterials.indexOf(
      mesh.material as T.MeshStandardMaterial,
    );
    if (lava >= 0) this.lavaMaterials.splice(lava, 1);
    const slime = this.slimeMaterials.indexOf(
      mesh.material as T.MeshStandardMaterial,
    );
    if (slime >= 0) this.slimeMaterials.splice(slime, 1);
    this.removeWetSurface(mesh.material as T.Material);
    this.roads.removeRoad(mesh);
    mesh.removeFromParent();
    mesh.geometry.dispose();
    (mesh.material as T.Material).dispose();
    this.meshes.splice(this.meshes.indexOf(mesh), 1);
  }
  /** DEV/test probe: per-solid render state for the texture audit. */
  inspectDragons() {
    return this.dragonModels.map((statue) => ({
      id: statue.name,
      x: statue.position.x,
      z: statue.position.z,
      rotationY: statue.rotation.y,
    }));
  }
  inspectSolids() {
    const errors = textureLoadErrors();
    return this.meshes.map((mesh) => {
      const mat = mesh.material as T.MeshStandardMaterial;
      const status = (tex: T.Texture | null | undefined) =>
        !tex
          ? "none"
          : tex.image
            ? "loaded"
            : errors.includes(tex.userData.url as string)
              ? "error"
              : "pending";
      return {
        id: mesh.name,
        visible: mesh.visible,
        transparent: mat.transparent,
        opacity: mat.opacity,
        map: status(mat.map),
        normalMap: status(mat.normalMap),
        roughnessMap: status(mat.roughnessMap),
      };
    });
  }
  /** Live editing: re-skin one solid mesh by id. */
  retextureSolidMesh(s: CourseSolid) {
    const track = this.builtTrack;
    const mesh = this.solidMesh(s.id);
    if (!track || track.legacy || !mesh) return;
    this.roads.invalidate(mesh);
    const lava = this.lavaMaterials.indexOf(
      mesh.material as T.MeshStandardMaterial,
    );
    const slime = this.slimeMaterials.indexOf(
      mesh.material as T.MeshStandardMaterial,
    );
    this.removeWetSurface(mesh.material as T.Material);
    (mesh.material as T.Material).dispose();
    mesh.material = this.buildSolidMaterial(track, s);
    this.addWetSurface(s, mesh.material);
    if (lava >= 0)
      this.lavaMaterials[lava] =
        mesh.material as T.MeshStandardMaterial;
    if (slime >= 0)
      this.slimeMaterials[slime] =
        mesh.material as T.MeshStandardMaterial;
  }

  private updateRocks(sim: Simulation) {
    if (this.rockLakes.length === 0 || !this.rockMaterial) return;
    const dt = Math.min(Math.max(sim.time - this.rockTime, 0), 1);
    this.rockTime = sim.time;
    this.rockField = updateRockField(this.rockField, this.rockLakes, dt, sim.time, Math.random, this.rockFocus, this.rockCovers);
    if (!this.rockInstances) {
      this.rockInstances = new T.InstancedMesh(
        new T.IcosahedronGeometry(1, 0),
        this.rockMaterial,
        MAX_LAVA_ROCKS,
      );
      this.rockInstances.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.rockInstances.frustumCulled = false;
      this.add(this.rockInstances);
    }
    const instances = this.rockInstances;
    instances.count = Math.min(this.rockField.length, MAX_LAVA_ROCKS);
    this.rockField.forEach((rock, i) => {
      if (i >= MAX_LAVA_ROCKS) return;
      const lake = this.rockLakes[rock.lake] ?? this.rockLakes[0];
      rockDummy.position.set(rock.x, lake.surfaceY + rock.y - rock.scale * 0.35, rock.z);
      rockDummy.rotation.set(0, rock.angle, rock.phase);
      rockDummy.scale.set(rock.scale, rock.scale * 0.7, rock.scale);
      rockDummy.updateMatrix();
      instances.setMatrixAt(i, rockDummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
  }
  fadeGhosts(camera:T.Camera) {
    for(const ghost of this.ghostGroup?.children??[]){
      const distance=camera.position.distanceTo(ghost.position);
      const fade=T.MathUtils.smoothstep(distance,5,15);
      if (fade<.02)ghost.visible=false;
      for(const part of ghost.children){
        if(part.name==="eye")part.visible=fade>.48;
        else (part as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material.opacity=.6*fade;
      }
    }
  }
  update(sim: Simulation, camera?: T.Camera) {
    this.hazardTime = sim.time;
    const run = sim.trackRun;
    const key = run ? `${run.track.id}:${run.variant}` : "";
    // Saving an edited custom level replaces its Track while retaining its id.
    // Rebuild the visuals along with physics when that definition changes.
    const trackChanged = this.builtTrack !== (run?.track ?? null);
    this.builtTrack = run?.track ?? null;
    if (key !== this.key || trackChanged) {
      this.roads.restoreRoads();
      this.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh) {
          o.geometry.dispose();
          for (const m of Array.isArray(o.material)
            ? o.material
            : [o.material]) {
            if (
              m instanceof T.MeshBasicMaterial &&
              m.map instanceof T.CanvasTexture
            )
              m.map.dispose();
            m.dispose();
          }
        } else if (o instanceof T.Sprite) {
          (o.material as T.Material).dispose();
        }
      });
      this.clear();
      this.key = key;
      this.gateModels = [];
      this.trampolineModels = [];
      this.boostPadModels = [];
      this.gateGlowLevel = 0;
      this.lampGlowLevel = 0;
      this.ringModels = [];
      this.dragonModels = [];
      this.dragonJets = [];
      this.dragonGlow = [];
      this.lampModels = [];
      this.grandstandModels = [];
      this.loopSegmentModels = 0;
      this.axeModels = [];
      this.ghostGroup = null;
      this.hazards = [];
      this.pickupModels.clear();
      this.starModels.clear();
      this.wingModels.clear();
      this.meshes = [];
      this.roads = new RoadChunks();
      this.wetSurfaces = [];
      this.wetSurfaceRain = undefined;
      this.lavaMaterials = [];
      this.slimeMaterials = [];
      this.rockField = [];
      this.rockLakes = [];
      this.rockInstances = null;
      this.rockMaterial = null;
      this.rockFocus = null;
      this.rockCovers = [];
      if (run) {
        const track = run.track;
        this.add(this.roads);
        if (!track.legacy)
          for (const s of courseSolids(track)) {
            if (run.tour?.scene === "seams" && s.kind === "barrier") continue;
            if (run.tour && s.kind === "ground" && ["ocean","cloud"].includes(run.tour.theme.landscape)) continue;
            if (s.invisible ?? (s.kind === "trigger")) continue;
            if (s.kind === "lamp" || s.kind === "grandstand") {
              const g =
                s.kind === "lamp" ? buildLampPost() : buildGrandstand();
              g.position.set(s.x, s.y, s.z);
              g.rotation.y = s.yaw ?? 0;
              this.add(g);
              if (s.kind === "lamp") this.lampModels.push(g);
              else this.grandstandModels.push(g);
              continue;
            }
            const mesh = this.buildSolidMesh(track, s);
            if (s.kind === "road") {
              // Horizontal, explicitly textured roads share the same material
              // parameters. Keep angled roads and piano keys independently drawn.
              const batchKey = s.texture && !s.angle && !s.roll && s.pianoKey === undefined
                ? `${s.texture}/${s.color}`
                : undefined;
              this.roads.addRoad(mesh, batchKey);
            } else this.add(mesh);
            this.meshes.push(mesh);
            if (s.kind === "loop") this.loopSegmentModels++;
          }
        if (!track.legacy) {
          this.roads.batchRoads();
          this.rockLakes = courseSolids(track)
            .filter(isBulkLava)
            .map((s) => ({ x: s.x, z: s.z, w: s.w, d: s.d, surfaceY: s.y + s.h / 2 }));
          this.rockFocus = { x: track.spawn.x, z: track.spawn.z, radius: ROCK_SPAWN_RADIUS };
          const surface = Math.min(...this.rockLakes.map((l) => l.surfaceY));
          this.rockCovers = courseSolids(track)
            .filter((s) => s.kind !== "lava" && s.y + s.h / 2 > surface + 1)
            .map((s) => ({ x: s.x, z: s.z, w: s.w, d: s.d }));
          this.rockField = createRockField(this.rockLakes, Math.random, this.rockFocus, this.rockCovers);
          this.rockMaterial = new T.MeshStandardMaterial({ color: 0x14100e, roughness: 0.95, flatShading: true });
          this.rockTime = sim.time;
        }
        for (const h of courseHazards(track)) {
          const root = new T.Group();
          root.name = h.id;
          root.position.set(h.x, h.y, h.z);
          root.rotation.y = h.yaw ?? 0;
          this.add(root);
          const material = new T.MeshStandardMaterial({
            color: 0x52615a,
            metalness: 0.7,
            roughness: 0.5,
          });
          const box = (
            w: number,
            height: number,
            d: number,
            x = 0,
            y = 0,
            z = 0,
          ) => {
            const m = new T.Mesh(new T.BoxGeometry(w, height, d), material);
            m.position.set(x, y, z);
            m.castShadow = true;
            return m;
          };
          if (h.kind === "hammer") {
            const model = buildHammerMesh(h.y); root.add(model.root);
            this.hazards.push({ h, root, rotor: model.rotor });
          } else if (h.kind === "fire") {
            root.add(box(12, 0.25, 0.6, 0, -1.2));
            const flames = new T.Group();
            root.add(flames);
            const mat = flameMaterial();
            for (let i = 0; i < 18; i++) {
              const mesh = new T.Mesh(new T.PlaneGeometry(1.35, 3.6), mat);
              mesh.position.set((i - 8.5) * 0.65, 0.4, 0);
              mesh.rotation.y = -0.6;
              flames.add(mesh);
            }
            const lamp = new T.Mesh(
              new T.SphereGeometry(0.25, 12, 8),
              new T.MeshBasicMaterial({ color: 0xff4225 }),
            );
            lamp.position.set(-5.4, 0.3, 0);
            root.add(lamp);
            this.hazards.push({ h, root, flames, lamp });
          }
        }
        for (const a of sim.axes.snapshot().axes) {
          const root = new T.Group();
          root.name = a.id;
          root.position.set(a.x, a.y, a.z);
          root.rotation.y = a.yaw;
          const rotor = new T.Group();
          rotor.add(buildAxeMesh());
          root.add(rotor);
          this.add(root);
          this.axeModels.push({ root, rotor });
        }
        const ghosts = sim.ghosts.snapshot().ghosts;
        if (ghosts.length) {
          this.ghostGroup = buildGhostMeshes(ghosts.length);
          this.ghostGroup.children.forEach((g, i) => {
            g.position.set(ghosts[i].x, ghosts[i].y, ghosts[i].z);
          });
          this.add(this.ghostGroup);
        }
        if (track.trampoline) {
          const tramp = buildTrampolineMesh();
          tramp.position.set(track.trampoline.x, -0.5, track.trampoline.z);
          this.add(tramp);
          this.trampolineModels.push(tramp);
        }
        for (const t of track.trampolines ?? []) {
          const tramp = buildTrampolineMesh();
          if (t.id !== undefined) tramp.name = t.id;
          tramp.position.set(t.x, t.y - 0.5, t.z);
          tramp.rotation.y = t.yaw ?? 0;
          this.add(tramp);
          this.trampolineModels.push(tramp);
        }
        for (const p of track.custom?.prefabs ?? []) {
          if (p.kind !== "boost-pad") continue;
          const pad = buildBoostPadMesh();
          pad.name = p.id;
          pad.position.set(p.x, p.y ?? 0, p.z);
          pad.rotation.y = p.yaw ?? 0;
          this.add(pad);
          this.boostPadModels.push(pad);
        }
        if (track.ring) {
          const ringMesh = buildRingMesh(track.ring.radius);
          ringMesh.position.set(track.ring.x, track.ring.y, track.ring.z);
          this.add(ringMesh);
          this.ringModels.push(ringMesh);
        }
        for (const r of track.rings ?? []) {
          const ringMesh = buildRingMesh(r.radius);
          ringMesh.position.set(r.x, r.y, r.z);
          this.add(ringMesh);
          this.ringModels.push(ringMesh);
        }
        for (const p of track.custom?.prefabs ?? []) {
          if (p.kind !== "dragon") continue;
          const baseY = p.y ?? 0;
          const bronze = pbr("green_metal_rust", 1, {
            color: 0x15191b,
            metalness: 0.65,
            roughness: 0.48,
          });
          const horn = new T.MeshStandardMaterial({
            color: 0xd7c7a0,
            roughness: 0.7,
          });
          const eyes = new T.MeshStandardMaterial({
            color: 0x73f5bc,
            emissive: 0x1bbf8e,
            emissiveIntensity: 3,
          });
          const statue = buildDragonStatue(
            pbr("rock_06", 2, { color: 0x626b66, roughness: 0.88 }),
            bronze,
            horn,
            eyes,
          );
          this.dragonGlow.push({ bronze, eyes });
          statue.name = p.id;
          statue.position.set(p.x, baseY, p.z);
          statue.rotation.y = -Math.PI / 2 + (p.yaw ?? 0);
          this.add(statue);
          this.dragonModels.push(statue);
          const jets = new T.Group();
          jets.name = "dragon-jets";
          jets.position.set(0, DRAGON_MOUTH.y, DRAGON_MOUTH_FRONT);
          // Turn the fan's +X into the statue's local forward (+Z).
          jets.rotation.y = -Math.PI / 2;
          addDragonJetFan(jets, 1, dragonFlameMaterial());
          statue.add(jets);
          this.dragonJets.push(jets);
        }
        if (track.id === "sky-slide") {
          const foamMat = new T.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
          });
          for (let i = 1; i < track.path.length; i++) {
            const a = track.path[i - 1],
              b = track.path[i],
              ya = slideProfileY(a.z),
              yb = slideProfileY(b.z),
              len = Math.hypot(b.x - a.x, b.z - a.z);
            const yaw = Math.atan2(b.x - a.x, b.z - a.z),
              pitch = Math.atan2(ya - yb, len),
              dx = (b.x - a.x) / len,
              dz = (b.z - a.z) / len;
            for (const [lateral, frac] of [
              [-4, 0.25],
              [3.5, 0.5],
              [-1, 0.75],
            ] as const) {
              const foam = new T.Mesh(new T.PlaneGeometry(1.6, 9), foamMat);
              foam.position.set(
                a.x + (b.x - a.x) * frac + dz * lateral,
                ya + (yb - ya) * frac + 0.35,
                a.z + (b.z - a.z) * frac - dx * lateral,
              );
              foam.quaternion
                .setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2 - pitch)
                .multiply(
                  new T.Quaternion().setFromAxisAngle(
                    new T.Vector3(0, 1, 0),
                    yaw,
                  ),
                );
              this.add(foam);
            }
          }
        }
        if (track.id === "haunted-hollow") {
          const spots: [number, number, number][] = [
            [-120, 3.0, -120],
            [-60, 3.0, -120],
            [60, 3.0, -120],
            [120, 3.0, -120],
            [-120, 3.0, 140],
            [-60, 3.0, 140],
            [60, 3.0, 140],
            [120, 3.0, 140],
            [-170, 3.0, -40],
            [170, 3.0, -40],
            [-170, 3.0, 60],
            [170, 3.0, 60],
            [117, 6.0, -105],
            [123, 6.0, -105],
          ];
          for (const [x, y, z] of spots) {
            const pumpkin = buildPumpkinMesh();
            pumpkin.position.set(x, y, z);
            this.add(pumpkin);
          }
        }
        for (const [i, gate] of track.checkpoints.entries())
          this.addGateModel(this.buildGate(track, gate, i, track.checkpoints.length));
        for (const [i, p] of track.collectibles.entries()) {
          const g = new T.Group();
          g.position.set(p.x, p.y, p.z);
          g.name = p.id;
          if ((p.kind ?? "ring") === "chest") {
            g.add(buildTreasureChest());
            const beam = new T.Mesh(
              new T.CylinderGeometry(0.35, 0.5, 3, 12, 1, true),
              new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }),
            );
            beam.position.y = 2;
            g.add(beam);
            g.userData.spin = 0.5;
          } else {
            const token = new T.Mesh(
              new T.TorusGeometry(0.85, 0.17, 12, 32),
              new T.MeshStandardMaterial({
                color: track.color,
                emissive: track.color,
                emissiveIntensity: 0.7,
                metalness: 0.3,
                roughness: 0.3,
              }),
            );
            g.add(token);
            g.userData.spin = 1;
          }
          const label = this.label(String(i + 1), track.color);
          label.scale.setScalar(0.3);
          label.position.y = (p.kind ?? "ring") === "chest" ? 2.4 : 1.4;
          g.add(label);
          this.add(g);
          this.pickupModels.set(p.id, g);
        }
        for (const s of track.goldStars ?? []) {
          const g = new T.Group();
          g.position.set(s.x, s.y, s.z);
          g.name = s.id;
          g.rotation.y = s.yaw ?? 0;
          g.add(buildGoldStar(s.scale ?? 1));
          this.add(g);
          this.starModels.set(s.id, g);
        }
        for (const w of track.wings ?? []) {
          const g = new T.Group();
          g.position.set(w.x, w.y, w.z);
          g.name = w.id;
          g.rotation.y = w.yaw ?? 0;
          g.add(buildWingsPickup(w.scale ?? 1));
          this.add(g);
          this.wingModels.set(w.id, g);
        }
      }
    }
    this.visible = !!run;
    if (!run) return;
    for (const material of this.lavaMaterials) {
      material.userData.time.value = sim.time;
      if (!material.map) continue;
      material.map.offset.set((sim.time * 0.035) % 1, (sim.time * 0.025) % 1);
      material.map.updateMatrix();
    }
    for (const material of this.slimeMaterials)
      material.userData.time.value = sim.time;
    this.updateRocks(sim);
    for (const model of this.hazards) {
      if (model.rotor) model.rotor.rotation.z = hammerRotation(model.h, sim.hammerPhase);
      if (model.flames) {
        const intensity = flameIntensity(model.h, sim.time);
        model.flames.visible = intensity > 1e-6;
        for (const child of model.flames.children) {
          const mesh = child as T.Mesh;
          mesh.scale.y = intensity;
          mesh.position.y = -1.4 + 1.8 * intensity;
          const shader = mesh.material as T.ShaderMaterial;
          shader.uniforms.time.value = sim.time;
          shader.uniforms.strength.value = intensity;
        }
        model.lamp?.material.color.setHex(
          model.flames.visible ? 0xff4225 : 0x79e698,
        );
      }
    }
    const axes = sim.axes.snapshot().axes;
    this.axeModels.forEach((m, i) => {
      if (axes[i]) m.rotor.rotation.z = axes[i].angle;
    });
    const ghosts = sim.ghosts.snapshot().ghosts;
    if (this.ghostGroup) this.ghostGroup.visible = sim.ghostsEnabled;
    if (this.ghostGroup)
      this.ghostGroup.children.forEach((g, i) => {
        if (!ghosts[i]) return;
        g.visible = !sim.ghosts.ghosts[i]?.settings?.invisible;
        g.position.set(
          ghosts[i].x,
          ghosts[i].y + Math.sin(sim.time * 2 + ghosts[i].phase) * 0.4,
          ghosts[i].z,
        );
        const truck = sim.body.translation();
        g.lookAt(truck.x, g.position.y, truck.z);
      });
    this.gateModels.forEach((g, i) => {
      const trip = sim.portals.trip;
      if (trip?.arrived && Math.hypot(g.position.x-trip.exit.x, g.position.z-trip.exit.z) < 8) {
        g.visible = false;
        return;
      }
      if (g.userData.keepFrame) {
        g.visible = true;
        const label = g.getObjectByName("gate-label");
        if (label) label.visible = i >= run.checkpoint;
      } else g.visible = i >= run.checkpoint;
      g.scale.setScalar(1);
    });
    for (const p of run.track.collectibles) {
      const g = this.pickupModels.get(p.id)!;
      g.visible = !run.collected.has(p.id);
      g.position.y = p.y + Math.sin(sim.time * 3) * 0.2;
      g.children[0].rotation.y = sim.time * (g.userData.spin ?? 1);
      if (camera) g.children[1].quaternion.copy(camera.quaternion);
    }
    for (const s of run.track.goldStars ?? []) {
      const g = this.starModels.get(s.id);
      if (!g) continue;
      g.visible = !run.stars.has(s.id);
      g.position.y = s.y + Math.sin(sim.time * 2.2) * 0.25;
      g.children[0].rotation.y = sim.time * 2.4;
    }
    for (const w of run.track.wings ?? []) {
      const g = this.wingModels.get(w.id);
      if (!g) continue;
      g.visible = !run.wings;
      g.position.y = w.y + Math.sin(sim.time * 2.2) * 0.25;
      g.children[0].rotation.y = sim.time * 1.6;
      const wings = g.children[0].getObjectByName("dream-wings");
      if (wings) poseWings(wings as T.Group, sim.time, "flap");
    }
    for (const { key, at } of sim.pianoPresses()) {
      const solid = run.track.custom?.solids.find((s) => s.pianoKey === key);
      const mesh = solid && this.solidMesh(solid.id);
      if (!solid || !mesh) continue;
      (mesh.material as T.MeshStandardMaterial).color.setHex(
        sim.time - at >= PIANO_FADE_SECONDS ? solid.color : pianoKeyColorAt(key, at, sim.time),
      );
    }
    const packet = dragonFlame(sim.time);
    for (const { bronze, eyes } of this.dragonGlow)
      updateDragonGlow(bronze, eyes, sim.time, packet);
    for (const jets of this.dragonJets) updateDragonJets(jets, sim.time, packet);
    const night = sim.weather.night;
    this.gateGlowLevel = 0;
    for (const g of this.gateModels) this.gateGlowLevel += applyNightGlow(g, night);
    this.lampGlowLevel = 0;
    for (const g of this.lampModels) this.lampGlowLevel += applyNightGlow(g, night);
    if (this.wetSurfaceRain !== sim.weather.rain) {
      this.wetSurfaceRain = sim.weather.rain;
      this.wetGlossLevel = applyWetGloss(this.wetSurfaces, this.wetSurfaceRain);
    }
  }
  /** Solid occluders for the spawn-visibility probe (no stars, labels, or effects). */
  occluderMeshes(): T.Object3D[] {
    return [...this.meshes, ...this.lampModels, ...this.grandstandModels];
  }
  inspect() {
    return {
      key: this.key,
      axes: this.axeModels.length,
      ghosts: this.ghostGroup?.visible ? this.ghostGroup.children.length : 0,
      trampolines: this.trampolineModels.length,
      boostPads: this.boostPadModels.length,
      gateGlow: this.gateGlowLevel,
      wetGloss: this.wetGlossLevel,
      lampGlow: this.lampGlowLevel,
      rings: this.ringModels.length,
      loopSegments: this.loopSegmentModels,
      dragons: this.dragonModels.length,
      lamps: this.lampModels.length,
      grandstands: this.grandstandModels.length,
      gates: this.gateModels.filter((g) => g.visible).length,
      pickups: [...this.pickupModels.values()].filter((g) => g.visible).length,
      stars: [...this.starModels.values()].filter((g) => g.visible).length,
      wings: [...this.wingModels.values()].filter((g) => g.visible).length,
      solids: this.meshes.length,
      jets: this.hazards
        .filter((m) => m.flames)
        .map((m) => ({
          id: m.h.id,
          intensity: flameIntensity(m.h, this.hazardTime),
          visible: m.flames!.visible,
          scale: m.flames!.children[0].scale.y,
        })),
      surfaces: this.meshes
        .filter(
          (m) => m.material instanceof T.MeshStandardMaterial && m.material.map,
        )
        .map((m) => ({
          id: m.name,
          material: (m.material as T.MeshStandardMaterial).userData.surface,
          map: (m.material as T.MeshStandardMaterial).map?.image?.src,
        })),
    };
  }
}
export function buildGhostMeshes(count: number) {
  const group = new T.Group();
  for (let i = 0; i < count; i++) {
    const ghost = new T.Group();
    ghost.name = `ghost-${i + 1}`;
    const sheet = new T.MeshStandardMaterial({
      color: 0xdfe8ff,
      emissive: 0x8fb4ff,
      emissiveIntensity: 0.6,
      roughness: 0.35,
      transparent: true,
      opacity: 0.6,
      side: T.DoubleSide,
      depthWrite: false,
    });
    const body = new T.Mesh(new T.ConeGeometry(1.4, 3.2, 24, 1, true), sheet);
    body.position.y = 1.6;
    const head = new T.Mesh(new T.SphereGeometry(1.15, 24, 18), sheet);
    head.position.y = 3.3;
    const eyeMat = new T.MeshBasicMaterial({ color: 0x0a0f16 });
    const eyes = [-0.42, 0.42].map((x) => {
      const eye = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), eyeMat);
      eye.position.set(x, 3.5, 1.0);
      eye.name = "eye";
      return eye;
    });
    ghost.add(body, head, ...eyes);
    group.add(ghost);
  }
  return group;
}
export function ghostStats(group: T.Group) {
  let meshes = 0,
    triangles = 0,
    translucent = 0,
    eyes = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    const position = o.geometry.attributes.position;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : position.count / 3;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => m.transparent)) translucent++;
    if (o.name === "eye") eyes++;
  });
  return {
    ghosts: group.children.length,
    meshes,
    triangles: Math.round(triangles),
    translucent,
    eyes,
  };
}
export function buildAxeMesh() {
  const group = new T.Group();
  const steel = new T.MeshStandardMaterial({
    color: 0xb9c4cc,
    metalness: 0.85,
    roughness: 0.32,
  });
  const dark = new T.MeshStandardMaterial({
    color: 0x4a545c,
    metalness: 0.7,
    roughness: 0.5,
  });
  const wood = new T.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.8 });
  const handle = new T.Mesh(new T.CylinderGeometry(0.22, 0.28, 8, 20), wood);
  handle.position.y = -4;
  const shape = new T.Shape();
  shape.moveTo(0, 1.8);
  shape.quadraticCurveTo(2.6, 1.2, 2.9, -0.6);
  shape.quadraticCurveTo(1.6, -0.9, 0.4, -1.8);
  shape.lineTo(-0.4, -1.8);
  shape.quadraticCurveTo(0.4, -0.9, 0.2, 0.6);
  shape.quadraticCurveTo(0.1, 1.4, 0, 1.8);
  const bladeGeo = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 24,
  });
  bladeGeo.translate(0, 0, -0.25);
  const blade = new T.Mesh(bladeGeo, steel);
  blade.rotation.y = Math.PI / 2;
  blade.position.y = -7;
  const spike = new T.Mesh(new T.ConeGeometry(0.3, 1.6, 16), steel);
  spike.rotation.x = -Math.PI / 2;
  spike.position.set(0, -7, -2.2);
  const collar = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 1.2, 16), dark);
  collar.position.y = -7;
  group.add(handle, blade, spike, collar);
  return group;
}
export function axeStats(group: T.Group) {
  let meshes = 0,
    triangles = 0,
    metallic = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    const position = o.geometry.attributes.position;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : position.count / 3;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (
      mats.some(
        (m) => m instanceof T.MeshStandardMaterial && m.metalness >= 0.5,
      )
    )
      metallic++;
  });
  return { meshes, triangles: Math.round(triangles), metallic };
}
export function buildBoostPadMesh() {
  const group = new T.Group();
  const pad = new T.Mesh(
    new T.BoxGeometry(BOOST_PAD.w, 0.1, BOOST_PAD.d),
    new T.MeshStandardMaterial({
      color: 0x183c3f,
      emissive: 0x0e7974,
      emissiveIntensity: 0.6,
      roughness: 0.45,
    }),
  );
  pad.position.y = 0.05;
  group.add(pad);
  for (const z of [-BOOST_PAD.d / 4, BOOST_PAD.d / 4]) {
    for (const side of [-1, 1]) {
      const arrow = new T.Mesh(
        new T.BoxGeometry(3.7, 0.035, 0.35),
        new T.MeshBasicMaterial({ color: 0x95fff0 }),
      );
      arrow.position.set(side * 1.35, 0.1, z);
      arrow.rotation.y = side * 0.65;
      group.add(arrow);
    }
  }
  return group;
}
export function buildTrampolineMesh() {
  const group = new T.Group();
  const pad = new T.Mesh(
    new T.CylinderGeometry(5, 5, 0.62, 40),
    new T.MeshStandardMaterial({ color: 0x1d2b33, roughness: 0.9 }),
  );
  // Keep the mat clear of thin road overlays while leaving the rim and bounce sensor in place.
  pad.position.y = 0.36;
  const rim = new T.Mesh(
    new T.TorusGeometry(5, 0.45, 14, 40),
    new T.MeshStandardMaterial({ color: 0xd84a3a, roughness: 0.6 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.55;
  group.add(pad, rim);
  const legMat = new T.MeshStandardMaterial({
    color: 0x8b9697,
    metalness: 0.65,
    roughness: 0.5,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const leg = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 1.4, 10), legMat);
    leg.position.set(Math.cos(a) * 4.4, -0.4, Math.sin(a) * 4.4);
    group.add(leg);
  }
  group.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  mergeStaticChildren(group);
  return group;
}
export function trampolineStats(group: T.Group) {
  let meshes = 0,
    triangles = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : o.geometry.attributes.position.count / 3;
  });
  return { meshes, triangles: Math.round(triangles) };
}
export function buildRingMesh(radius = 6) {
  const group = new T.Group();
  group.userData.radius = radius;
  const band = new T.Mesh(
    new T.TorusGeometry(radius, 0.5, 18, 56),
    new T.MeshStandardMaterial({
      color: 0xffd34d,
      metalness: 1,
      roughness: 0.25,
      emissive: 0x7a5a00,
      emissiveIntensity: 0.35,
    }),
  );
  const inner = new T.Mesh(
    new T.TorusGeometry(radius, 0.18, 12, 48),
    new T.MeshBasicMaterial({ color: 0xfff3c4 }),
  );
  // The torus lies in XY: forward (+Z) travel passes through its opening.
  group.add(band, inner);
  return group;
}
/** Chrome-gold collectible star: beveled extrusion, full metal, envmap shine. */
export function buildGoldStar(scale = 1) {
  const group = new T.Group();
  const shape = new T.Shape();
  const points = 5, outer = 1.6, inner = 0.68;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 6,
    curveSegments: 12,
  });
  geometry.center();
  const star = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: 0xffd34d,
      metalness: 1,
      roughness: 0.16,
      envMapIntensity: 1.6,
      emissive: 0x7a5a00,
      emissiveIntensity: 0.35,
    }),
  );
  star.castShadow = star.receiveShadow = true;
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: makeGlowTexture(),
      color: 0xffd76a,
      transparent: true,
      opacity: 0.55,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  glow.scale.setScalar(6);
  // Non-interactive shine: the camera-less contact-shadow ray skips sprites.
  glow.raycast = () => {};
  group.add(star, glow);
  group.scale.setScalar(scale);
  return group;
}
export function goldStarStats(group: T.Group) {
  let meshes = 0,
    triangles = 0;
  let metalness = 0,
    roughness = 1;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : o.geometry.attributes.position.count / 3;
    const mat = o.material as T.MeshStandardMaterial;
    if (typeof mat.metalness === "number") metalness = Math.max(metalness, mat.metalness);
    if (typeof mat.roughness === "number") roughness = Math.min(roughness, mat.roughness);
  });
  return { meshes, triangles: Math.round(triangles), metalness, roughness };
}
export function ringStats(group: T.Group) {
  let meshes = 0,
    triangles = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : o.geometry.attributes.position.count / 3;
  });
  return {
    meshes,
    triangles: Math.round(triangles),
    radius: group.userData.radius as number,
  };
}
export function buildPumpkinMesh() {
  const group = new T.Group();
  const body = new T.Mesh(
    new T.SphereGeometry(0.7, 14, 10),
    new T.MeshStandardMaterial({ color: 0xd8641f, roughness: 0.7 }),
  );
  body.scale.y = 0.75;
  body.castShadow = true;
  const stem = new T.Mesh(
    new T.CylinderGeometry(0.08, 0.12, 0.4, 8),
    new T.MeshStandardMaterial({ color: 0x3f5a26, roughness: 0.9 }),
  );
  stem.position.y = 0.6;
  group.add(body, stem);
  return group;
}

/** Arena light tower: concrete pole with an emissive lamp bar on top. */
/** Shared radial glow sprite texture; DataTexture keeps builders headless-safe. */
let glowTexture: T.DataTexture | null = null;
export function makeGlowTexture(): T.DataTexture {
  if (glowTexture) return glowTexture;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = (x - size / 2) / (size / 2);
      const dy = (y - size / 2) / (size / 2);
      const d = Math.min(1, Math.hypot(dx, dy));
      const a = Math.round(255 * Math.pow(1 - d, 2.2));
      const i = (y * size + x) * 4;
      data[i] = 255;
      data[i + 1] = 244;
      data[i + 2] = 214;
      data[i + 3] = a;
    }
  glowTexture = new T.DataTexture(data, size, size);
  glowTexture.needsUpdate = true;
  return glowTexture;
}
/** Drive tagged emissive materials and lamp glow sprites; returns the lit count. */
export const GATE_NIGHT_GLOW = 3.5;
/** Wet-road gloss: low roughness plus an env kick for sky reflections. */
export const WET_ROUGHNESS = 0.22;
export const WET_ENV = 1.25;
export const WET_ALBEDO = 0.72;
export interface Wettable {
  mat: T.MeshStandardMaterial;
  roughness: number;
  env: number;
  color: number;
}
function scaleColor(hex: number, f: number) {
  const r = Math.round(((hex >> 16) & 0xff) * f);
  const g = Math.round(((hex >> 8) & 0xff) * f);
  const b = Math.round((hex & 0xff) * f);
  return (r << 16) | (g << 8) | b;
}
export function applyWetGloss(surfaces: Wettable[], rain: boolean): number {
  for (const w of surfaces) {
    w.mat.roughness = rain ? WET_ROUGHNESS : w.roughness;
    w.mat.envMapIntensity = rain ? WET_ENV : w.env;
    w.mat.color.setHex(rain ? scaleColor(w.color, WET_ALBEDO) : w.color);
  }
  return rain ? surfaces.length : 0;
}
export function applyNightGlow(root: T.Object3D, night: boolean): number {
  let lit = 0;
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      const mat = o.material as T.MeshStandardMaterial;
      const glow = mat?.userData?.nightGlow as { day: number; night: number } | undefined;
      if (glow && typeof mat.emissiveIntensity === "number") {
        mat.emissiveIntensity = night ? glow.night : glow.day;
        if (night) lit++;
      }
    } else if (o instanceof T.Sprite && o.name === "lamp-glow") {
      o.visible = night;
    }
  });
  return lit;
}
export function buildLampPost() {
  const group = new T.Group();
  const pole = new T.Mesh(
    new T.BoxGeometry(0.3, 25, 0.3),
    new T.MeshStandardMaterial({ color: 0x767c76, roughness: 0.9 }),
  );
  pole.castShadow = true;
  const barMat = new T.MeshStandardMaterial({ color: 0xfaf8e8, emissive: 0xfff5cd, emissiveIntensity: 2 });
  barMat.userData.nightGlow = { day: 2, night: 4 };
  const bar = new T.Mesh(new T.BoxGeometry(5, 1, 0.7), barMat);
  bar.position.y = 13;
  const glow = new T.Sprite(
    new T.SpriteMaterial({
      map: makeGlowTexture(),
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.85,
    }),
  );
  glow.name = "lamp-glow";
  glow.raycast = () => {};
  glow.scale.set(9, 9, 1);
  glow.position.y = 13;
  glow.visible = false;
  const origin = new T.Object3D();
  origin.name = "prefab-light-origin";
  origin.position.y = 13;
  group.add(pole, bar, glow, origin);
  return group;
}
/** Treasure chest pickup: plank body, arched lid, iron bands, gold lock. */
export function buildTreasureChest() {
  const group = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.8 });
  const darkWood = new T.MeshStandardMaterial({
    color: 0x4a2f18,
    roughness: 0.85,
  });
  const iron = new T.MeshStandardMaterial({
    color: 0x2f3336,
    metalness: 0.7,
    roughness: 0.45,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xd8a920,
    metalness: 0.9,
    roughness: 0.3,
    emissive: 0x6a4a00,
    emissiveIntensity: 0.5,
  });
  const add = (mesh: T.Mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const body = add(new T.Mesh(new T.BoxGeometry(2.2, 1.1, 1.4), wood));
  body.position.y = -0.35;
  for (let i = 0; i < 3; i++) {
    const plank = add(
      new T.Mesh(new T.BoxGeometry(2.24, 0.06, 1.44), darkWood),
    );
    plank.position.y = -0.7 + i * 0.36;
  }
  const lid = add(
    new T.Mesh(
      new T.CylinderGeometry(0.7, 0.7, 2.2, 24, 1, false, 0, Math.PI),
      wood,
    ),
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.2;
  for (const x of [-0.75, 0.75]) {
    const band = add(new T.Mesh(new T.BoxGeometry(0.22, 1.35, 1.5), iron));
    band.position.set(x, -0.28, 0);
    const strap = add(
      new T.Mesh(new T.TorusGeometry(0.72, 0.09, 10, 20, Math.PI), iron),
    );
    strap.position.set(x, 0.2, 0);
    strap.rotation.y = Math.PI / 2;
  }
  const lock = add(new T.Mesh(new T.BoxGeometry(0.34, 0.44, 0.12), gold));
  lock.position.set(0, -0.15, 0.72);
  const keyhole = new T.Mesh(
    new T.BoxGeometry(0.08, 0.2, 0.04),
    new T.MeshStandardMaterial({ color: 0x14161c, roughness: 1 }),
  );
  keyhole.position.set(0, -0.15, 0.79);
  group.add(keyhole);
  for (const [x, z] of [
    [-0.9, -0.5],
    [0.9, -0.5],
    [-0.9, 0.5],
    [0.9, 0.5],
  ]) {
    const foot = add(new T.Mesh(new T.BoxGeometry(0.3, 0.25, 0.3), iron));
    foot.position.set(x, -1.0, z);
  }
  const glint = add(
    new T.Mesh(
      new T.BoxGeometry(0.5, 0.06, 0.06),
      new T.MeshStandardMaterial({
        color: 0xffe9b0,
        emissive: 0xffc95a,
        emissiveIntensity: 1.6,
      }),
    ),
  );
  glint.position.set(0, 0.2, 0.71);
  return group;
}
export function chestStats(group: T.Group) {
  let meshes = 0,
    triangles = 0;
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    meshes++;
    triangles += o.geometry.index
      ? o.geometry.index.count / 3
      : o.geometry.attributes.position.count / 3;
  });
  return { meshes, triangles: Math.round(triangles) };
}
/** Five stepped seating rows, sized for custom levels. */
export function buildGrandstand() {
  const group = new T.Group();
  const concrete = new T.MeshStandardMaterial({ color: 0x767c76, roughness: 0.9 });
  const seat = new T.MeshStandardMaterial({ color: 0x50626b, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const row = new T.Mesh(new T.BoxGeometry(5, 1.2, 80), i % 2 ? seat : concrete);
    row.position.set(i * 3 - 6, i * 1.6 - 3.2, 0);
    row.castShadow = true;
    row.receiveShadow = true;
    group.add(row);
  }
  return group;
}

/** Shared complete resting hammer, including spikes, axle and support posts. */
export function buildHammerMesh(height = 3.5) {
  const root = new T.Group();
  const material = new T.MeshStandardMaterial({
    color: 0x52615a,
    metalness: 0.7,
    roughness: 0.5,
  });
  const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    return mesh;
  };

  const rotor = new T.Group();
  root.add(rotor);
  rotor.add(box(7.2, 0.6, 0.9));
  for (const side of [-1, 1]) {
    rotor.add(box(1.6, 1.6, 1.5, side * 3.6));
    const spike = new T.Mesh(new T.ConeGeometry(0.65, 1.8, 16), material);
    spike.position.x = side * 5.1;
    spike.rotation.z = (-side * Math.PI) / 2;
    rotor.add(spike);
    for (const dir of [
      new T.Vector3(0, 1, 0),
      new T.Vector3(0, -1, 0),
      new T.Vector3(0, 0, 1),
      new T.Vector3(0, 0, -1),
    ]) {
      const spike = new T.Mesh(new T.ConeGeometry(0.45, 1.3, 12), material);
      spike.position.set(side * 3.6, dir.y * 1.4, dir.z * 1.4);
      spike.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      rotor.add(spike);
    }
  }
  if (height > 0.3)
    for (const side of [-1, 1]) {
      root.add(box(0.6, height, 0.6, 0, -height / 2, side * 2.5));
      root.add(box(1.6, 0.3, 1.6, 0, -height + 0.15, side * 2.5));
    }
  const axle = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.25, 5.6, 12),
    material,
  );
  axle.rotation.x = Math.PI / 2;
  root.add(axle);
  mergeStaticChildren(root);
  return { root, rotor };
}

/** Shared static gate frame for gameplay and the prefab editor. */
export function buildCheckpointFrame(width = 24, color = 0xffd34d) {
  const group = new T.Group();
  const mat = new T.MeshStandardMaterial({ color: color, roughness: 0.6, emissive: color, emissiveIntensity: 0 });
  mat.userData.nightGlow = { day: 0, night: GATE_NIGHT_GLOW };
  for (const side of [-1, 1]) {
    const pole = new T.Mesh(new T.CylinderGeometry(0.13, 0.2, 5.2, 10), mat);
    pole.position.set((side * width) / 2, 2.6, 0);
    group.add(pole);
  }
  const banner = new T.Mesh(new T.BoxGeometry(width, 0.35, 0.35), mat);
  banner.position.y = 5.1;
  group.add(banner);
  mergeStaticChildren(group);
  return group;
}
