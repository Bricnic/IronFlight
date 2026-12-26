import { CAR_SOLVER, PASS_THROUGH_CAR, allowsDamage } from "./contacts";
import { LevelScripts } from "./level-scripts";
import { MagicPortals } from "./magic-portals";
import { touching } from "./prize-traps";
import { MineHazards } from "./mine-hazards";
import { isLiquid } from "./road-surface";
import { ComicPhysics, sinkVehicle } from "./comic-physics";
import { solidContainsXZ, twiceArea } from "./solid-clip";
import { PrefabSpace, basePrefabSimulation, basePrefabTrack } from "./prefab-space";
import { BirthdayLandings } from "./birthday-landings";
import { ResizedPrefab } from "./resized-prefabs";
import { DungeonPhysics } from "./dungeon-physics";
import { GuidedPipe } from "./guided-pipe";
import { LooseBlocks } from "./loose-blocks";
import { LASER_BURN_SECONDS } from "./canyon-hazards";
import { BurningCoals } from "./burning-coals";
import { FragileIce } from "./fragile-ice";
import { Fairground, CAROUSEL_OMEGA } from "./fairground";
import { GhostSwarm } from "./ghosts";
import { AxeArray } from "./axes";
import { SlideSystems } from "./slide";
import {
  courseSolids,
  courseHazards,
  courseProps,
  onBoostPad,
  yawOffset,
  type CourseSolid,
} from "./course";
import { getTrack, type CustomTrackId, type TrackId } from "./tracks";
import { TrackRun, type Lives, clampLives, respawnPose, DEFAULT_FALL_Y } from "./track-run";
import { loadSettings } from "./settings";
import { Destructibles } from "./destructibles";
import { layout } from "./tours/layout";
import { BAY_DEPTH } from "./tours/tour";
import { SceneryPhysics } from "./tours/physics";
import RAPIER from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 } from "three";
import { solidQuaternion } from "./euler";
import { Journey } from "./level-scripts/journey";
import { isJourney } from "./journeys/types";
import { DT } from "./clock";
import { ROUTES, routeSolids } from "./routes";
import { DEFAULT_WEATHER, isPermanentNight, type WeatherFlags } from "./weather";
import { CONFUSION, POISON } from "./dungeon-hazards";
/** Wet-asphalt grip multiplier: softer yaw bite, longer slides. */
export const RAIN_GRIP_SCALE = 0.55;
/** Dream wings: weightless at/above this displayed speed, third gravity below. */
export const WINGS_FULL_GRAVITY_MPH = 20;
export const WINGS_SLOW_GRAVITY_SCALE = 1 / 3;
/** Horizontal air drag (1/s) while flying so coasting settles into the slow sink. */
export const FLIGHT_DRAG = 0.3;
/** Flight orientation rates (rad/s) and bank recovery. */
export const FLIGHT_YAW_RATE = 1.6;
export const FLIGHT_PITCH_RATE = 1.4;
export const FLIGHT_ROLL_GAIN = 3;
import { type PartState, vehicleLength } from "./damage";
import { getVehicle, type VehicleId } from "./vehicles";
import {
  HAZARDS,
  hammerAngle,
  hammerRotation,
  hazardActive,
  flameIntensity,
  type Hazard,
} from "./hazards";
import { arenaSolids, type ArenaSolid } from "./arena";
import { DEFAULT_TUNING, validateTuning, type Tuning } from "./tuning";
import {
  LOOP,
  dragonFlame,
  dragonExposure,
  dragonAim,
  dragonExposureAt,
  loopSolids,
  loopX,
  loopScenerySolids,
} from "./loop";
import { hammerStrike, type HammerImpact } from "./hammer-impact";
export type Stage =
  | "easy"
  | "medium"
  | "hard"
  | "lab"
  | Exclude<TrackId, "triple-loop">
  | CustomTrackId;
export type Input = {
  throttle?: number;
  brake?: number;
  steer?: number;
  handbrake?: number;
  /** Flight orientation while airborne with wings: +yaw turns left. */
  airYaw?: number;
  /** Flight orientation while airborne with wings: +pitch pulls up. */
  airPitch?: number;
  /** Mouse displacement in radians before the look-power multiplier. */
  airYawDelta?: number;
  airPitchDelta?: number;
};
let ready: Promise<void> | undefined;
export function initPhysics() {
  return (ready ??= RAPIER.init());
}

function prismCollider(
  footprint: NonNullable<CourseSolid["footprint"]>,
  height: number,
) {
  // Clipped solids already have a convex outline. Supplying faces avoids
  // Rapier's hull reconstruction, which can fail on tall, narrow fragments.
  const outline = twiceArea(footprint) < 0 ? [...footprint].reverse() : footprint;
  const vertices = new Float32Array(
    outline.flatMap(({ x, z }) => [x, -height / 2, z, x, height / 2, z]),
  );
  return RAPIER.ColliderDesc.convexMesh(
    vertices,
    new Uint32Array(prismIndices(outline.length)),
  );
}

/** Side quads plus bottom/top cap fans for a prism with n outline points. */
function prismIndices(n: number): number[] {
  const triangles: number[] = [];
  for (let i = 0; i < n; i++) {
    const bottom = 2 * i;
    const nextBottom = 2 * ((i + 1) % n);
    triangles.push(bottom, bottom + 1, nextBottom);
    triangles.push(nextBottom, bottom + 1, nextBottom + 1);
    if (i > 0 && i < n - 1) {
      triangles.push(0, bottom, nextBottom, 1, nextBottom + 1, bottom + 1);
    }
  }
  return triangles;
}

/** Physics merge cell; kept equal to the render RoadChunks cell. */
const PHYSICS_CHUNK = 32;
function physicsChunkKey(x: number, z: number) {
  return `${Math.floor(x / PHYSICS_CHUNK)},${Math.floor(z / PHYSICS_CHUNK)}`;
}

/**
 * Clipped roads merge into per-chunk trimeshes. Box roads keep exact cuboid
 * behavior, and piano keys keep individual colliders so wheel taps resolve
 * their voice through colliderSolids.
 */
function chunkableRoad<
  T extends {
    id?: string;
    kind: string;
    footprint?: CourseSolid["footprint"];
    pianoKey?: number;
    liquid?: boolean;
  },
>(
  s: T,
): s is T & {
  id: string;
  footprint: NonNullable<CourseSolid["footprint"]>;
} {
  return (
    s.id !== undefined &&
    s.kind === "road" &&
    !isLiquid(s) &&
    !!s.footprint &&
    s.pianoKey === undefined
  );
}

/** Geometry subset a chunk member rebuild needs. */
type ChunkMember = {
  id: string;
  kind: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw?: number;
  angle?: number;
  roll?: number;
  footprint: NonNullable<CourseSolid["footprint"]>;
};

export class Simulation {
  world!: RAPIER.World;
  comic!: ComicPhysics;
  dungeon!: DungeonPhysics;
  looseBlocks!: LooseBlocks;
  burningCoals!: BurningCoals;
  fragileIce!: FragileIce;
  guidedPipe!: GuidedPipe;
  fairground!: Fairground;
  ghosts!: GhostSwarm;
  magicPortals = true;
  ghostsEnabled = true;
  /** Debug silly feature: mailbox deaths shrink the respawned truck. */
  mailboxCorruptionEnabled = false;
  /** Visual-only 0.2x shrink; cleared by the next natural death. */
  mailboxCorrupted = false;
  /** Set when the mailbox kills the truck; consumed at respawn. */
  mailboxDeathPending = false;
  axes!: AxeArray;
  scripts!: LevelScripts;
  portals!: MagicPortals;
  mines!: MineHazards;
  journey!: Journey;
  slide!: SlideSystems;
  props!: Destructibles;
  private events!: RAPIER.EventQueue;
  body!: RAPIER.RigidBody;
  vehicle!: RAPIER.DynamicRayCastVehicleController;
  stage: Stage;
  vehicleId: VehicleId = "monster-truck";
  weather: WeatherFlags = { ...DEFAULT_WEATHER };
  private wetWheelsApplied = false;
  trackRun?: TrackRun;
  courseTrack?: ReturnType<typeof getTrack>;
  activeHazards: Hazard[] = [];
  resizedPrefabs: ResizedPrefab[] = [];
  get activeComic() {
    return this.resizedPrefabs.map(p => p.sim.comic).filter(c => c.effect && c.effectUntil > this.time).sort((a, b) => b.effectUntil - a.effectUntil)[0] ?? this.comic;
  }
  get fairgroundRiding() { return !!this.fairground.riding || this.resizedPrefabs.some(p => p.sim.fairground.riding); }
  get fairgroundSlipping() { return this.fairground.slipping || this.resizedPrefabs.some(p => p.sim.fairground.slipping); }
  get carouselCount() { return this.fairground.carousels.length + this.resizedPrefabs.reduce((sum, p) => sum + p.sim.fairground.carousels.length, 0); }
  fairgroundDeckVelocity() {
    const riding = this.resizedPrefabs.find(p => p.sim.fairground.riding);
    return riding ? riding.space.vector(riding.sim.fairground.deckVelocity()) : this.fairground.deckVelocity();
  }
  time = 0;
  /** Sim time of the last checkpoint respawn; trains hold fire briefly after. */
  lastRespawnAt = -Infinity;
  ticks = 0;
  airborneTicks = 0;
  landed = false;
  flying = false;
  flapAt = -Infinity;
  private flapHeld = false;
  status: "driving" | "finished" | "wrecked" = "driving";
  parts = new Map<string, PartState>();
  // The view supplies complete model bounds, including cage, arches and tread.
  // Headless physics falls back to the matching collider dimensions.
  partBounds = new Map(
    this.partDefs.map((def) => [
      def.id,
      {
        min: new Vector3(...def.size).multiplyScalar(-0.5),
        max: new Vector3(...def.size).multiplyScalar(0.5),
      },
    ]),
  );
  private lastImpact = -1;
  damageEvents: { source: string; part: string; time: number }[] = [];
  private cooldown = new Map<string, number>();
  hazardBodies = new Map<string, RAPIER.RigidBody>();
  hammerImpacts: HammerImpact[] = [];
  private hammerContacts = new Set<string>();
  private hammerColliderOwners = new Map<number, string>();
  private scenery?: SceneryPhysics;
  readonly cardLandings = new BirthdayLandings(this, () => this.scenery);
  private surfaceKinds = new Map<number, string>();
  /** Elapsed immersion in a solid liquid, latched until the next life. */
  sinking = 0;
  private liquidPools = new Map<RAPIER.Collider, string>();
  private lavaPools: (CourseSolid | ArenaSolid)[] = [];
  private solidColliders = new Map<string, RAPIER.Collider>();
  private colliderSolids = new Map<number, string>();
  private roadChunkColliders = new Map<string, RAPIER.Collider>();
  private roadChunkMembers = new Map<string, ChunkMember[]>();
  private roadChunkById = new Map<string, string>();
  private pianoKeyById = new Map<string, number>();
  private pianoKeyTrack?: ReturnType<typeof getTrack>;
  private keyPresses = new Map<number, number>();
  private visitedSurfaces = new Set<string>();
  previousPosition = new Vector3();
  previousRotation = new Quaternion();
  tuning = { ...DEFAULT_TUNING };
  fireDamageTaken = 0;
  smolderDamageTaken = 0;
  smolderRemaining = 0;
  private smolderTriggered = false;
  private laserTick = -1;
  private laserExposure = 0;
  private laserPart?: string;
  /** Mystic venom: upside-down cloudy vision until this time. */
  poisonUntil = 0;
  poisonRemaining = 0;
  poisonTaken = 0;
  /** Alien confusion: inverted steering plus a wobble until this time. */
  confusedUntil = 0;
  stormSteeringUntil = 0;
  inFlames = false;
  private lastSmokeAt = -Infinity;
  get scorch() {
    return Math.min(1, this.fireDamageTaken + this.smolderDamageTaken);
  }
  get smokeStrength() {
    if (this.inFlames || this.smolderRemaining > 1e-9) return 1;
    const t = Math.max(0, Math.min(1, 1 - (this.time - this.lastSmokeAt) / 3));
    return t * t * (3 - 2 * t);
  }
  get smoking() {
    return this.smokeStrength > 1e-6;
  }
  steeringAngle = 0;
  boostTicks = 0;
  hammerPhase = 0;
  skidStrokes: { wheel: number; points: Vector3[]; ink?:boolean; heat?:number[] }[] = [];
  private activeSkids = new Map<number, number>();
  get ridingLoop() { return !!this.loopRide }
  private loopRide?: {angle:number;x:number;speed:number;offset:number;height:number};
  private guideLoop() {
    if (!this.trackRun?.track.legacy || this.status==="wrecked" || this.loopCompleted) return false;
    const p=this.body.translation(),v=this.body.linvel();
    if(!this.loopRide){
      const lane=ROUTES.find(r=>Math.abs(p.x-r.x)<6.5);
      if(!lane || v.z<0.5 || p.z<LOOP.z-3 || p.z>LOOP.z+3 || p.y<0 || p.y>4.5)return false;
      this.loopRide={angle:(p.z-LOOP.z)/(LOOP.radius-1.85),x:lane.x,
        speed:Math.max(30,Math.min(58,v.z)),offset:p.x-lane.x,height:p.y};
      this.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    }
    const ride=this.loopRide;
    const r=LOOP.radius-1.85;
    const exit=2*Math.PI;
    if(ride.angle>=exit+2/r){
      this.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);
      this.body.setLinvel({x:0,y:0,z:ride.speed},true);
      this.body.setAngvel({x:0,y:0,z:0},true);
      this.loopRide=undefined;
      this.loopCompleted=true;
      return false;
    }
    ride.angle+=DT*ride.speed*(.88+.12*Math.cos(ride.angle))/r;
    const theta=Math.max(0,Math.min(exit,ride.angle));
    const t=Math.min(1,Math.max(0,(ride.angle+3/r)/0.95));
    const blend=1-t*t*(3-2*t);
    const z=LOOP.z+r*(Math.sin(theta)+ride.angle-theta);
    this.body.setNextKinematicTranslation({x:loopX(ride.x,theta)+blend*ride.offset,
      y:1.85+(ride.height-1.85)*blend+r*(1-Math.cos(theta)),z});
    this.body.setNextKinematicRotation(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-theta));
    if(theta>=Math.PI)this.loopApex=true;
    return true;
  }
  loopApex = false;
  loopCompleted = false;
  bounced = false;
  setTuning(values: Partial<Tuning>) {
    Object.assign(this.tuning, validateTuning(values));
    if (this.world) this.world.gravity = this.effectiveGravity();
  }
  /** World gravity after tuning and the level's gravityScale multiplier. */
  effectiveGravity() {
    return {
      x: 0,
      y:
        -9.81 *
        this.tuning.gravity *
        (this.courseTrack?.custom?.gravityScale ?? 1),
      z: 0,
    };
  }
  get partDefs() {
    return getVehicle(this.vehicleId).parts;
  }
  setVehicle(id: string) {
    this.vehicleId = getVehicle(id).id;
    this.reset();
  }
  private suspensionCache: Vector3[] = [];
  wheelPositions(): Vector3[] {
    return this.suspensionCache;
  }
  constructor(stage: Stage = "lab") {
    this.stage = stage;
    this.reset(stage);
  }
  startTrack(
    id: TrackId | CustomTrackId,
    lane: "easy" | "medium" | "hard" = "easy",
    lives: Lives = loadSettings().lives,
  ) {
    const track = getTrack(id);
    this.reset(track.legacy ? lane : (id as Stage));
    const runLives = clampLives(lives);
    if (!track.legacy) {
      this.trackRun = new TrackRun(track, "default", runLives);
    } else {
      const x = ROUTES.find((r) => r.id === lane)!.x;
      this.trackRun = new TrackRun(
        {
          ...track,
          checkpoints: track.checkpoints.map((g) => ({ ...g, x: g.x + x + 24 })),
        },
        lane,
        runLives,
      );
    }
    if (this.trackRun.tour) {
      if (this.trackRun.tour.theme.landscape === "ocean") {
        // Catch wreckage below the full drowning descent, even well off the pier.
        this.world.createCollider(
          new RAPIER.ColliderDesc(new RAPIER.HalfSpace({ x: 0, y: 1, z: 0 }))
            .setTranslation(0, -BAY_DEPTH, 0),
        );
      }
      if (this.trackRun.tour.tomb) this.trackRun.tour.tomb.carLength = vehicleLength(this.partDefs);
      const kit = layout(this.trackRun.tour, this.trackRun.track);
      this.scenery = new SceneryPhysics(this.world, kit.props, this.surfaceKinds);
    }
    this.cardLandings.placeStarts();
  }
  private stageRoadChunk(s: {
    id?: string;
    kind: string;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    yaw?: number;
    angle?: number;
    roll?: number;
    footprint?: CourseSolid["footprint"];
    pianoKey?: number;
  }) {
    if (!chunkableRoad(s)) return;
    const key = physicsChunkKey(s.x, s.z);
    let members = this.roadChunkMembers.get(key);
    if (!members) {
      members = [];
      this.roadChunkMembers.set(key, members);
    }
    members.push({
      id: s.id,
      kind: s.kind,
      x: s.x,
      y: s.y,
      z: s.z,
      w: s.w,
      h: s.h,
      d: s.d,
      yaw: s.yaw,
      angle: s.angle,
      roll: s.roll,
      footprint: s.footprint,
    });
  }

  /**
   * (Re)build one merged road chunk: 2+ members share a trimesh, a lone
   * member falls back to an individual collider, an empty chunk is dropped.
   */
  private rebuildRoadChunk(key: string) {
    const members = this.roadChunkMembers.get(key) ?? [];
    const old = this.roadChunkColliders.get(key);
    if (old) {
      this.surfaceKinds.delete(old.handle);
      this.colliderSolids.delete(old.handle);
      this.world.removeCollider(old, true);
      this.roadChunkColliders.delete(key);
      for (const m of members) {
        if (this.solidColliders.get(m.id) === old)
          this.solidColliders.delete(m.id);
        this.roadChunkById.delete(m.id);
      }
    }
    if (members.length < 2) {
      this.roadChunkMembers.delete(key);
      if (members.length === 1) this.addSingleCollider(members[0]);
      return;
    }
    const collider = this.world.createCollider(
      this.chunkColliderDesc(members),
    );
    this.surfaceKinds.set(collider.handle, "road");
    // Representative id: piano keys never merge, so piano lookups stay exact.
    this.colliderSolids.set(collider.handle, members[0].id);
    this.roadChunkColliders.set(key, collider);
    for (const m of members) {
      this.roadChunkById.set(m.id, key);
      this.solidColliders.set(m.id, collider);
    }
  }

  private chunkColliderDesc(members: ChunkMember[]) {
    const vertices: number[] = [];
    const indices: number[] = [];
    for (const s of members) {
      const outline =
        twiceArea(s.footprint) < 0 ? [...s.footprint].reverse() : s.footprint;
      const q = solidQuaternion(s);
      const base = vertices.length / 3;
      for (const { x, z } of outline)
        for (const y of [-s.h / 2, s.h / 2]) {
          const v = new Vector3(x, y, z).applyQuaternion(q);
          vertices.push(v.x + s.x, v.y + s.y, v.z + s.z);
        }
      for (const t of prismIndices(outline.length)) indices.push(base + t);
    }
    return RAPIER.ColliderDesc.trimesh(
      new Float32Array(vertices),
      new Uint32Array(indices),
    ).setFriction(1);
  }

  private addSingleCollider(s: {
    id?: string;
    w: number;
    h: number;
    d: number;
    x: number;
    y: number;
    z: number;
    angle?: number;
    yaw?: number;
    roll?: number;
    kind: string;
    liquid?: boolean;
    enableHurtbox?: boolean;
    footprint?: CourseSolid["footprint"];
  }) {
    const shape = s.footprint
      ? prismCollider(s.footprint, s.h)
      : RAPIER.ColliderDesc.cuboid(s.w / 2, s.h / 2, s.d / 2);
    if (!shape) throw new Error(`Invalid clipped solid: ${s.id}`);
    const collider = this.world.createCollider(
      shape
        .setTranslation(s.x, s.y, s.z)
        .setRotation(solidQuaternion(s))
        .setFriction(1)
        .setSensor(s.kind === "lava" || isLiquid(s)),
    );
    if (isLiquid(s) && s.enableHurtbox !== false)
      this.liquidPools.set(collider, s.kind === "slime" ? "slime" : "liquid");
    this.surfaceKinds.set(collider.handle, s.kind);
    if (s.id !== undefined) this.solidColliders.set(s.id, collider);
    if (s.id !== undefined) this.colliderSolids.set(collider.handle, s.id);
  }
  /** Surface identity for geometry queries, including lava sensors. */
  surfaceKind(colliderHandle: number) { return this.surfaceKinds.get(colliderHandle); }
  /**
   * First up-facing surface below a point for the contact shadow, answered
   * by Rapier's broadphase instead of per-frame three.js mesh raycasts.
   * Dynamic bodies (truck, debris, props) are excluded; sensors (lava)
   * count so the shadow still grounds over pools.
   */
  groundSeparates(a:Vector3,b:Vector3) {
    const delta=b.clone().sub(a),length=delta.length();
    if(length<0.4)return false;
    const hit=this.world.castRay(new RAPIER.Ray(a,delta.normalize()),length,true,
        RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC|RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,undefined,this.body,c=>{
          const k=this.surfaceKinds.get(c.handle);
          return k==="road"||k==="ground"||k==="tile"||k==="ramp";
        });
    return !!hit && hit.timeOfImpact>0.05;
  }
  groundBelow(x: number, y: number, z: number, maxDist = 12): number | null {
    const ray = new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 });
    let exclude: RAPIER.Collider | undefined;
    for (let i = 0; i < 4; i++) {
      const hit = this.world.castRayAndGetNormal(
        ray,
        maxDist,
        false,
        RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC,
        undefined,
        exclude,
        undefined,
      );
      if (!hit) return null;
      if (hit.normal.y > 0.3) return y - hit.timeOfImpact;
      exclude = hit.collider;
    }
    return null;
  }
  /** Live placement: add one solid collider without resetting the run. */
  addCustomSolid(s: CourseSolid) {
    if (s.kind === "lava" && !isLiquid(s) && s.enableHurtbox !== false)
      this.lavaPools.push(s);
    if (!(s.enableHitbox ?? (s.kind !== "trigger"))) return;
    if (chunkableRoad(s)) {
      this.stageRoadChunk(s);
      this.rebuildRoadChunk(physicsChunkKey(s.x, s.z));
      return;
    }
    this.addSingleCollider(s);
  }
  /** Live editing: move/rotate one solid collider by id. */
  updateSolidCollider(s: CourseSolid) {
    const existing = this.solidColliders.get(s.id);
    if (s.kind === "lava" || isLiquid(s) || existing?.isSensor()) {
      this.removeSolidCollider(s.id);
      this.addCustomSolid(s);
      return;
    }
    const key = this.roadChunkById.get(s.id);
    if (key !== undefined) {
      const members = this.roadChunkMembers.get(key);
      const at = members?.findIndex((m) => m.id === s.id) ?? -1;
      if (members && at >= 0) {
        members.splice(at, 1);
        this.roadChunkById.delete(s.id);
        this.rebuildRoadChunk(key);
        if (!(s.enableHitbox ?? (s.kind !== "trigger"))) return;
        if (chunkableRoad(s)) {
          this.stageRoadChunk(s);
          this.rebuildRoadChunk(physicsChunkKey(s.x, s.z));
        } else {
          // A piano key gained mid-edit keeps an individual collider.
          this.addSingleCollider(s);
        }
      }
      return;
    }
    const collider = this.solidColliders.get(s.id);
    if (!collider) return;
    collider.setTranslation({ x: s.x, y: s.y, z: s.z });
    collider.setRotation(solidQuaternion(s));
  }
  /** Live editing: drop one solid collider by id. */
  removeSolidCollider(id: string) {
    const hot = this.lavaPools.findIndex(s => s.id === id);
    if (hot >= 0) this.lavaPools.splice(hot, 1);
    const key = this.roadChunkById.get(id);
    if (key !== undefined) {
      const members = this.roadChunkMembers.get(key);
      const at = members?.findIndex((m) => m.id === id) ?? -1;
      if (members && at >= 0) members.splice(at, 1);
      this.roadChunkById.delete(id);
      this.solidColliders.delete(id);
      this.rebuildRoadChunk(key);
      return;
    }
    const collider = this.solidColliders.get(id);
    if (!collider) return;
    this.liquidPools.delete(collider);
    this.surfaceKinds.delete(collider.handle);
    this.solidColliders.delete(id);
    this.colliderSolids.delete(collider.handle);
    this.world.removeCollider(collider, true);
  }
  reset(stage: Stage = this.stage) {
    this.flapHeld = false;
    this.flapAt = -Infinity;
    this.scenery = undefined;
    this.trackRun = undefined;
    this.courseTrack = ["lab", "easy", "medium", "hard"].includes(stage)
      ? undefined
      : getTrack(stage);
    const lavaSolids = this.courseTrack
      ? courseSolids(this.courseTrack)
      : stage === "lab"
        ? []
        : arenaSolids();
    this.liquidPools.clear();
    this.sinking = 0;
    this.lavaPools = lavaSolids.filter((s) =>
      s.kind === "lava" && !isLiquid(s) && (!("enableHurtbox" in s) || s.enableHurtbox !== false)
    );
    if (isPermanentNight(this.courseTrack?.backgroundTemplate, this.courseTrack?.custom?.forceNight))
      this.weather.night = true;
    this.activeHazards = this.courseTrack
      ? courseHazards(this.courseTrack)
      : stage === "lab"
        ? []
        : HAZARDS;
    this.world?.free();
    this.resizedPrefabs = [];
    this.events?.free();
    this.events = new RAPIER.EventQueue(true);
    this.stage = stage;
    this.suspensionCache = getVehicle(this.vehicleId).suspension.map(
      ([x, y, z]) => new Vector3(x, y, z),
    );
    this.time = 0;
    this.ticks = 0;
    this.airborneTicks = 0;
    this.landed = false;
    this.status = "driving";
    this.mailboxCorrupted = false;
    this.mailboxDeathPending = false;
    this.fireDamageTaken = 0;
    this.smolderDamageTaken = 0;
    this.smolderRemaining = 0;
    this.smolderTriggered = false;
    this.laserTick = -1;
    this.laserExposure = 0;
    this.laserPart = undefined;
    this.poisonUntil = 0;
    this.poisonRemaining = 0;
    this.poisonTaken = 0;
    this.confusedUntil = 0;
    this.stormSteeringUntil = 0;
    this.inFlames = false;
    this.lastSmokeAt = -Infinity;
    this.steeringAngle = 0;
    this.boostTicks = 0;
    this.hammerPhase = 0;
    this.skidStrokes = [];
    this.activeSkids.clear();
    this.loopRide=undefined;
    this.loopApex = false;
    this.loopCompleted = false;
    this.bounced = false;
    this.world = new RAPIER.World(this.effectiveGravity());
    this.world.timestep = DT;
    this.parts.clear();
    this.lastImpact = -1;
    this.damageEvents = [];
    this.cooldown.clear();
    this.hazardBodies.clear();
    this.hammerImpacts = [];
    this.hammerContacts.clear();
    this.hammerColliderOwners.clear();
    this.surfaceKinds.clear();
    this.solidColliders.clear();
    this.colliderSolids.clear();
    this.roadChunkColliders.clear();
    this.roadChunkMembers.clear();
    this.roadChunkById.clear();
    this.pianoKeyById.clear();
    this.pianoKeyTrack = undefined;
    this.keyPresses.clear();
    this.visitedSurfaces.clear();
    if (stage === "lab")
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(200, 0.5, 300)
          .setTranslation(0, -0.5, 0)
          .setFriction(1),
      );
    else {
      const staged = new Set<string>();
      for (const s of this.courseTrack
        ? courseSolids(basePrefabTrack(this.courseTrack))
        : [
            ...routeSolids(),
            ...arenaSolids(),
            ...loopSolids(),
            ...loopScenerySolids(),
          ]) {
        if (!(("enableHitbox" in s ? s.enableHitbox : undefined) ?? (s.kind !== "trigger"))) continue;
        if (chunkableRoad(s)) {
          this.stageRoadChunk(s);
          staged.add(physicsChunkKey(s.x, s.z));
        } else this.addSingleCollider(s);
      }
      for (const key of staged) this.rebuildRoadChunk(key);
    }
    const route = ROUTES.find((r) => r.id === stage);
    this.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(route?.x ?? 0, 2.1, stage === "lab" ? 0 : -65)
        .setLinearDamping(0.08)
        .setAngularDamping(1.2)
        .setCcdEnabled(true),
    );
    if (this.courseTrack) {
      const spawn = this.courseTrack.spawn;
      this.body.setTranslation(spawn, true);
      this.body.setRotation(
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), spawn.yaw),
        true,
      );
    }
    this.previousPosition.copy(this.body.translation());
    this.previousRotation.copy(this.body.rotation());
    for (const def of this.partDefs) {
      const state: PartState = { health: def.hp, dents: [] };
      this.parts.set(def.id, state);
      if (!def.id.startsWith("wheel"))
        state.collider = this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(
            def.size[0] / 2,
            def.size[1] / 2,
            def.size[2] / 2,
          )
            .setTranslation(def.pos[0], def.pos[1], def.pos[2])
            .setMass(def.mass)
            .setSolverGroups(CAR_SOLVER)
            .setFriction(0.3),
          this.body,
        );
    }
    this.vehicle = this.world.createVehicleController(this.body);
    this.wetWheelsApplied = false;
    this.vehicle.indexUpAxis = 1;
    this.vehicle.setIndexForwardAxis = 2;
    const ride = getVehicle(this.vehicleId);
    this.wheelPositions().forEach((p, i) => {
      this.vehicle.addWheel(
        p,
        { x: 0, y: -1, z: 0 },
        { x: -1, y: 0, z: 0 },
        ride.suspensionRest,
        ride.wheelRadius,
      );
      this.tuneWheel(i);
    });
    this.props = new Destructibles(
      this.world,
      stage === "lab",
      this.courseTrack ? courseProps(basePrefabTrack(this.courseTrack)) : undefined,
    );
    const prefabSim = basePrefabSimulation(this);
    this.comic = new ComicPhysics(prefabSim);
    this.dungeon = new DungeonPhysics(prefabSim);
    this.looseBlocks = new LooseBlocks(prefabSim);
    this.burningCoals = new BurningCoals(prefabSim);
    this.fragileIce = new FragileIce(prefabSim);
    this.guidedPipe = new GuidedPipe(prefabSim);
    this.fairground = new Fairground(prefabSim);
    this.ghosts = new GhostSwarm(prefabSim);
    this.axes = new AxeArray(prefabSim);
    this.scripts = new LevelScripts(this.courseTrack?.custom);
    this.portals = new MagicPortals(this.courseTrack?.custom);
    this.journey = new Journey(this);
    this.mines = new MineHazards(this.world, this.courseTrack?.custom);
    this.slide = new SlideSystems(prefabSim);
    const resizedGroups = new Map<number, import("./custom-level").CustomPrefab[]>();
    for (const p of this.courseTrack?.custom?.prefabs ?? []) if (!isJourney(p.kind) && p.resizeScale !== undefined && p.resizeScale !== 1) {
      if (!resizedGroups.has(p.resizeScale)) resizedGroups.set(p.resizeScale, []);
      resizedGroups.get(p.resizeScale)!.push(p);
    }
    for (const prefabs of resizedGroups.values()) this.resizedPrefabs.push(new ResizedPrefab(this, prefabs[0], prefabs));
    if (stage !== "lab")
      for (const h of this.activeHazards) {
        const prefab = this.courseTrack?.custom?.prefabs.find(p => p.id === h.id);
        const space = prefab?.resizeScale ? new PrefabSpace(prefab) : undefined;
        const world = space ? space.world(this.world) : this.world;
        if (h.kind === "hammer") {
          const b = world.createRigidBody(
            RAPIER.RigidBodyDesc.kinematicPositionBased()
              .setTranslation(h.x, h.y, h.z)
              .setRotation(
                new Quaternion().setFromAxisAngle(
                  new Vector3(0, 1, 0),
                  h.yaw ?? 0,
                ),
              ),
          );
          this.hazardBodies.set(h.id, space ? space.unwrap(b) : b);
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(3.6, 0.3, 0.45),
            b,
          );
          for (const side of [-1, 1])
            world.createCollider(
              RAPIER.ColliderDesc.cuboid(0.8, 0.8, 0.75).setTranslation(
                side * 3.6,
                0,
                0,
              ),
              b,
            );
          for (const side of [-1, 1])
            world.createCollider(
              RAPIER.ColliderDesc.cone(0.9, 0.65)
                .setTranslation(side * 5.1, 0, 0)
                .setRotation(
                  new Quaternion().setFromAxisAngle(
                    new Vector3(0, 0, 1),
                    (-side * Math.PI) / 2,
                  ),
                ),
              b,
            );
        }
        if (h.kind === "hammer") {
          const rotor = this.hazardBodies.get(h.id)!;
          for (const side of [-1, 1])
            for (const dir of [
              new Vector3(0, 1, 0),
              new Vector3(0, -1, 0),
              new Vector3(0, 0, 1),
              new Vector3(0, 0, -1),
            ]) {
              world.createCollider(
                RAPIER.ColliderDesc.cone(0.65, 0.45)
                  .setTranslation(side * 3.6, dir.y * 1.4, dir.z * 1.4)
                  .setRotation(
                    new Quaternion().setFromUnitVectors(
                      new Vector3(0, 1, 0),
                      dir,
                    ),
                  ),
                rotor,
              );
            }
        }
        if (h.kind === "hammer" && prefab?.enableHitbox===false) {
          const rotor=this.hazardBodies.get(h.id)!;
          for(let i=0;i<rotor.numColliders();i++)rotor.collider(i).setSolverGroups(PASS_THROUGH_CAR);
        }
        if (h.kind === "fire")
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(6, 0.125, 0.3)
              .setTranslation(h.x, h.y - 1.2, h.z)
              .setFriction(0.6),
          );
        if (h.kind === "spikes")
          for (let x = -5; x <= 5; x += 2)
            world.createCollider(
              RAPIER.ColliderDesc.cone(1.2, 0.45).setTranslation(
                h.x + x,
                h.y,
                h.z,
              ),
            );
      }
  }
  private hammerHooks: RAPIER.PhysicsHooks = {
    filterContactPair: (a, b, bodyA, bodyB) => {
      // Keep scripted hazards (especially rolling boulders) on their authored
      // paths when roadside scenery streams into their launch area.
      const solids = this.scenery?.solids;
      if (solids && (solids.has(a) || solids.has(b)) &&
          bodyA !== this.body.handle && bodyB !== this.body.handle) return null;
      const id =
        this.hammerColliderOwners.get(a) ?? this.hammerColliderOwners.get(b);
      // Keep detecting the contact episode, but let the launched truck and debris
      // clear the new perpendicular spikes without being caught by the same head.
      return id && this.time - (this.cooldown.get(id) ?? -1) < 0.45
        ? RAPIER.SolverFlags.EMPTY
        : RAPIER.SolverFlags.COMPUTE_IMPULSE;
    },
    filterIntersectionPair: () => true,
  };
  get starBoost() {
    return this.journey.boost.power(this.ticks);
  }
  get effectiveTopSpeed() {
    return (
      this.tuning.topSpeed * (1 + .2 * this.starBoost) *
      (this.courseTrack?.id === "canyon-plunge"
        ? this.tuning.canyonTopSpeed
        : 1)
    );
  }
  private randomAttachedPart() {
    const remaining = this.partDefs.filter((p) => this.parts.get(p.id)!.health > 0);
    // Shed bodywork before wheels and structural pieces so early hits remain survivable.
    const panels = remaining.filter(
      (p) => !p.id.startsWith("chassis") && !p.id.startsWith("wheel"),
    );
    const wheels = remaining.filter((p) => p.id.startsWith("wheel"));
    const attached = panels.length
      ? panels
      : wheels.length
        ? wheels
        : remaining;
    return attached[Math.floor(Math.random() * attached.length)];
  }
  breakRandomPart(source: string) {
    const part = this.randomAttachedPart();
    if (!part) return;
    this.damage(part.id, this.parts.get(part.id)!.health);
    this.damageEvents.push({ source, part: part.id, time: this.time });
    return this.parts.get(part.id)!.body;
  }
  /** Count time inside the union of live beams, including resized instances. */
  burnLaser() {
    if (this.laserTick === this.ticks || this.status !== "driving") return;
    this.laserTick = this.ticks;
    this.inFlames = true;
    const interval = Math.round(LASER_BURN_SECONDS / (4 * DT));
    const left = interval - this.laserExposure % interval;
    if (!this.laserPart || !this.parts.get(this.laserPart)?.health)
      this.laserPart = this.randomAttachedPart()?.id;
    const id = this.laserPart;
    if (!id) return;
    if (left === interval)
      this.damageEvents.push({source: "laser-storm", part: id, time: this.time});

    // Pay for the random part out of the same damage budget as the burn.
    // A glancing hit costs only the fraction of a second actually exposed.
    const before = this.remainingHealth();
    const capacity = this.partDefs.reduce((sum, p) => sum + p.hp, 0);
    const hp = this.parts.get(id)!.health;
    const share = hp / left;
    const budget = capacity * DT / LASER_BURN_SECONDS;
    const fraction = Math.min(1, Math.max(0, budget - share) / Math.max(1e-9, before - hp));
    this.damage(id, share);
    if (left === 1) {
      this.damageEvents.push({source: "laser-storm-part", part: id, time: this.time});
      this.laserPart = undefined;
    }
    for (const [key, state] of this.parts)
      if (key !== id) this.damage(key, state.health * fraction);
    if (++this.laserExposure >= Math.round(LASER_BURN_SECONDS / DT))
      this.damage("chassis-front", 10000);
    this.fireDamageTaken += (before - this.remainingHealth()) / capacity;
  }
  private burnDragonFire(intensity: number) {
    this.inFlames = true;
    for (const part of this.partDefs)
      this.fireDamage(
        part.id,
        (part.hp * DT * this.tuning.dragonDamage * intensity) / 3,
      );
    if (this.time - (this.cooldown.get("dragon-fire") ?? -1) > 0.15) {
      this.cooldown.set("dragon-fire", this.time);
      this.damageEvents.push({
        source: "dragon-fire",
        part: "chassis-front",
        time: this.time,
      });
    }
  }
  step(input: Input = {}) {
    if (this.portals.trip) {
      this.portals.advance(this);
      return;
    }
    const controls=this.scripts.before(this,input);
    if(!controls)return;
    input=controls;
    this.journey.boost.update(this);
    const driveBoost = 1 + this.starBoost;
    let guided = this.guideLoop() || this.guidedPipe.beforeStep();
    input = this.fairground.controls(input);
    for (const prefab of this.resizedPrefabs) input = prefab.controls(input);
    guided ||= this.resizedPrefabs.some(p => p.guided);
    if (guided) input = {};
    else if (
      this.dungeon.mailboxHolding ||
      this.dungeon.speedTubeHolding ||
      this.dungeon.balloonHolding
    )
      input = {};
    else if (this.trackRun?.awaitingRespawn || this.sinking) input = {};
    this.previousPosition.copy(this.body.translation());
    this.previousRotation.copy(this.body.rotation());
    this.inFlames = false;
    const inked = !!this.journey.ink?.stained;
    const throttle = Math.max(-1, Math.min(1, input.throttle ?? 0)),
      brake = Math.max(0, Math.min(1, input.brake ?? 0)),
      flapButton = Math.max(0, Math.min(1, input.handbrake ?? 0)),
      handbrake = this.trackRun?.wings && this.trackRun.status === "running" ? 0 : flapButton,
      steer = inked ? Math.max(-1, Math.min(1, (input.steer ?? 0)*0.5 + Math.sin(this.time*12)*0.84 + Math.cos(this.time*21)*0.35))
        : this.time < this.stormSteeringUntil
        ? Math.sin(13*(this.stormSteeringUntil-this.time)) > -0.18 ? 1 : -1
        : Math.max(-1, Math.min(1, input.steer ?? 0)) * (this.confused ? -1 : 1);
    const flow = !this.sinking && this.slide.flowAt(this.body.translation());
    const strafeMode = this.courseTrack?.controls === "strafe" && !!flow;
    const speed = this.body.linvel();
    const forward = new Vector3(0, 0, 1).applyQuaternion(
      new Quaternion().copy(this.body.rotation()),
    );
    const deck=this.journey.groundSpeed(this);
    const longitudinal = forward.dot(speed)-forward.dot(deck);
    const officialRouteX = ROUTES.find((r) => r.id === this.stage)?.x;
    const customLoop = this.courseTrack?.custom?.prefabs.find(
      (p) => p.kind === "loop",
    );
    const routeX = customLoop?.x ?? officialRouteX;
    const loopZ = customLoop?.z ?? LOOP.z;
    const position = this.body.translation();
    // Loop assist runs in the loop's yawed frame (lateral x, along-entry z).
    const loopFrame = yawOffset(
      position.x - (routeX ?? position.x),
      position.z - loopZ,
      -(customLoop?.yaw ?? 0),
    );
    const onApproach =
      routeX !== undefined && Math.abs(loopFrame.x) < 6;
    const loopSuspension =
      routeX !== undefined && loopFrame.z > -LOOP.radius - 5;
    this.body.setAngularDamping(strafeMode ? 8 : loopSuspension ? 0.25 : 1.2);
    for (let i = 0; i < 4; i++) {
      if (this.parts.get(this.partDefs[i + 2].id)!.body) continue;
      this.vehicle.setWheelMaxSuspensionForce(
        i,
        loopSuspension ? 500000 : 80000,
      );
      this.vehicle.setWheelSuspensionStiffness(i, loopSuspension ? 120 : 35);
    }
    if (
      onApproach &&
      position.y < 4 &&
      position.y > 0 &&
      loopFrame.z >= LOOP.boostStart - LOOP.z &&
      loopFrame.z <= LOOP.boostEnd - LOOP.z &&
      this.wheelPositions().filter((_, i) => this.vehicle.wheelIsInContact(i))
        .length >= 2 &&
      this.parts.get("chassis-front")!.health > 0 &&
      this.parts.get("chassis-rear")!.health > 0
    ) {
      const delta = Math.min(
        25 * this.tuning.boostPower * DT,
        Math.max(0, 75 * this.effectiveTopSpeed - longitudinal),
      );
      this.body.applyImpulse(
        forward.clone().multiplyScalar(delta * this.body.mass()),
        true,
      );
      this.boostTicks++;
    }
    for (const p of this.courseTrack?.custom?.prefabs ?? []) {
      if (p.kind !== "boost-pad") continue;
      if (
        onBoostPad(position, p) &&
        this.wheelPositions().filter((_, i) => this.vehicle.wheelIsInContact(i))
          .length >= 2 &&
        this.parts.get("chassis-front")!.health > 0 &&
        this.parts.get("chassis-rear")!.health > 0
      ) {
        const padDelta = Math.min(
          25 * this.tuning.boostPower * DT,
          Math.max(0, 75 * this.effectiveTopSpeed - longitudinal),
        );
        this.body.applyImpulse(
          forward.clone().multiplyScalar(padDelta * this.body.mass()),
          true,
        );
        this.boostTicks++;
      }
    }
    const dragonIntensity =
      officialRouteX === undefined
        ? 0
        : dragonExposure(this.time, position.x - officialRouteX);
    if (
      onApproach &&
      dragonIntensity > 0 &&
      position.y < 5 &&
      LOOP.dragonZ.some((z) => Math.abs(position.z - z) < 3)
    )
      this.burnDragonFire(dragonIntensity);
    const customs = this.courseTrack?.custom;
    if (customs)
      for (const p of customs.prefabs) {
        if (p.kind !== "dragon" || !allowsDamage(p,position)) continue;
        const aim = dragonAim(p.yaw ?? 0);
        const jet = dragonExposureAt(
          this.time,
          p.resizeScale ? new PrefabSpace(p).toLocal(position) : position,
          { x: p.x + aim.mx, y: (p.y ?? 0) + aim.my, z: p.z + aim.mz },
          { x: aim.dx, z: aim.dz },
        );
        if (jet > 0) this.burnDragonFire(jet);
      }
    const onLoop =
      routeX !== undefined &&
      Math.abs(loopFrame.x - 6) < 14 &&
      position.y > 3 &&
      Math.abs(loopFrame.z) < LOOP.radius + 5;
    if (
      onLoop &&
      position.y > LOOP.radius * 1.8 &&
      this.wheelPositions().filter((_, i) => this.vehicle.wheelIsInContact(i))
        .length >= 2 &&
      new Vector3(0, 1, 0).applyQuaternion(
        new Quaternion().copy(this.body.rotation()),
      ).y < -0.7
    )
      this.loopApex = true;
    if (
      this.loopApex && !this.loopRide &&
      position.y < 3 &&
      longitudinal > 0 &&
      loopFrame.z > -8 &&
      this.wheelPositions().filter((_, i) => this.vehicle.wheelIsInContact(i))
        .length >= 2
    )
      this.loopCompleted = true;
    const attachedWheels = this.wheelPositions().map(
      (_, i) => !this.parts.get(this.partDefs[i + 2].id)!.body,
    );
    const contactCount = attachedWheels.filter(
      (attached, i) => attached && this.vehicle.wheelIsInContact(i),
    ).length;
    const grounded = contactCount > 0;
    if (this.courseTrack?.id === "sky-slide")
      this.body.setLinearDamping(this.bounced && !grounded ? 0 : 0.08);
    // Dream wings: midair throttle and orientation while airborne. Gravity
    // fades with speed and returns in full on landing; a finished run
    // grounds the wings even if the wreck keeps falling.
    const flightMph = Math.hypot(speed.x, speed.y, speed.z) * 3.6;
    const wingsLive =
      !!this.trackRun?.wings && this.trackRun.status === "running";
    if (wingsLive && flapButton > 0 && !this.flapHeld) {
      this.body.applyImpulse(new Vector3(0, 12 * this.tuning.flightJumpStrength * this.body.mass(), 0), true);
      this.flapAt = this.time;
    }
    this.flapHeld = flapButton > 0;
    const flying = wingsLive && !grounded;
    this.flying = flying;
    this.body.setGravityScale(
      !wingsLive || grounded
        ? 1
        : flightMph < WINGS_FULL_GRAVITY_MPH
          ? WINGS_SLOW_GRAVITY_SCALE
          : 0,
      true,
    );
    if (flying) {
      // Lift settles after a flap, even at weightless cruising speed.
      this.body.applyImpulse(new Vector3(0, -this.body.linvel().y * 0.8 * this.body.mass() * DT, 0), true);
      // Horizontal drag lets the player coast down toward a landing.
      const hv = Math.hypot(speed.x, speed.z);
      if (hv > 1e-3) {
        this.body.applyImpulse(
          new Vector3(-speed.x / hv, 0, -speed.z / hv).multiplyScalar(
            FLIGHT_DRAG * hv * this.body.mass() * DT,
          ),
          true,
        );
      }
      if (throttle !== 0) {
        const taper = Math.max(
          0,
          1 -
            Math.max(0, longitudinal) /
              (30 * this.effectiveTopSpeed),
        );
        this.body.applyImpulse(
          forward
            .clone()
            .multiplyScalar(
              throttle *
                (this.tuning.acceleration - 1) * driveBoost *
                12 *
                taper *
                this.body.mass() *
                DT,
            ),
          true,
        );
      }
      const airYaw = Math.max(-1, Math.min(1, input.airYaw ?? 0)) * this.tuning.flightLookPower + steer * this.tuning.flightSteerPower;
      const airPitch = Math.max(-1, Math.min(1, input.airPitch ?? 0)) * this.tuning.flightLookPower;
      const quat = new Quaternion().copy(this.body.rotation());
      const bodyUp = new Vector3(0, 1, 0).applyQuaternion(quat);
      // Bank isolated from pitch: the lean's forward component only.
      const lean = new Vector3()
        .crossVectors(bodyUp, new Vector3(0, 1, 0))
        .dot(forward);
      const up = new Vector3(0, 1, 0);
      const right = new Vector3(1, 0, 0).applyQuaternion(quat);
      const spin = new Vector3()
        .addScaledVector(up, airYaw * FLIGHT_YAW_RATE + (input.airYawDelta ?? 0) * this.tuning.flightLookPower / DT)
        .addScaledVector(right, -airPitch * FLIGHT_PITCH_RATE - (input.airPitchDelta ?? 0) * this.tuning.flightLookPower / DT)
        .addScaledVector(forward, lean * FLIGHT_ROLL_GAIN);
      // Ease in/out so keyboard and analog steering share the same smooth response.
      const angular = new Vector3().copy(this.body.angvel()).lerp(spin, 1 - Math.exp(-12 * DT));
      this.body.setAngvel(angular, true);
      // Turn the horizontal flight path too, rather than merely rotating the model.
      const velocity = new Vector3().copy(this.body.linvel());
      velocity.applyAxisAngle(up, angular.y * DT);
      this.body.setLinvel(velocity, true);
    }
    const driveShare = attachedWheels.filter(Boolean).length / 4;
    const braking =
      Math.max(brake, handbrake * this.tuning.handbrakePower) *
      this.tuning.brakePower;
    if (
      grounded &&
      handbrake === 0 &&
      this.parts.get("chassis-rear")!.health > 0 &&
      this.parts.get("chassis-front")!.health > 0
    ) {
      const taper = Math.max(
        0,
        1 -
          Math.max(0, longitudinal * Math.sign(throttle)) /
            ((throttle < 0 ? 8 : 25) *
              this.effectiveTopSpeed *
              (this.activeComic.effect === "nitro" ? 2 : 1)),
      );
      // Extra arcade motor force acts through the center of mass to avoid a
      // tuning slider turning increased acceleration into an instant wheelie.
      this.body.applyImpulse(
        forward
          .clone()
          .multiplyScalar(
            throttle *
              driveShare *
              (this.tuning.acceleration - 1) * driveBoost *
              12 *
              taper *
              this.body.mass() *
              DT,
          ),
        true,
      );
    }
    const effectiveSteer = strafeMode ? 0 : steer;
    const steeringDelta =
      (effectiveSteer * this.tuning.maxSteeringAngle * Math.PI) / 180 -
      this.steeringAngle;
    this.steeringAngle +=
      Math.sign(steeringDelta) *
      Math.min(Math.abs(steeringDelta), 0.9 * this.tuning.steeringRate * DT);
    // Match the actual chassis turn to the grounded front tire angle. Rapier's
    // limited lateral grip alone understeers against the powerful arcade motor.
    const frontGrip =
      [0, 1].filter(
        (i) =>
          !this.parts.get(this.partDefs[i + 2].id)!.body &&
          this.vehicle.wheelIsInContact(i),
      ).length / 2;
    const gripScale = this.weather.rain ? RAIN_GRIP_SCALE : 1;
    if (this.wetWheelsApplied !== this.weather.rain) {
      this.wetWheelsApplied = this.weather.rain;
      this.wheelPositions().forEach((_, i) =>
        this.vehicle.setWheelSideFrictionStiffness(i, 1.1 * gripScale),
      );
    }
    const localUp = new Vector3(0, 1, 0).applyQuaternion(
      new Quaternion().copy(this.body.rotation()),
    );
    if (frontGrip > 0 && localUp.y > 0.7 && !onLoop && !strafeMode && !this.fairgroundSlipping) {
      const yaw = new Vector3().copy(this.body.angvel()).dot(localUp);
      const targetYaw =
        (longitudinal *
          Math.sin(this.steeringAngle) *
          this.tuning.turningPower) /
        3.3 + (this.fairgroundRiding ? CAROUSEL_OMEGA * this.tuning.carouselSpeed : 0);
      const delta = (targetYaw - yaw) * Math.min(1, 18 * DT) * frontGrip * gripScale;
      this.body.applyTorqueImpulse(
        localUp.clone().multiplyScalar(delta * this.body.principalInertia().y),
        true,
      );
      const lateral = new Vector3(1, 0, 0).applyQuaternion(
        new Quaternion().copy(this.body.rotation()),
      );
      lateral.y = 0;
      lateral.normalize();
      const slip = lateral.dot(new Vector3().copy(this.body.linvel()).sub(this.fairgroundDeckVelocity()).sub(deck));
      this.body.applyImpulse(
        lateral.multiplyScalar(
          -slip * this.body.mass() * Math.min(1, 6 * DT) * frontGrip * gripScale,
        ),
        true,
      );
    }
    if (flow) this.slide.applyFlow(flow);
    if (strafeMode) {
      this.slide.applyStrafe(steer);
      const targetYaw = flow
        ? Math.atan2(flow.dirx, flow.dirz)
        : (this.courseTrack?.spawn.yaw ?? 0);
      const currentYaw = Math.atan2(forward.x, forward.z);
      const yawErr = Math.atan2(
        Math.sin(targetYaw - currentYaw),
        Math.cos(targetYaw - currentYaw),
      );
      const yawRate = new Vector3()
        .copy(this.body.angvel())
        .dot(new Vector3(0, 1, 0));
      const hold = (yawErr * 6 - yawRate) * Math.min(1, 10 * DT);
      this.body.applyTorqueImpulse(
        new Vector3(0, hold * this.body.principalInertia().y, 0),
        true,
      );
    }
    // Rolling resistance only acts while grounded and coasting, never in flight.
    if (throttle === 0 && brake === 0 && handbrake === 0 && grounded && !flow && !this.fairgroundRiding && !this.fairgroundSlipping) {
      const delta = Math.min(
        Math.abs(longitudinal),
        1.8 * this.tuning.friction * DT,
      );
      this.body.applyImpulse(
        forward
          .clone()
          .multiplyScalar(-Math.sign(longitudinal) * delta * this.body.mass()),
        true,
      );
    }
    // Rapier wheel brakes take an impulse per tick. Multiplying that impulse
    // at ground level makes the tall truck somersault. Keep the progressive
    // four-wheel service brake and apply additional tuned deceleration at COM.
    // Clamp to current speed so even maximum handbrake cannot reverse motion.
    if (grounded && braking > 0) {
      const horizontal = new Vector3(speed.x-deck.x, 0, speed.z-deck.z);
      const magnitude = horizontal.length();
      const extraDeceleration = Math.min(60, Math.max(0, braking - 1) * 4);
      if (magnitude > 0)
        this.body.applyImpulse(
          horizontal.multiplyScalar(
            (-Math.min(magnitude, (extraDeceleration * DT * contactCount) / 4) *
              this.body.mass()) /
              magnitude,
          ),
          true,
        );
      // Brake-only pitch/roll damping preserves steering, airborne tumbles,
      // hammer launches, and intentional inverted driving on the loop.
      if (contactCount >= 2 && localUp.y > 0.7 && !onLoop) {
        const rotation = new Quaternion().copy(this.body.rotation());
        const omega = new Vector3()
          .copy(this.body.angvel())
          .applyQuaternion(rotation.clone().invert());
        const correction = localUp
          .clone()
          .cross(new Vector3(0, 1, 0))
          .applyQuaternion(rotation.clone().invert());
        const inertia = this.body.principalInertia();
        this.body.applyTorqueImpulse(
          new Vector3(
            (correction.x * 10 - omega.x * 8) * inertia.x * DT,
            0,
            (correction.z * 10 - omega.z * 8) * inertia.z * DT,
          ).applyQuaternion(rotation),
          true,
        );
      }
    }
    // Equal motor force at all four wheels: both axles drive in either direction.
    // Detached wheels receive neither drive nor brake impulses.
    for (let i = 0; i < 4; i++) {
      const attached = attachedWheels[i];
      const powered =
        this.parts.get("chassis-rear")!.health > 0 &&
        this.parts.get("chassis-front")!.health > 0;
      this.vehicle.setWheelEngineForce(
        i,
        attached && powered && handbrake === 0
          ? throttle *
              (throttle < 0 ? 6500 : 11000) * driveBoost *
              Math.max(
                0,
                1 -
                  Math.max(0, longitudinal * Math.sign(throttle)) /
                    ((throttle < 0 ? 8 : 25) *
                      this.effectiveTopSpeed *
                      (this.activeComic.effect === "nitro" ? 2 : 1)),
              )
          : 0,
      );
      this.vehicle.setWheelBrake(i, attached ? Math.min(1, braking) * 30 : 0);
      // Under throttle, lateral slip leaves rubber and allows a controlled power slide.
      this.vehicle.setWheelFrictionSlip(
        i,
        attached
          ? inked ? 0.48 : Math.abs(throttle) > 0.2 && Math.abs(steer) > 0.4
            ? 1.35
            : 2.5
          : 0,
      );
      this.vehicle.setWheelSteering(i, i < 2 ? this.steeringAngle : 0);
      this.vehicle.setWheelSideFrictionStiffness(i, strafeMode ? 0 : inked ? 0.25 : 1.1);
    }
    // Suspension only uses fixed surfaces. A rotating hammer must not become
    // driveable ground and inject suspension impulses into a passing tire.
    this.journey.before(this, throttle);
    if(deck.lengthSq()>.01 && brake>0){
      const v=this.body.linvel();
      // Brake in the frame of the supporting coach. Once airborne the
      // vehicle keeps its existing velocity without a second impulse.
      const blend=Math.min(1,brake*14*DT);
      this.body.setLinvel({x:v.x+(deck.x-v.x)*blend,y:v.y,z:v.z+(deck.z-v.z)*blend},true);
    }
    if (!this.sinking && !guided && this.parts.get("chassis-front")!.health > 0)
      this.vehicle.updateVehicle(
        DT,
        RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC |
          (this.carouselCount || this.journey.hasPlatforms ? 0 : RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC) |
          RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      );
    this.hammerPhase += hammerAngle(DT) * this.tuning.hammerSpeed;
    for (const [id, b] of this.hazardBodies) {
      const hazard = this.activeHazards.find((h) => h.id === id);
      const yaw = hazard?.yaw ?? 0;
      b.setNextKinematicRotation(
        new Quaternion()
          .setFromAxisAngle(new Vector3(0, 1, 0), yaw)
          .multiply(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 0, 1),
              hammerRotation(hazard ?? {}, this.hammerPhase),
            ),
          ),
      );
    }
    this.axes.update();
    this.fairground.before();
    const before = new Vector3().copy(this.body.linvel());
    for (const [id, rotor] of this.hazardBodies)
      for (let i = 0; i < rotor.numColliders(); i++) {
        const collider = rotor.collider(i);
        if (!this.hammerColliderOwners.has(collider.handle)) {
          collider.setActiveHooks(RAPIER.ActiveHooks.FILTER_CONTACT_PAIRS);
          this.hammerColliderOwners.set(collider.handle, id);
        }
      }
    this.updateLava();
    this.props.captureVelocities();
    this.looseBlocks.captureVelocities();
    this.comic.before();
    this.ghosts.update();
    this.dungeon.gauntlet.before();
    this.dungeon.before();
    for (const prefab of this.resizedPrefabs) prefab.before();
    for (const [id,platform] of this.trackRun?.tour?.platforms ?? []) {
      platform.update(position, this.world.timestep, this.trackRun?.stars.size);
      const floor = this.solidColliders.get(id);
      if (floor && floor.isEnabled() !== platform.ready) floor.setEnabled(platform.ready);
    }
    this.scenery?.before(this.body.translation(), this.trackRun!.elapsed);
    this.world.step(this.events, this.hammerHooks);
    const lethal = this.scenery?.after(this.events, this.body, this.trackRun!.elapsed);
    if (lethal && this.status === "driving" && this.trackRun?.status === "running" &&
        !this.trackRun.awaitingRespawn)
      this.applyHazardDamage(lethal, 1);
    this.comic.after();
    const screwHit = this.dungeon.after();
    this.looseBlocks.after();
    this.burningCoals.after();
    this.fragileIce.after();
    const fairgroundHit = this.fairground.after(before);
    this.ghosts.attack();
    let resizedHit = false;
    for (const prefab of this.resizedPrefabs) resizedHit = prefab.after(before) || resizedHit;
    if (this.courseTrack !== this.pianoKeyTrack) {
      this.pianoKeyTrack = this.courseTrack;
      this.pianoKeyById.clear();
      this.keyPresses.clear();
      if (this.courseTrack?.custom)
        for (const s of courseSolids(this.courseTrack))
          if (s.pianoKey !== undefined) this.pianoKeyById.set(s.id, s.pianoKey);
    }
    for (let i = 0; i < 4; i++) {
      const ground = this.vehicle.wheelGroundObject(i);
      const kind = ground && this.surfaceKinds.get(ground.handle);
      if (kind) this.visitedSurfaces.add(kind);
      const solidId = ground && this.colliderSolids.get(ground.handle);
      const pianoKey = solidId ? this.pianoKeyById.get(solidId) : undefined;
      if (pianoKey !== undefined) this.keyPresses.set(pianoKey, this.time);
    }
    this.ticks++;
    this.time = this.ticks * DT;
    const impact = before.distanceTo(this.body.linvel());
    const hammerHit = this.resolveHammerImpacts(before);
    const axeHit = this.axes.resolve(before);
    this.slide.bounce();
    this.scripts.shaft?.afterPhysics(this);
    if (!guided) {
      this.resolveLanding(before, impact);
      this.recordSkids(throttle, steer);
    }
    if (
      !guided &&
      !lethal &&
      !resizedHit &&
      !hammerHit &&
      !axeHit &&
      !screwHit &&
      !fairgroundHit &&
      impact > 10 &&
      this.time - this.lastImpact > 0.2
    ) {
      this.lastImpact = this.time;
      this.damage("bumper-front", (impact - 10) * 4, new Vector3(0, 0, 0.15));
      this.damage("hood", (impact - 10) * 2, new Vector3(0, 0.2, 0.6));
      this.damageEvents.push({
        source: "collision",
        part: "hood",
        time: this.time,
      });
    }
    if (this.stage !== "lab")
      for (const h of this.activeHazards)
        if (
          h.kind !== "hammer" &&
          h.kind !== "lava" &&
          (h.kind === "fire"
            ? flameIntensity(h, this.time) > 1e-6
            : hazardActive(h, this.time)) &&
          this.touches(h)
        ) {
          if (h.kind === "fire") this.inFlames = true;
          if (this.time - (this.cooldown.get(h.id) ?? -1) <= 0.15) continue;
          this.cooldown.set(h.id, this.time);
          const targets =
            h.kind === "spikes"
              ? ["wheel-fl", "wheel-fr", "chassis-front"]
              : ["hood", "roof", "door-left", "door-right"];
          if (h.kind === "fire") {
            const intensity = flameIntensity(h, this.time);
            for (const def of this.partDefs)
              this.fireDamage(
                def.id,
                (targets.includes(def.id) ? 18 : def.hp * 0.018) * intensity,
              );
          } else for (const part of targets) this.damage(part, 120);
          this.damageEvents.push({
            source: h.kind,
            part: targets[0],
            time: this.time,
          });
        }
    const drive = getVehicle(this.vehicleId);
    const barrelExposure = this.props.update(
      this.body,
      this.parts,
      this.wheelPositions(),
      before,
      this.time,
      drive.wheelRadius,
      drive.suspensionRest,
    );
    if (barrelExposure > 0) {
      this.inFlames = true;
      for (const part of this.partDefs)
        this.fireDamage(part.id, part.hp * 0.01 * DT * barrelExposure);
    }
    // Smolder continues after escaping the beam, without stacking extra
    // damage on top of the two-second direct exposure budget.
    this.updateSmolder();
    this.updatePoison();
    if (this.inFlames || this.smolderRemaining > 1e-9)
      this.lastSmokeAt = this.time;
    if (this.damageEvents.length > 64)
      this.damageEvents.splice(0, this.damageEvents.length - 64);
    const route = ROUTES.find((r) => r.id === this.stage),
      p = this.body.translation();
    if (route) {
      const contacts = this.wheelPositions().filter((_, i) =>
        this.vehicle.wheelIsInContact(i),
      ).length;
      if (p.z > 13 && p.z < route.gapEnd && contacts === 0)
        this.airborneTicks++;
      if (p.z > route.gapEnd + 3 && contacts >= 2 && this.airborneTicks > 20)
        this.landed = true;
      if (
        this.status === "driving" &&
        this.landed &&
        p.z >= route.finish &&
        Math.abs(p.x - route.x) < 6 &&
        contacts >= 2
      )
        this.status = "finished";
      if (this.status === "driving" && p.y < -7) this.status = "wrecked";
    }
    const destroyed = this.props.takeDestroyed();
    for (const id of destroyed) {
      const prop = this.props.props.find((p) => p.definition.id === id);
      if (prop?.definition.kind === "snowman") {
        const hits = Math.max(1, Math.round(prop.definition.scale ?? 1));
        for (let i = 0; i < hits; i++) this.breakRandomPart("snowman");
        const p = this.body.translation();
        const box = this.slide.flowAt(p);
        const side = box
          ? Math.sign((p.x - box.x) * box.dirz - (p.z - box.z) * box.dirx) || 1
          : 1;
        this.body.applyImpulse(
          {
            x:
              (box?.dirz ?? 1) *
              side *
              this.body.mass() *
              2 *
              (prop.definition.scale ?? 1),
            y: 0,
            z:
              -(box?.dirx ?? 0) *
              side *
              this.body.mass() *
              2 *
              (prop.definition.scale ?? 1),
          },
          true,
        );
      }
    }
    this.mines.step(this);
    this.journey.after(this);
    const race = this.trackRun;
    const racing = race?.status === "running" && !race.awaitingRespawn;
    if ((!race || racing) && this.status === "driving") this.updateLiquids();
    if (racing) {
      const car = this.body.translation();
      if (!this.sinking && race.tour?.theme.landscape === "ocean" && this.status === "driving") {
        // The continuous sea also runs beneath the docks. Only a submerged
        // chassis is in the water, so wheels on the deck stay dry.
        if (car.y < 0) {
          race.tour.sinking += DT;
          sinkVehicle(this, race.tour.sinking);
        } else race.tour.sinking = 0;
      }
      for (const trap of race.traps) {
        // Treat overlapping plates as one contact. Rearm when the car clears
        // the bank or the heads retract, including after a respawn.
        if (!touching(trap, car, this.time)) {
          trap.latched = false;
          continue;
        }
        if (trap.latched) continue;
        trap.latched = true;
        if (trap.launchHeights)
          this.launchVehicle(trap.launchHeights, this.integrity <= trap.damage);
        this.applyHazardDamage("floor-" + trap.style, trap.damage);
      }
    }
    if (!this.sinking && this.magicPortals && this.portals.step(this)) {
      this.activeSkids.clear();
      return;
    }
    this.trackRun?.step(
      DT,
      this.previousPosition,
      this.body.translation(),
      this.status === "wrecked" ? 0 : this.remainingHealth() / this.fullHealth,
      {
        holdFinish: !!(this.journey.chase || this.journey.hornets),
        finishRadius: this.journey.hornets ? 23 : this.journey.chase?.finishRadius,
        landed: this.landed,
        loopCompleted: this.loopCompleted,
        sinking: this.sinking > 0,
        liquidBelow: this.liquidBelowFallPlane(),
        destroyed,
        bounced: this.bounced,
      },
    );
    const run = this.trackRun;
    if (run?.tour?.tomb?.damage && run.status==="running" && !run.awaitingRespawn){
      if(run.tour.tomb.damage>=1)this.damage("chassis-front",10000);
      else if(run.tour.tomb.arrowDirection){
        this.applyHazardDamage("tomb-arrow",.5,{random:3});
        if(this.status==="driving"){
          const sign=run.tour.tomb.arrowDirection;
          const v=this.body.linvel();
          const c = Math.cos(run.tour.tomb.arrowYaw), s = Math.sin(run.tour.tomb.arrowYaw);
          const forward = (v.x*s + v.z*c)*.36;
          this.body.setLinvel({x:sign*18*c+forward*s,y:11,z:forward*c-sign*18*s},true);
          this.body.setAngvel({x:1.8*c-sign*6.8*s,y:sign*1.6,z:-sign*6.8*c-1.8*s},true);
        }
      } else this.applyHazardDamage("tomb",run.tour.tomb.damage);
      run.tour.tomb.damage=0;
    }
    if (run?.tour?.lastHit && run.status === "running" && !run.awaitingRespawn) {
      // Cosmetic panels take the blow first. No control lock during a jump.
      const part = ["bumper-front", "door-left", "door-right", "hood"].find(
        id => this.parts.get(id) && !this.parts.get(id)!.body,
      );
      const hit = run.tour.lastHit;
      if (part) this.damage(part, hit.asset === "bar" ? 6 : 20);
      const v = this.body.linvel();
      if (["mud","oil","honey","cocoa","sand"].includes(hit.asset))
        this.body.setLinvel({x:v.x*.77,y:v.y,z:v.z*.77},true);
      else if (hit.asset === "wind" || hit.asset === "vortex") {
        const gust = 2.2*hit.side;
        this.body.setLinvel({x:v.x+Math.cos(hit.pose.yaw)*gust,y:v.y,z:v.z-Math.sin(hit.pose.yaw)*gust},true);
      }
    } else if (run?.tour?.reward?.motion==="launch" && run.status==="running"){
      const v=this.body.linvel();
      this.body.setLinvel({x:v.x,y:Math.max(v.y,8),z:v.z},true);
    }
    if(run && run.gifts.count===5 && !run.gifts.awarded && this.status==="driving"){
      run.gifts.awarded=true;
      const lost=this.partDefs.find(d=>this.parts.get(d.id)?.body);
      if(lost){
        this.repairParts(lost.id);
        run.gifts.restored={part:lost.id,at:this.time};
      }
      let remaining=this.partDefs.reduce((sum,d)=>sum+d.hp,0)*0.2;
      for(const d of this.partDefs){
        const part=this.parts.get(d.id)!;
        if(part.body)continue;
        const gain=Math.min(remaining,d.hp-part.health);
        part.health+=gain;
        remaining-=gain;
        if(remaining<=0)break;
      }
    }
    if (run?.tour?.scene === "lift" && run.tour.theme.landscape === "reef" &&
        run.status === "running" && !run.awaitingRespawn) {
      const star = run.track.goldStars?.[0];
      if (star && p.y > star.y - 6 && p.y < star.y - 1 &&
          Math.hypot(p.x - star.x, p.z - star.z) < 5.25) {
        const v = this.body.linvel();
        if (v.y < 5) this.body.setLinvel({x:v.x, y:Math.min(5, v.y + 30 * DT), z:v.z}, true);
      }
    }
    if (this.trackRun?.respawnRequested) {
      this.trackRun.respawnRequested = false;
      this.respawnAtCheckpoint();
    }
  }
  run(seconds: number, input: Input = {}) {
    for (let i = 0; i < Math.round(seconds / DT); i++) this.step(input);
  }
  /** The default void cutoff must not swallow a fall toward a lower pool.
   * Cast only below that plane, so a miss beside the pool still costs a life. */
  private liquidBelowFallPlane() {
    if (!this.liquidPools.size || this.sinking || this.courseTrack?.custom?.fallY !== undefined) return false;
    const p = this.body.translation();
    if (p.y >= DEFAULT_FALL_Y) return false;
    const ray = new RAPIER.Ray(p, { x: 0, y: -1, z: 0 });
    for (const pool of this.liquidPools.keys())
      if (pool.isEnabled() && pool.castRay(ray, 1e5, true) >= 0) return true;
    return false;
  }
  private updateLiquids() {
    if (!this.sinking) {
      if (!this.liquidPools.size) return;
      const car = this.body, center = car.translation();
      for (const [pool, source] of this.liquidPools) {
        // Use the actual rotated/clipped sensor, including upside-down entries.
        // Suspension wheels are raycasts, so check their contact patches too.
        if (!pool.isEnabled()) continue;
        let wet = pool.containsPoint(center);
        if (!wet) this.world.intersectionPairsWith(pool, (other) => {
          if (other.parent()?.handle === car.handle) wet = true;
        });
        for (let i = 0; !wet && i < this.wheelPositions().length; i++) {
          if (!this.vehicle.wheelIsInContact(i)) continue;
          const p = this.vehicle.wheelContactPoint(i);
          if (p && pool.containsPoint(p)) wet = true;
        }
        if (!wet) continue;

        // Thin pools may be painted directly onto a road. Once immersed,
        // let the chassis descend through its backing and past the sensor.
        for (let i = 0; i < car.numColliders(); i++) car.collider(i).setSolverGroups(0);
        this.damageEvents.push({ source, part: "chassis-front", time: this.time });
        this.sinking = DT;
        break;
      }
      if (!this.sinking) return;
    } else this.sinking += DT;
    sinkVehicle(this, this.sinking);
  }
  private updateLava() {
    if (!this.lavaPools.length) return;
    for (const def of this.partDefs) {
      const state = this.parts.get(def.id)!;
      if (!state.lava) {
        const q = new Quaternion().copy((state.body ?? this.body).rotation());
        const position = state.body
          ? new Vector3().copy(state.body.translation())
          : new Vector3(...def.pos)
              .applyQuaternion(q)
              .add(this.body.translation());
        // Project the complete, potentially asymmetric part bounds onto world Y.
        const bounds = this.partBounds.get(def.id)!;
        let minY = 0,
          maxY = 0;
        for (let axis = 0; axis < 3; axis++) {
          const y = new Vector3().setComponent(axis, 1).applyQuaternion(q).y;
          minY +=
            y *
            (y >= 0
              ? bounds.min.getComponent(axis)
              : bounds.max.getComponent(axis));
          maxY +=
            y *
            (y >= 0
              ? bounds.max.getComponent(axis)
              : bounds.min.getComponent(axis));
        }
        const pool = this.lavaPools.find(
          (p) =>
            solidContainsXZ(p, position) &&
            position.y + minY <= p.y + p.h / 2 &&
            position.y + maxY >= p.y - p.h / 2,
        );
        if (!pool) continue;
        // First contact destroys/detaches the part. It retains its actual entry
        // orientation, then viscous lava arrests its fall instead of bouncing it.
        this.damage(def.id, 10000);
        const body = state.body!;
        body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        for (let i = 0; i < body.numColliders(); i++)
          body.collider(i).setSensor(true);
        state.lava = {
          entered: this.time,
          progress: 0,
          surface: pool.y + pool.h / 2,
          startY: position.y,
          endY: pool.y + pool.h / 2 - maxY - 0.08,
          scorch: 0,
        };
        this.damageEvents.push({
          source: pool.kind,
          part: def.id,
          time: this.time,
        });
      }
      const lava = state.lava;
      lava.progress = Math.min(1, (this.time + DT - lava.entered) / 2);
      lava.scorch = Math.min(1, lava.progress * 1.4);
      const position = state.body!.translation();
      state.body!.setNextKinematicTranslation({
        x: position.x,
        z: position.z,
        y: lava.startY + (lava.endY - lava.startY) * lava.progress,
      });
    }
  }
  private recordSkids(throttle: number, steer: number) {
    const q = new Quaternion().copy(this.body.rotation());
    for (let i = 0; i < 4; i++) {
      const point = this.vehicle.wheelContactPoint(i);
      const ground = this.vehicle.wheelGroundObject(i);
      const velocity = point
        ? this.body.velocityAtPoint(point)
        : this.body.linvel();
      const lateral = new Vector3(1, 0, 0).applyQuaternion(q).dot(velocity);
      const slipping =
        (this.fairgroundSlipping || (Math.abs(throttle) > 0.2 &&
        Math.abs(steer) > 0.4 && Math.abs(lateral) > 0.4)) &&
        Math.hypot(velocity.x, velocity.z) > 2 &&
        !this.parts.get(this.partDefs[i + 2].id)!.body &&
        this.vehicle.wheelIsInContact(i) &&
        point &&
        ground &&
        (this.vehicle.wheelContactNormal(i)?.y ?? 0) > 0.5;
      if (!slipping) {
        this.activeSkids.delete(i);
        continue;
      }
      let index = this.activeSkids.get(i);
      if (index === undefined) {
        index = this.skidStrokes.length;
        this.activeSkids.set(i, index);
        this.skidStrokes.push({ wheel: i, points: [], ...(this.vehicleId==="brimstone" && {heat:[]}), ...(this.vehicleId==="bookworm" && {heat:[],ink:true}) });
      }
      const points = this.skidStrokes[index].points;
      const p = new Vector3().copy(point).add(new Vector3(0, 0.025, 0));
      if (!points.length || points[points.length - 1].distanceTo(p) > 0.16) {
        points.push(p);
        this.skidStrokes[index].heat?.push(this.time);
      }
    }
  }
  private resolveLanding(incoming: Vector3, impact: number) {
    if (
      incoming.y > -2 ||
      impact < 2 ||
      this.time - (this.cooldown.get("landing") ?? -1) < 0.8
    )
      return;
    const q = new Quaternion().copy(this.body.rotation());
    const up = new Vector3(0, 1, 0).applyQuaternion(q);
    const left = new Vector3(1, 0, 0).applyQuaternion(q);
    const forward = new Vector3(0, 0, 1).applyQuaternion(q);
    const contacts = this.wheelPositions().filter((_, i) =>
      this.vehicle.wheelIsInContact(i),
    ).length;
    if (
      up.y > -0.45 &&
      Math.abs(left.y) < 0.55 &&
      Math.abs(forward.y) < 0.55 &&
      contacts > 0
    )
      return;
    let contact = false;
    for (const part of this.parts.values())
      if (part.collider) {
        this.world.contactPairsWith(part.collider, (other) => {
          if (other.parent() && !other.parent()!.isFixed()) return;
          this.world.contactPair(part.collider!, other, (manifold) => {
            for (let j = 0; j < manifold.numContacts(); j++)
              if (
                manifold.contactDist(j) < 0.01 &&
                Math.abs(manifold.normal().y) > 0.4
              )
                contact = true;
          });
        });
      }
    if (!contact) return;
    this.cooldown.set("landing", this.time);
    const roof = up.y < -0.45;
    const sideLanding = !roof && Math.abs(left.y) >= 0.55;
    const side = left.y < 0 ? "left" : "right";
    const target = roof
      ? "roof"
      : sideLanding
        ? `door-${side}`
        : forward.y < -0.55
          ? "bumper-front"
          : forward.y > 0.55
            ? "bumper-rear"
            : "hood";
    const forced = [target];
    if (sideLanding && incoming.y < -7)
      forced.push(side === "left" ? "wheel-fl" : "wheel-fr");
    if (sideLanding && incoming.y < -11)
      forced.push(side === "left" ? "wheel-rl" : "wheel-rr");
    const total = this.partDefs.reduce((n, p) => n + p.hp, 0);
    let budget = total * (roof ? 0.7 : 0.25);
    for (const id of forced) {
      budget -= this.parts.get(id)!.health;
      this.damage(id, 10000);
    }
    const remaining = [...this.parts.values()].reduce(
      (n, p) => n + p.health,
      0,
    );
    const ratio = Math.min(1, Math.max(0, budget) / remaining);
    const amounts = [...this.parts].map(
      ([id, p]) => [id, p.health * ratio] as const,
    );
    for (const [id, amount] of amounts) this.damage(id, amount);
    this.damageEvents.push({
      source: roof
        ? "roof-landing"
        : sideLanding
          ? "side-landing"
          : "body-landing",
      part: target,
      time: this.time,
    });
  }
  private resolveHammerImpacts(incoming: Vector3) {
    const attached = new Map(
      [...this.parts]
        .filter(([, p]) => !!p.collider)
        .map(([id, p]) => [p.collider!.handle, id]),
    );
    const contacts = new Set<string>();
    const strikes: {
      id: string;
      part: string;
      point: Vector3;
      normal: Vector3;
      radius: Vector3;
    }[] = [];
    for (const [id, rotor] of this.hazardBodies) {
      let best: (typeof strikes)[number] | undefined;
      for (let i = 0; i < rotor.numColliders(); i++) {
        const hammer = rotor.collider(i);
        this.world.contactPairsWith(hammer, (other) => {
          const part = attached.get(other.handle);
          if (!part) return;
          this.world.contactPair(hammer, other, (manifold, flipped) => {
            for (let j = 0; j < manifold.numContacts(); j++) {
              if (manifold.contactDist(j) > 0.005) continue;
              const local = flipped
                ? manifold.localContactPoint2(j)
                : manifold.localContactPoint1(j);
              if (!local) continue;
              const point = new Vector3()
                .copy(local)
                .applyQuaternion(new Quaternion().copy(hammer.rotation()))
                .add(hammer.translation());
              const radius = point.clone().sub(rotor.translation());
              const normal = new Vector3()
                .copy(manifold.normal())
                .multiplyScalar(flipped ? -1 : 1);
              if (!best || radius.lengthSq() > best.radius.lengthSq())
                best = { id, part, point, radius, normal };
            }
          });
        });
      }
      if (best) {
        contacts.add(id);
        if (
          !this.hammerContacts.has(id) &&
          this.time - (this.cooldown.get(id) ?? -1) > 0.45
        )
          strikes.push(best);
      }
    }
    this.hammerContacts = contacts;
    for (const hit of strikes) {
      if (this.parts.get("chassis-front")!.health <= 0) continue;
      this.cooldown.set(hit.id, this.time);
      const strike = hammerStrike(hit.radius, hit.normal, incoming);
      const settings=this.courseTrack?.custom?.prefabs.find(p=>p.id===hit.id);
      // Apply before breakage so newly freed parts inherit the launch and spin.
      if(settings?.enableHitbox!==false) this.body.applyImpulseAtPoint(
        strike.deltaVelocity.clone().multiplyScalar(this.body.mass()),
        hit.point,
        true,
      );
      if(!allowsDamage(settings,this.body.translation()))continue;
      this.damage("chassis-front", 10000);
      this.damageEvents.push({
        source: "hammer",
        part: hit.part,
        time: this.time,
      });
      this.hammerImpacts.push({
        id: hit.id,
        part: hit.part,
        time: this.time,
        point: hit.point.toArray(),
        deltaVelocity: strike.deltaVelocity.toArray(),
        damage: strike.damage,
      });
      if (this.hammerImpacts.length > 16) this.hammerImpacts.shift();
    }
    return strikes.length > 0;
  }
  private touches(h: Hazard) {
    const p = new Vector3()
      .copy(this.body.translation())
      .sub(new Vector3(h.x, h.y, h.z));
    return (
      Math.abs(p.x) < 6 &&
      Math.abs(p.z) < (h.kind === "lava" ? 3 : 1.5) &&
      Math.abs(p.y) < (h.kind === "fire" ? 2.4 : 2)
    );
  }
  /** Only integrity actually removed by flames counts toward ignition and soot. */
  fireDamage(id: string, amount: number) {
    const before = this.remainingHealth();
    this.damage(id, amount);
    this.fireDamageTaken += (before - this.remainingHealth()) / this.fullHealth;
  }
  private readonly fullHealth = this.partDefs.reduce((sum, p) => sum + p.hp, 0);
  private remainingHealth() {
    return [...this.parts.values()].reduce((sum, p) => sum + p.health, 0);
  }
  get integrity() {
    return this.remainingHealth() / this.partDefs.reduce((sum, p) => sum + p.hp, 0);
  }
  launchVehicle(heights: number, lethal = false) {
    // Measure the intact vehicle from tire bottoms to roof. Keep horizontal momentum.
    const top = Math.max(...this.partDefs.map((d) => d.pos[1] + d.size[1] / 2));
    const bottom = Math.min(...this.partDefs.map((d) => d.pos[1] - d.size[1] / 2));
    const rise = (top - bottom) * heights;
    const speed = Math.sqrt(2 * Math.abs(this.world.gravity.y) * rise);
    // First-order compensation for linear damping on the intact truck.
    const y = speed + (lethal ? 0 : (2 / 3) * this.body.linearDamping() * rise);
    this.body.setLinvel({ ...this.body.linvel(), y }, true);
  }
  /** Parts shed by a machine count toward its damage budget. */
  applyHazardDamage(
    source: string,
    fraction: number,
    detach: number | "prepare" | { random: number } = 0,
  ) {
    const capacity = this.partDefs.reduce((sum, part) => sum + part.hp, 0);
    const budget = fraction * capacity;
    const target = Math.max(0, this.remainingHealth() - budget);
    if (detach) {
      const parts = [...this.parts.entries()]
        .filter(([id, part]) => !id.startsWith("chassis") && part.health > 0)
        .sort(([a, ap], [b, bp]) => Number(a.startsWith("wheel")) - Number(b.startsWith("wheel")) || ap.health - bp.health);
      if (typeof detach === "object") {
        // Each draw uses the remaining attached parts. Never spend additional
        // draws on the chassis if a previous hit stripped the car.
        const count = Math.min(parts.length, detach.random);
        for (let i = 0; i < count; i++) {
          const loose = this.breakRandomPart(source + "-part");
          if (!loose) break;
          // Separate the panel from the car immediately, even on a head-on strike.
          const outward = new Vector3().copy(loose.translation()).sub(this.body.translation());
          outward.y = Math.max(1, outward.y);
          loose.applyImpulse(outward.normalize().multiplyScalar(10 * loose.mass()), true);
          loose.setAngvel({ x: 4, y: 2, z: i % 2 ? 5 : -5 }, true);
        }
      } else if (detach === "prepare") {
        // If the next part costs more than one pulse, weaken it with this pulse.
        const next = parts[0];
        if (next && next[1].health > budget)
          this.damage(next[0], Math.min(budget, next[1].health - budget));
      } else {
        for (const [id, part] of parts.slice(0, detach)) {
          this.damage(id, part.health);
          this.damageEvents.push({ source: source + "-part", part: id, time: this.time });
        }
      }
    }
    if (target <= 0) this.damage("chassis-front", 10000);
    else {
      const health = this.remainingHealth();
      const ratio = Math.max(0, 1 - target / health);
      for (const [id, part] of this.parts) this.damage(id, part.health * ratio);
    }
    this.damageEvents.push({ source, part: "chassis-front", time: this.time });
  }
  private updateSmolder() {
    if (!this.smolderTriggered && this.fireDamageTaken > 0.5 + 1e-9) {
      this.smolderTriggered = true;
      this.smolderRemaining = 0.25;
      return;
    }
    // The beam already deals the full contact rate. Apply residual heat on exit.
    if (this.laserTick === this.ticks - 1) return;
    if (this.smolderRemaining <= 1e-9) {
      this.smolderRemaining = 0;
      return;
    }
    const fraction = Math.min(this.smolderRemaining, 0.05 * DT);
    // Distribute a fixed fraction of ORIGINAL integrity across surviving parts.
    // Five seconds consumes the one-shot budget even if the truck is already wrecked.
    const health = this.remainingHealth();
    const ratio =
      health > 0 ? Math.min(1, (fraction * this.fullHealth) / health) : 0;
    const amounts = [...this.parts].map(
      ([id, p]) => [id, p.health * ratio] as const,
    );
    for (const [id, amount] of amounts) this.damage(id, amount);
    this.smolderDamageTaken +=
      (health - this.remainingHealth()) / this.fullHealth;
    this.smolderRemaining = Math.max(0, this.smolderRemaining - fraction);
  }
  /** Mystic venom: 3s of inverted cloudy vision, 25% DoT, one lost part.
   * Touching while already poisoned extends the vision without event spam. */
  applyPoison(source: string) {
    if (this.status !== "driving") return;
    const fresh = !this.poisoned;
    this.poisonUntil = this.time + POISON.duration;
    if (fresh) {
      // The shed part counts toward the 25% budget, like smolder math.
      const before = this.remainingHealth();
      this.breakRandomPart(source);
      const shed = (before - this.remainingHealth()) / this.fullHealth;
      this.poisonRemaining = Math.max(0, POISON.fraction - shed);
      this.damageEvents.push({ source, part: "chassis-front", time: this.time });
    }
  }
  get poisoned() {
    return this.time < this.poisonUntil;
  }
  /** Alien confusion: inverted steering plus a wobble, no damage. Touching
   * while already confused extends the effect without event spam. */
  applyConfusion(source: string) {
    if (this.status !== "driving") return;
    const fresh = !this.confused;
    this.confusedUntil = this.time + CONFUSION.duration;
    if (fresh)
      this.damageEvents.push({ source, part: "chassis-front", time: this.time });
  }
  get confused() {
    return this.time < this.confusedUntil;
  }
  private updatePoison() {
    if (this.poisonRemaining <= 1e-9) {
      this.poisonRemaining = 0;
      return;
    }
    const fraction = Math.min(this.poisonRemaining, (POISON.fraction / POISON.duration) * DT);
    const health = this.remainingHealth();
    const ratio =
      health > 0 ? Math.min(1, (fraction * this.fullHealth) / health) : 0;
    const amounts = [...this.parts].map(
      ([id, p]) => [id, p.health * ratio] as const,
    );
    for (const [id, amount] of amounts) this.damage(id, amount);
    this.poisonTaken +=
      (health - this.remainingHealth()) / this.fullHealth;
    this.poisonRemaining = Math.max(0, this.poisonRemaining - fraction);
  }
  damage(id: string, amount: number, point = new Vector3(0.2, 0.2, 0.2)) {
    const state = this.parts.get(id);
    if (!state || !Number.isFinite(amount) || amount < 0)
      throw new RangeError("Invalid part or damage");
    if (state.health === 0 || amount === 0) return;
    state.health = Math.max(0, state.health - amount);
    const budget = Math.max(
      0,
      0.65 - state.dents.reduce((sum, d) => sum + d.strength, 0),
    );
    const strength = Math.min(0.5, amount / 200, budget);
    // Drain-scale hits (ghost/lava/fire per-step damage) are invisible as
    // dents; skip them so they never spam full-mesh deformation rebuilds.
    if (budget > 0 && strength >= 0.01 && state.dents.length < 8)
      state.dents.push({ point: point.clone(), strength });
    if (state.health > 0) return;
    const def = this.partDefs.find((p) => p.id === id)!;
    const q = new Quaternion().copy(this.body.rotation());
    const pos = new Vector3(...def.pos)
      .applyQuaternion(q)
      .add(this.body.translation());
    const velocity = this.body.velocityAtPoint(pos);
    if (state.collider) this.world.removeCollider(state.collider, true);
    state.collider = undefined;
    state.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(pos.x, pos.y, pos.z)
        .setRotation(q)
        .setLinvel(velocity.x, velocity.y, velocity.z)
        .setAngvel(this.body.angvel())
        .setCcdEnabled(true),
    );
    const shape = id.startsWith("wheel")
      ? RAPIER.ColliderDesc.ball(1)
      : RAPIER.ColliderDesc.cuboid(
          def.size[0] / 2,
          def.size[1] / 2,
          def.size[2] / 2,
        );
    this.world.createCollider(
      shape.setMass(def.mass).setFriction(0.7),
      state.body,
    );
    const wheel = this.partDefs.slice(2, 6).findIndex((p) => p.id === id);
    if (wheel >= 0) {
      this.vehicle.setWheelMaxSuspensionForce(wheel, 0);
      this.vehicle.setWheelSuspensionStiffness(wheel, 0);
      this.vehicle.setWheelFrictionSlip(wheel, 0);
      this.vehicle.setWheelBrake(wheel, 0);
    }
    if (id === "chassis-front") {
      for (const p of this.partDefs) if (p.id !== id) this.damage(p.id, 10000);
      this.status = "wrecked";
      // All colliders now belong to debris. Keep the empty zero-mass root out of
      // dynamic integration while the detached pieces continue to fall and sink.
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
    }
    if (id === "chassis-rear")
      for (const p of this.partDefs)
        if ("parent" in p && p.parent === id) this.damage(p.id, 10000);
  }
  /** Stock wheel tune, shared by reset and post-respawn repair. */
  private tuneWheel(i: number) {
    this.vehicle.setWheelSuspensionStiffness(i, 35);
    this.vehicle.setWheelSuspensionCompression(i, 12);
    this.vehicle.setWheelSuspensionRelaxation(i, 14);
    this.vehicle.setWheelMaxSuspensionForce(i, 80000);
    this.vehicle.setWheelMaxSuspensionTravel(i, 0.45);
    this.vehicle.setWheelFrictionSlip(i, 2.5);
    this.vehicle.setWheelSideFrictionStiffness(i, 1.1);
  }
  /** Full repair: health, dents, debris cleanup, reattached colliders, wheels. */
  private repairParts(only?:string) {
    for (const def of this.partDefs) {
      if (only && only !== def.id) continue;
      const state = this.parts.get(def.id)!;
      if (state.body) {
        for (let i = state.body.numColliders() - 1; i >= 0; i--) {
          const collider = state.body.collider(i);
          if (collider) this.world.removeCollider(collider, true);
        }
        this.world.removeRigidBody(state.body);
        state.body = undefined;
      }
      if (!def.id.startsWith("wheel") && !state.collider)
        state.collider = this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(
            def.size[0] / 2,
            def.size[1] / 2,
            def.size[2] / 2,
          )
            .setTranslation(def.pos[0], def.pos[1], def.pos[2])
            .setMass(def.mass)
            .setSolverGroups(CAR_SOLVER)
            .setFriction(0.3),
          this.body,
        );
      state.health = def.hp;
      state.dents = [];
      state.lava = undefined;
    }
    for (let i = 0; i < 4; i++)
      if (!only || this.partDefs[i+2].id===only) this.tuneWheel(i);
  }
  /** Spend a survived wreck: teleport to the last checkpoint at full integrity. */
  private respawnAtCheckpoint() {
    const run = this.trackRun;
    if (!run) return;
    const pose = respawnPose(run.track, run.checkpoint);
    this.body.setTranslation({ x: pose.x, y: pose.y, z: pose.z }, true);
    this.body.setRotation(
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), pose.yaw),
      true,
    );
    this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
    this.previousPosition.copy(this.body.translation());
    this.previousRotation.copy(this.body.rotation());
    this.status = "driving";
    if (run.tour) run.tour.sinking = 0;
    this.sinking = 0;
    this.mailboxCorrupted =
      this.mailboxCorruptionEnabled && this.mailboxDeathPending;
    this.mailboxDeathPending = false;
    this.loopRide=undefined;
    this.scripts.respawn();
    this.journey.restore(this);
    this.dungeon.resetLatchedHazards();
    this.lastRespawnAt = this.time;
    this.repairParts();
    this.inFlames = false;
    this.fireDamageTaken = 0;
    this.smolderDamageTaken = 0;
    this.smolderRemaining = 0;
    this.smolderTriggered = false;
    this.laserTick = -1;
    this.laserExposure = 0;
    this.laserPart = undefined;
    this.poisonUntil = 0;
    this.poisonRemaining = 0;
    this.poisonTaken = 0;
    this.confusedUntil = 0;
    this.stormSteeringUntil = 0;
    this.airborneTicks = 0;
    this.steeringAngle = 0;
    this.damageEvents.push({ source: "life-lost", part: "chassis-front", time: this.time });
  }
  /** Piano keys struck this run, with their latest strike times. */
  pianoPresses(): { key: number; at: number }[] {
    return [...this.keyPresses.entries()].map(([key, at]) => ({ key, at }));
  }
  snapshot(includeSkidPoints = true) {
    const p = this.body.translation(),
      v = this.body.linvel();
    return {
      comic: this.comic.snapshot(),
      dungeon: this.dungeon.snapshot(),
      looseBlocks: this.looseBlocks.snapshot(),
      burningCoals: this.burningCoals.snapshot(),
      fragileIce: this.fragileIce.snapshot(),
      pipeRide: this.guidedPipe.snapshot(),
      fairground: this.fairground.snapshot(),
      ghosts: this.ghosts.snapshot(),
      axes: this.axes.snapshot(),
      slide: this.slide.snapshot(),
      run: this.trackRun?.snapshot() ?? null,
      position: { x: p.x, y: p.y, z: p.z },
      velocity: { x: v.x, y: v.y, z: v.z },
      forward: new Vector3(0, 0, 1)
        .applyQuaternion(new Quaternion().copy(this.body.rotation()))
        .toArray(),
      wheelContacts: this.wheelPositions().filter((_, i) =>
        this.vehicle.wheelIsInContact(i),
      ).length,
      dragonFiring: dragonFlame(this.time).opacity > 0,
      fireDamageTaken: this.fireDamageTaken,
      smolderDamageTaken: this.smolderDamageTaken,
      smolderRemaining: this.smolderRemaining,
      poisonUntil: this.poisonUntil,
      poisonRemaining: this.poisonRemaining,
      poisonTaken: this.poisonTaken,
      confusedUntil: this.confusedUntil,
      inFlames: this.inFlames,
      smoking: this.smoking,
      smokeStrength: this.smokeStrength,
      scorch: this.scorch,
      speed: Math.hypot(v.x, v.z),
      signedSpeed: new Vector3(0, 0, 1)
        .applyQuaternion(new Quaternion().copy(this.body.rotation()))
        .dot(v),
      upDot: new Vector3(0, 1, 0).applyQuaternion(
        new Quaternion().copy(this.body.rotation()),
      ).y,
      time: this.time,
      vehicleId: this.vehicleId,
      tuning: { ...this.tuning },
      steeringAngle: this.steeringAngle,
      boostTicks: this.boostTicks,
      skidStrokes: (includeSkidPoints ? this.skidStrokes : []).map((s) => ({
        wheel: this.partDefs[s.wheel + 2].id,
        points: s.points.map((p) => p.toArray()),
      })),
      loopApex: this.loopApex,
      loopCompleted: this.loopCompleted,
      integrity: this.integrity,
      ticks: this.ticks,
      stage: this.stage,
      airborneTicks: this.airborneTicks,
      landed: this.landed,
      flying: this.flying,
      status: this.status,
      damageEvents: [...this.damageEvents],
      hammerImpacts: this.hammerImpacts.map((hit) => ({
        ...hit,
        point: [...hit.point],
        deltaVelocity: [...hit.deltaVelocity],
      })),
      axeImpacts: this.axes.impacts.map((hit) => ({
        ...hit,
        point: [...hit.point],
        deltaVelocity: [...hit.deltaVelocity],
      })),
      surfaces: [...this.visitedSurfaces],
      props: this.props.snapshot(this.time),
      gravity: { ...this.world.gravity },
      parts: Object.fromEntries(
        [...this.parts].map(([id, s]) => [
          id,
          {
            health: s.health,
            lava: s.lava ? { ...s.lava } : null,
            detached: !!s.body,
            dents: s.dents.length,
            position: s.body ? { ...s.body.translation() } : null,
          },
        ]),
      ),
    };
  }
  dispose() {
    this.world.free();
    this.events.free();
  }
}
