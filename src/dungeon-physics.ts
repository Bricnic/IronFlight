import { customHurtbox, touches, manifoldTouches, PASS_THROUGH_CAR } from "./contacts";
import type { CustomPrefab } from "./custom-level";
import R from "@dimforge/rapier3d-compat";
import { DT } from "./clock";
import { LIVE_GLOW_RADIUS, CONE_SCALE, canyonWorldPoint, slimeFrame, stormFrame, stormMote } from "./canyon-hazards";
import { CHOCOLATE, chocolatePose, isChocolateTrap } from "./chocolate-traps";
import { giftCrusherPose } from "./gift-crusher";
import { Euler, Quaternion, Vector3 } from "three";
import type { Simulation } from "./simulation";
import { isBayDecor, isCandyDecor, isCandyLethal, isChristmasDecor, isChristmasLethal, isClockworkDecor, isDigitalDecor, isEgyptDecor, isKitchenDecor, isCloudDecor, isDinosaur, isFarmDecor, isGauntletMachine, isInsectDecor, isMedievalDecor, isMystic, isNeonDecor, isSakuraDecor, isUnderwaterDecor, isSweetDream, isWinterDream, isSpookyDream, isToyboxDream, isStuntDream, isIndustrialDream, isOutdoorDream, isSpace, isTempleDecor, isWestDecor, isWestHazard, type DinosaurKind } from "./custom-level";
import { GauntletPhysics } from "./gauntlet-physics";
import { SCREW_FIELD_SIZE } from "./gauntlet-timing";
import { MUSHROOM } from "./mushroom-shape";
import {
  ANCHOR,
  nearestLiquid,
  BALLOON,
  BIRTHDAY_CANDLE,
  BIRTHDAY_CARD,
  BIRTHDAY_CAKES,
  isBirthdayCake,
  BOUNCY_CASTLE,
  birthdayCardCycle,
  birthdayCardLocal,
  birthdayCardSeed,
  birthdayCardStriking,
  birthdayCardTelegraphing,
  DINOSAUR_BITE,
  MAILBOX,
  mulberry32,
  PELICAN,
  pelicanPose,
  SHIP,
  shipSailed,
  SPEED_TUBE,
  SPIDER,
  TEETER,
  DINOSAUR_COOLDOWN,
  DINOSAUR_LUNGE,
  dinosaurPose,
  limeJawPose,
  LIME_JAW,
  dungeonHazards,
  krakenYaw,
  snapStriking,
  SNAP_CYCLE,
  DUNGEON_STRIKE,
  ROBOT_STOMP_RADIUS,
  ROBOT_STOMP_DAMAGE,
  ROBOT_LASER_RANGE,
  ROBOT_LASER_HALF_ANGLE,
  ROBOT_LASER_DPS,
  ROBOT_LASER_TICK,
  robotLaserAngle,
  robotLaserFiring,
  CAGE,
  CACTI_PATCH,
  ROAD_FLAMES,
  ROCKER,
  BOULDER,
  BAT,
  CATERPILLAR,
  MOTH,
  wanderDestination,
  CANDY_ARCH,
  CANDY_TRUNK,
  CANDY_CHOCOLATE,
  CANDY_STALL,
  CANDY_LAMP,
  SWEET_BUNTING,
  SWEET_BALLOON_POLE,
  SWEET_CUPCAKE,
  SWEET_GIFT,
  SWEET_HAT,
  WINTER_HOUSE,
  WINTER_CASTLE,
  WINTER_PINE,
  WINTER_BUOY,
  WINTER_TOWER,
  WINTER_SLED,
  SPOOKY_JACK,
  SPOOKY_TREE,
  SPOOKY_GARGOYLE,
  SPOOKY_FENCE,
  SPOOKY_BUNTING,
  TOY_DUCK,
  TOY_ARCH,
  TOY_DOMINO,
  TOY_DIE,
  TOY_BEAR,
  TOY_TRAIN,
  STUNT_FERRIS,
  STUNT_RING,
  STUNT_TOWER,
  STUNT_BOOTH,
  STUNT_STAR,
  IND_STACK,
  IND_PYLON,
  IND_GEAR,
  IND_SCRAP,
  IND_PIPE,
  IND_TANK,
  OUT_PINE,
  OUT_MESA,
  OUT_TRAIL,
  OUT_FALLS,
  OUT_RAFT,
  OUT_COMPASS,
  TEMPLE_PILLAR,
  TEMPLE_ARCH,
  TEMPLE_WALL,
  TEMPLE_IDOL,
  TEMPLE_VINE,
  TEMPLE_SUN,
  WEST_ARCH,
  WEST_MINE,
  WEST_TOWER,
  WEST_SALOON,
  WEST_CART,
  WEST_WINDMILL,
  TRAIN,
  BAY_PALM,
  BAY_MAST,
  BAY_CHEST,
  BAY_HULL,
  BAY_CRANE,
  BAY_SKULL,
  CANNON,
  CLOUD_RAINBOW,
  CLOUD_ROCK,
  CLOUD_KEEL,
  CLOUD_LANTERN,
  CLOUD_FLAG,
  CLOUD_PUFF,
  cloudLobes,
  glowPosition,
  STORM,
  MED_WALL,
  MED_GATE,
  MED_TOWER,
  MED_DRAW,
  MED_BANNER,
  MED_HUT,
  CATAPULT,
  NEON_PYLON,
  NEON_BILLBOARD,
  NEON_VENT,
  NEON_BRIDGE,
  NEON_SIGNAL,
  NEON_SUN,
  LASER_GRID,
  laserGridLit,
  SAKURA_POND,
  SAKURA_TREE,
  SAKURA_TORII,
  SAKURA_LANTERN,
  SAKURA_BAMBOO,
  LEAPING_KOI,
  koiLeapPose,
  HANABI,
  HANABI_BASE,
  PETAL_GUST,
  petalGustBlowing,
  FORK_POST,
  FARM_BARN,
  FARM_CORN,
  FARM_FENCE,
  FARM_TOWER,
  FARM_SCARE,
  WINDMILL,
  sweeperAngle,
  sweeperBladeDown,
  HARVESTER,
  harvesterLane,
  TRACTOR,
  tractorLane,
  CLAM_BED,
  UW_CORAL,
  UW_HULL,
  UW_BIOLUM,
  UW_COLUMN,
  UW_TUNNEL,
  EEL_ARC,
  BUBBLE_GEYSER,
  GEYSER_BASE,
  FLYTRAP_BED,
  IN_GRASS,
  IN_HONEY,
  IN_FLOWER,
  IN_TWIG,
  IN_LILY,
  FROG_GULP,
  CENTIPEDE,
  centipedeLane,
  PENDULUM_BED,
  CW_GEAR,
  CW_FRAME,
  CW_PISTON,
  CW_FACE,
  CW_PIPE,
  CLOCKHAND,
  clockhandAngle,
  clockhandBladeDown,
  SPRING_LAUNCHER,
  LAUNCHER_BASE,
  ROLLING_BED,
  KT_POT,
  KT_IRON,
  KT_MEATBALL,
  KT_CEREAL,
  KT_SPOON,
  MIXER,
  mixerAngle,
  mixerBladeDown,
  TOASTER_LAUNCHER,
  TOASTER_BASE,
  FIREWALL_GATE,
  DG_RACK,
  DG_CAPACITOR,
  DG_PYLON,
  DG_COIL,
  DG_OBELISK,
  ANTIVIRUS,
  antivirusAngle,
  antivirusBladeDown,
  GLITCH_LAUNCHER,
  GLITCH_BASE,
  SANDSTONE_CRUSHER,
  EG_COLUMN,
  EG_OBELISK,
  EG_STATUE,
  EG_PALM,
  EG_SARCOPHAGUS,
  ANUBIS,
  anubisAngle,
  anubisBladeDown,
  SCARAB_LAUNCHER,
  SCARAB_BASE,
  CANDY_PRESS,
  CHRISTMAS_ARCH,
  CHRISTMAS_TRUNK,
  CHRISTMAS_LANTERN,
  CHRISTMAS_DEER,
  CHRISTMAS_DEER_BODY,
  CHRISTMAS_PRESS,
  CLIPPER_BACK,
  WINDOW_GATE,
  SPACE_PILLAR,
  SPACE_SOLAR,
  SPACE_DISH,
  SPACE_ROCK,
  SPACE_CRATE,
  SPACE_TOWER,
  SPACE_DOME,
  ASTEROID,
  METEOR,
  ALIEN,
  UFO,
  type DungeonHazard,
} from "./dungeon-hazards";
type Mechanism = {
  h: DungeonHazard;
  settings?:CustomPrefab;
  colliders: R.Collider[];
  contacts: number;
  lastCycle: number;
  slimeContact?: number;
  krakenYaw?: number;
  bite?: { started: number; turn: number; hit: boolean };
  laser?: { debt: number; lastEvent: number };
  body?: R.RigidBody;
  tilt?: number;
  triggered?: boolean;
  aboard?: boolean;
  train?: { launchedAt?: number };
  cannon?: { next: number; balls: { body: R.RigidBody; collider: R.Collider; until: number }[] };
  storm?: { start?: number; hits: number; last: number; armed: boolean };
  hanabi?: { next: number; pending: number | null; lastBlast: number };
  eel?: { next: number; last: number };
  geyser?: { next: number; pending: number | null; lastBlast: number };
  frog?: { next: number; last: number };
  centipede?: { lastHit: number };
  spring?: { next: number; pending: number | null; lastBlast: number };
  toaster?: { next: number; pending: number | null; lastBlast: number };
  glitch?: { next: number; pending: number | null; lastBlast: number };
  scarab?: { next: number; pending: number | null; lastBlast: number };
  tractor?: { lastHit: number };
  catapult?: { next: number; last: number; stones: { body: R.RigidBody; collider: R.Collider; until: number }[] };
  pelican?: {
    spots: { x: number; z: number }[];
    index: number;
    phase: "guard" | "takeoff" | "fly" | "land";
    phaseT: number;
    flyFrom: { x: number; z: number };
    flyDist: number;
    pos: { x: number; y: number; z: number };
    yaw: number;
    bite?: { started: number; turn: number; hit: boolean };
  };
  anchor?: {
    fired: boolean;
    firedAt: number;
    hookLocal: { x: number; y: number; z: number };
    ropeLen: number;
    target: { x: number; z: number };
    dunkY: number;
    sensors: R.Collider[];
  };
  ship?: { departedAt?: number; sailed?: number };
  crushedAt?: number;
  spider?: {
    pos: { x: number; z: number };
    yaw: number;
    hunting: boolean;
  };
  tube?: { inside: boolean; cruise: number };
  mailbox?: {
    started?: number;
    exploded: boolean;
    carFrom: { x: number; y: number; z: number };
  };
  candle?: {
    debt: number;
    tipped: boolean;
    burned: number;
    broken: number;
    lastEvent: number;
  };
  balloon?: {
    hooked: boolean;
    hookLocal: { x: number; y: number; z: number };
    partId: string;
    hookY: number;
    ropeLen: number;
    popped: boolean;
    popAt: number;
  };
  card?: {
    home: { x: number; z: number };
    pos: { x: number; z: number };
    done: number;
    jumps: number;
    next?: { x: number; z: number };
    planned?: number;
    waiting?: boolean;
  };
  bouncy?: {
    bounces: number;
    lastBounce: number;
  };
  caterpillar?: {
    home: { x: number; z: number };
    pos: { x: number; z: number };
    yaw: number;
    dest: { x: number; z: number };
    trips: number;
  };
  moth?: {
    home: { x: number; z: number };
    pos: { x: number; y: number; z: number };
    yaw: number;
    dest: { x: number; z: number };
    trips: number;
    sprinkleAt: number;
    motes: { x: number; z: number; y: number }[];
    piles: { x: number; z: number; until: number }[];
  };
  bat?: {
    fled: boolean;
    fledAt: number;
    fleeYaw: number;
  };
  asteroid?: {
    center: { x: number; z: number };
    altitude: number;
    yaw: number;
    t: number;
  };
  meteor?: {
    x: number;
    z: number;
    y: number;
    live: boolean;
    respawnAt: number;
  };
  alien?: {
    home: { x: number; z: number };
    pos: { x: number; z: number };
    yaw: number;
    dest: { x: number; z: number };
    trips: number;
    phase: number;
  };
  ufo?: {
    home: { x: number; z: number };
    pos: { x: number; y: number; z: number };
    yaw: number;
    dest: { x: number; z: number };
    trips: number;
    nextZapAt: number;
    beamUntil: number;
    beamTo: { x: number; y: number; z: number };
  };
};
export class DungeonPhysics {
  mechanisms: Mechanism[] = [];
  readonly gauntlet: GauntletPhysics;
  constructor(private sim: Simulation) {
    this.gauntlet = new GauntletPhysics(sim);
    if (!sim.courseTrack) return;
    const settings = new Map(sim.courseTrack.custom?.prefabs.map(p=>[p.id,p]));
    for (const h of dungeonHazards(sim.courseTrack)) {
      this.addHazard(h);
      const m = this.mechanisms.at(-1), p=settings.get(h.id);
      if(!p || m?.h.id !== h.id) continue;
      if(p.enableHitbox===false) for(const collider of m.colliders) collider.setSolverGroups(PASS_THROUGH_CAR);
      if(p.enableHurtbox === false || customHurtbox(p)) m.settings=p;
    }
  }
  /** Live placement: add one hazard without resetting the run. */
  addHazard(h: DungeonHazard) {
    const world = this.sim.world;
    const m: Mechanism = {
      h: { ...h },
      colliders: [],
      contacts: 0,
      lastCycle: -1,
    };
    this.mechanisms.push(m);
    const yawQuat = () =>
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), h.yaw ?? 0);
    const solid = (
      w: number,
      hgt: number,
      d: number,
      lx: number,
      lz: number,
      baseY = 0,
    ) => {
      // Local furniture offset rotated by yaw, matching root.rotation.y.
      const yaw = h.yaw ?? 0;
      const c = world.createCollider(
        R.ColliderDesc.cuboid(w / 2, hgt / 2, d / 2)
          .setTranslation(
            h.x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
            (h.y ?? 0) + baseY + hgt / 2,
            h.z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
          )
          .setRotation(yawQuat())
          .setFriction(0.8),
      );
      m.colliders.push(c);
    };
    if (isChocolateTrap(h.kind)) {
      const pose = chocolatePose(h.kind, 0);
      m.colliders.push(world.createCollider(R.ColliderDesc.cuboid(
        CHOCOLATE.width / 2, CHOCOLATE.height / 2, CHOCOLATE.depth / 2,
      ).setSensor(true).setTranslation(h.x, (h.y ?? 0) + pose.y, h.z).setRotation(yawQuat())));
    } else if (h.kind === "firefly" || h.kind === "cave-fairy") {
      const pos = glowPosition(h.kind, h, 0);
      m.colliders.push(world.createCollider(
        R.ColliderDesc.ball(h.kind === "firefly" ? 0.16 : 0.42)
          .setTranslation(pos.x, pos.y, pos.z).setRotation(yawQuat()).setSensor(true),
      ));
    } else if (h.kind === "glow-mushroom") {
      const stem: number[] = [], cap: number[] = [];
      const ring = (points: number[], radius: number, y: number) => {
        for (let i = 0; i < 16; i++) {
          const angle = i * Math.PI / 8;
          points.push(radius * Math.cos(angle), y, radius * Math.sin(angle));
        }
      };
      ring(stem, MUSHROOM.stemBottomRadius, 0); ring(stem, MUSHROOM.stemTopRadius, MUSHROOM.stemHeight);
      ring(cap, MUSHROOM.gillRadius, MUSHROOM.gillY - MUSHROOM.gillHeight / 2);
      for (let i = 0; i <= 8; i++) {
        const angle = i * Math.PI / 16;
        ring(cap, MUSHROOM.capRadius * Math.sin(angle), MUSHROOM.capY + MUSHROOM.capRadius * Math.cos(angle));
      }
      for (const points of [stem, cap]) {
        const shape = R.ColliderDesc.convexHull(new Float32Array(points))!;
        m.colliders.push(world.createCollider(shape.setTranslation(h.x, h.y ?? 0, h.z).setRotation(yawQuat()).setSensor(true)));
      }
    } else if (isChristmasLethal(h.kind)) {
      // Press traps keep solid side posts; the rest drive straight through
      // like hands/scissors and kill via the shared snap-strike check.
      if (
        h.kind === "christmas-nutcracker" ||
        h.kind === "christmas-ornament-slammer" ||
        h.kind === "christmas-sleigh-crusher"
      ) {
        solid(CHRISTMAS_PRESS.postW, CHRISTMAS_PRESS.postH, CHRISTMAS_PRESS.postD, -CHRISTMAS_PRESS.postX, 0);
        solid(CHRISTMAS_PRESS.postW, CHRISTMAS_PRESS.postH, CHRISTMAS_PRESS.postD, CHRISTMAS_PRESS.postX, 0);
      }
    } else if (isCandyLethal(h.kind)) {
      // Press traps keep solid side posts; the rest drive straight through
      // like hands/scissors and kill via the shared snap-strike check.
      if (
        h.kind === "jawbreaker-crusher" ||
        h.kind === "peppermint-slammer" ||
        h.kind === "caramel-crusher"
      ) {
        solid(CANDY_PRESS.postW, CANDY_PRESS.postH, CANDY_PRESS.postD, -CANDY_PRESS.postX, 0);
        solid(CANDY_PRESS.postW, CANDY_PRESS.postH, CANDY_PRESS.postD, CANDY_PRESS.postX, 0);
      }
    } else if (h.kind === "laser-storm") {
      // Only the live segment has a hurtbox. The motes are harmless.
    } else if (h.kind === "slime-volcano") {
      m.colliders.push(world.createCollider(R.ColliderDesc.cone(3.5 * CONE_SCALE, 6.7 * CONE_SCALE)
        .setTranslation(h.x, (h.y ?? 0) + 3.5 * CONE_SCALE, h.z)
        .setRotation(yawQuat())));
    } else if (isGauntletMachine(h.kind)) {
      this.gauntlet.add(m.h);
      if (h.kind === "start-gate") {
        for (const side of [-1, 1]) {
          solid(1.65, 6.5, 1.8, side * 9.8, 0);
          solid(2.8, 0.7, 3.2, side * 9.8, 0);
        }
        solid(21.3, 1.75, 2.15, 0, 0, 5.725);
      }
      if (h.kind === "screw-field") solid(SCREW_FIELD_SIZE, 1.2, SCREW_FIELD_SIZE, 0, 0, -1.2);
      if (h.kind === "volcano")
        m.colliders.push(world.createCollider(R.ColliderDesc.cone(3.5, 6.7)
          .setTranslation(h.x, (h.y ?? 0) + 3.5, h.z)
          .setRotation(yawQuat())));
      if (h.kind === "window-gate") {
        solid(WINDOW_GATE.postW, WINDOW_GATE.postH, WINDOW_GATE.gateD, -WINDOW_GATE.postX, 0);
        solid(WINDOW_GATE.postW, WINDOW_GATE.postH, WINDOW_GATE.gateD, WINDOW_GATE.postX, 0);
        solid(WINDOW_GATE.wallW, WINDOW_GATE.wallH, WINDOW_GATE.gateD, -WINDOW_GATE.wallX, 0);
        solid(WINDOW_GATE.wallW, WINDOW_GATE.wallH, WINDOW_GATE.gateD, WINDOW_GATE.wallX, 0);
      }
    } else if (h.kind === "cage") {
      solid(CAGE.w, CAGE.h, CAGE.d, 0, 0);
    } else if (h.kind === "cacti-patch") {
      solid(CACTI_PATCH.w, CACTI_PATCH.h, CACTI_PATCH.d, 0, 0);
    } else if (h.kind === "rocker") {
      const body = world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(h.x, (h.y ?? 0) + ROCKER.pivotY, h.z)
          .setRotation(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 1, 0),
              h.yaw ?? 0,
            ),
          ),
      );
      m.body = body;
      m.tilt = ROCKER.restTilt;
      const deck = (x: number, y: number, z: number, w: number, hgt: number, d: number) => {
        m.colliders.push(
          world.createCollider(
            R.ColliderDesc.cuboid(w / 2, hgt / 2, d / 2)
              .setTranslation(x, y, z)
              .setFriction(0.9),
            body,
          ),
        );
      };
      deck(0, 0, 0, ROCKER.w, ROCKER.h, ROCKER.d);
      for (const side of [-1, 1])
        deck(side * (ROCKER.w / 2 - 0.4), 0.9, 0, 0.8, 1.2, ROCKER.d);
    } else if (h.kind === "boulder") {
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(h.x, (h.y ?? 0) + BOULDER.radius + 0.02, h.z)
          .setRotation(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 1, 0),
              h.yaw ?? 0,
            ),
          )
          .setLinearDamping(0.05)
          .setAngularDamping(0.1)
          .setCcdEnabled(true),
      );
      // Hold a boulder on its authored slope until the proximity release.
      body.sleep();
      m.body = body;
      m.triggered = false;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.ball(BOULDER.radius)
            .setMass(120)
            .setFriction(0.9)
            .setRestitution(0.1),
          body,
        ),
      );
    } else if (h.kind === "cannon") {
      solid(CANNON.baseW, CANNON.baseH, CANNON.baseD, 0, 0);
      // First shot staggered inside the opening period unless authored.
      m.cannon = { next: h.delay ?? (h.phase % CANNON.period), balls: [] };
    } else if (h.kind === "catapult") {
      solid(CATAPULT.baseW, CATAPULT.baseH, CATAPULT.baseD, 0, 0);
      // First release staggered inside the opening period unless authored.
      m.catapult = { next: h.delay ?? (h.phase % CATAPULT.period), last: -Infinity, stones: [] };
    } else if (isWestHazard(h.kind)) {
      // Kinematic consist parked off-road; before() drives it once launched.
      const yaw = h.yaw ?? 0;
      const dir = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const body = world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(
            h.x - dir.x * TRAIN.range,
            (h.y ?? 0) + TRAIN.height / 2,
            h.z - dir.z * TRAIN.range,
          )
          .setRotation(yawQuat())
          .setCcdEnabled(true),
      );
      m.body = body;
      m.train = {};
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(TRAIN.length / 2, TRAIN.height / 2, TRAIN.width / 2)
            .setFriction(0.6),
          body,
        ),
      );
    } else if (h.kind === "flagpole") {
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cylinder(15, 0.4).setTranslation(
            h.x + 1.5 * Math.sin(h.yaw ?? 0),
            (h.y ?? 0) + 15,
            h.z + 1.5 * Math.cos(h.yaw ?? 0),
          ),
        ),
      );
    } else if (h.kind === "clippers") {
      solid(CLIPPER_BACK.w, CLIPPER_BACK.h, CLIPPER_BACK.d, 0, CLIPPER_BACK.z);
    } else if (isChristmasDecor(h.kind)) {
      // Bumpable scenery only: christmas decor kinds have no strike entry, so after() never fires.
      if (h.kind === "christmas-light-arch") {
        solid(CHRISTMAS_ARCH.postW, CHRISTMAS_ARCH.postH, CHRISTMAS_ARCH.postD, -CHRISTMAS_ARCH.postX, 0);
        solid(CHRISTMAS_ARCH.postW, CHRISTMAS_ARCH.postH, CHRISTMAS_ARCH.postD, CHRISTMAS_ARCH.postX, 0);
      } else if (h.kind === "christmas-tree") {
        solid(CHRISTMAS_TRUNK.w, CHRISTMAS_TRUNK.h, CHRISTMAS_TRUNK.d, 0, 0);
      } else if (h.kind === "christmas-lantern") {
        solid(CHRISTMAS_LANTERN.w, CHRISTMAS_LANTERN.h, CHRISTMAS_LANTERN.d, 0, 0);
      } else if (h.kind === "christmas-reindeer") {
        solid(CHRISTMAS_DEER.w, CHRISTMAS_DEER.h, CHRISTMAS_DEER.d, 0, 0);
        solid(
          CHRISTMAS_DEER_BODY.w,
          CHRISTMAS_DEER_BODY.h,
          CHRISTMAS_DEER_BODY.d,
          0,
          0,
          CHRISTMAS_DEER.h,
        );
      }
    } else if (h.kind === "pelican") {
      // Three course spots, random start; explicit spots pin the rotation.
      const rng = h.seed !== undefined ? mulberry32(h.seed) : Math.random;
      const gates = this.sim.courseTrack?.checkpoints ?? [];
      let spots = h.spots ?? [];
      if (spots.length !== 3) {
        spots = Array.from({ length: 3 }, () => {
          if (!gates.length) return { x: h.x, z: h.z };
          const g = gates[Math.floor(rng() * gates.length) % gates.length];
          return { x: g.x, z: g.z };
        });
      }
      const index = Math.floor(rng() * 3) % 3;
      m.pelican = {
        spots,
        index,
        phase: "guard",
        phaseT: this.sim.time,
        flyFrom: { x: spots[index].x, z: spots[index].z },
        flyDist: 1,
        pos: { x: spots[index].x, y: h.y ?? 0, z: spots[index].z },
        yaw: h.yaw ?? 0,
      };
    } else if (h.kind === "anchor") {
      const body = world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(
          h.x,
          h.y ?? 0,
          h.z,
        ),
      );
      m.body = body;
      const yaw = h.yaw ?? 0;
      // Solid shank the truck can bump; the touch fires the hook.
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(0.5, 2, 0.5)
            .setTranslation(0, 2, 0)
            .setFriction(0.8),
          body,
        ),
      );
      const sensors: R.Collider[] = [];
      const sensor = (lx: number, y: number, lz: number, r: number) => {
        const c = world.createCollider(
          R.ColliderDesc.ball(r).setTranslation(lx, y, lz).setSensor(true),
          body,
        );
        sensors.push(c);
        m.colliders.push(c);
      };
      sensor(0, 2, 0, 2.5);
      for (const d of [3, 6, 9, 12])
        sensor(Math.sin(yaw) * d, 0.6, Math.cos(yaw) * d, 1.7);
      m.anchor = {
        fired: false,
        firedAt: 0,
        hookLocal: { x: 0, y: 0, z: 0 },
        ropeLen: 0,
        target: { x: h.x, z: h.z },
        dunkY: ANCHOR.sinkDepth,
        sensors,
      };
    } else if (h.kind === "spider") {
      // No colliders: the web is a drag zone and the spider kills by contact
      // distance, like a dinosaur bite without the lunge.
      m.spider = { pos: { x: h.x, z: h.z }, yaw: h.yaw ?? 0, hunting: false };
    } else if (h.kind === "cave-caterpillar") {
      // No colliders: the giant crawls by zone math and poisons by touch.
      const seed = birthdayCardSeed(
        this.sim.courseTrack?.custom?.name ?? this.sim.courseTrack?.id ?? "",
        h.id,
      );
      m.caterpillar = {
        home: { x: h.x, z: h.z },
        pos: { x: h.x, z: h.z },
        yaw: h.yaw ?? 0,
        dest: wanderDestination(h.x, h.z, seed, 0, CATERPILLAR.wanderRadius),
        trips: 0,
      };
    } else if (h.kind === "cave-moth") {
      // No colliders: the flyer cruises by zone math; dust and crash poison.
      const seed = birthdayCardSeed(
        this.sim.courseTrack?.custom?.name ?? this.sim.courseTrack?.id ?? "",
        h.id,
      );
      m.moth = {
        home: { x: h.x, z: h.z },
        pos: { x: h.x, y: (h.y ?? 0) + MOTH.cruiseHeight, z: h.z },
        yaw: h.yaw ?? 0,
        dest: wanderDestination(h.x, h.z, seed, 0, MOTH.wanderRadius),
        trips: 0,
        sprinkleAt: 0,
        motes: [],
        piles: [],
      };
    } else if (h.kind === "cave-bat") {
      // Perched decor: no colliders, flees on approach, never harms.
      m.bat = { fled: false, fledAt: 0, fleeYaw: h.yaw ?? 0 };
    } else if (isSpace(h.kind)) {
      // Station decor is solid scenery; hazards move by zone math below.
      if (h.kind === "station-pillar")
        solid(SPACE_PILLAR.w, SPACE_PILLAR.h, SPACE_PILLAR.d, 0, 0);
      else if (h.kind === "solar-panel")
        solid(SPACE_SOLAR.w, SPACE_SOLAR.h, SPACE_SOLAR.d, 0, 0);
      else if (h.kind === "satellite-dish")
        solid(SPACE_DISH.w, SPACE_DISH.h, SPACE_DISH.d, 0, 0);
      else if (h.kind === "moon-rock")
        solid(SPACE_ROCK.w, SPACE_ROCK.h, SPACE_ROCK.d, 0, 0);
      else if (h.kind === "space-crate")
        solid(SPACE_CRATE.w, SPACE_CRATE.h, SPACE_CRATE.d, 0, 0);
      else if (h.kind === "station-tower")
        solid(SPACE_TOWER.w, SPACE_TOWER.h, SPACE_TOWER.d, 0, 0);
      else if (h.kind === "habitat-dome")
        solid(SPACE_DOME.w, SPACE_DOME.h, SPACE_DOME.d, 0, 0);
      else if (h.kind === "asteroid") {
        const yaw = h.yaw ?? 0;
        m.asteroid = {
          center: { x: h.x, z: h.z },
          altitude: h.y ?? 8,
          yaw,
          t: 0,
        };
      } else if (h.kind === "meteor") {
        m.meteor = {
          x: h.x,
          z: h.z,
          y: (h.y ?? 0) + METEOR.spawnHeight,
          live: true,
          respawnAt: 0,
        };
      } else if (h.kind === "alien") {
        const seed = birthdayCardSeed(
          this.sim.courseTrack?.custom?.name ?? this.sim.courseTrack?.id ?? "",
          h.id,
        );
        m.alien = {
          home: { x: h.x, z: h.z },
          pos: { x: h.x, z: h.z },
          yaw: h.yaw ?? 0,
          dest: wanderDestination(h.x, h.z, seed, 0, ALIEN.wanderRadius),
          trips: 0,
          phase: 0,
        };
      } else if (h.kind === "ufo") {
        const seed = birthdayCardSeed(
          this.sim.courseTrack?.custom?.name ?? this.sim.courseTrack?.id ?? "",
          h.id,
        );
        m.ufo = {
          home: { x: h.x, z: h.z },
          pos: { x: h.x, y: (h.y ?? 0) + UFO.cruiseHeight, z: h.z },
          yaw: h.yaw ?? 0,
          dest: wanderDestination(h.x, h.z, seed, 0, UFO.wanderRadius),
          trips: 0,
          nextZapAt: UFO.laserPeriod,
          beamUntil: -1,
          beamTo: { x: 0, y: 0, z: 0 },
        };
      }
    } else if (h.kind === "speed-tube") {
      // Pure zone math: no colliders, the shell is visual only.
      m.tube = { inside: false, cruise: 0 };
    } else if (h.kind === "teeter-totter") {
      const yaw = h.yaw ?? 0;
      // Fixed, stepped rotation like the ship: raycast wheels never touch
      // kinematic decks, so the motor re-aims a fixed deck trucks can drive.
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed()
          .setTranslation(h.x, (h.y ?? 0) + TEETER.pivotY, h.z)
          .setRotation(
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
          ),
      );
      m.body = body;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(TEETER.w / 2, TEETER.h / 2, TEETER.d / 2).setFriction(0.9),
          body,
        ),
      );
    } else if (h.kind === "mailbox") {
      // Small solid body; the abduction zone around it fires first.
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed()
          .setTranslation(h.x, (h.y ?? 0) + 2, h.z)
          .setRotation(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 1, 0),
              h.yaw ?? 0,
            ),
          ),
      );
      m.body = body;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(1.5, 2, 1.5).setFriction(0.6),
          body,
        ),
      );
      m.mailbox = {
        started: undefined,
        exploded: false,
        carFrom: { x: 0, y: 0, z: 0 },
      };
    } else if (h.kind === "birthday-candle") {
      // Standing decor on a light dynamic body; the truck knocks it over.
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(h.x, (h.y ?? 0) + BIRTHDAY_CANDLE.height / 2, h.z)
          .setRotation(yawQuat())
          .setLinearDamping(0.1)
          .setAngularDamping(0.4)
          .setCcdEnabled(true),
      );
      m.body = body;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cylinder(
            BIRTHDAY_CANDLE.height / 2,
            BIRTHDAY_CANDLE.radius,
          )
            .setMass(12)
            .setFriction(0.6)
            .setRestitution(0.1),
          body,
        ),
      );
      m.candle = { debt: 0, tipped: false, burned: 0, broken: 0, lastEvent: -100 };
    } else if (h.kind === "helium-balloon") {
      // Pure zone math like the spider: the kinematic body just carries the visual.
      const body = world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(
          h.x,
          (h.y ?? 0) + BALLOON.floatHeight,
          h.z,
        ),
      );
      m.body = body;
      m.balloon = {
        hooked: false,
        hookLocal: { x: 0, y: 0, z: 0 },
        partId: "",
        hookY: 0,
        ropeLen: 0,
        popped: false,
        popAt: 0,
      };
    } else if (h.kind === "birthday-card") {
      // Fixed, not kinematic: raycast wheels never touch kinematic decks
      // (proven on the rocker), so the jumping card steps a fixed plate
      // riders can board, like the ship and the teeter-totter.
      const sc = h.scale ?? 1;
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed()
          .setTranslation(h.x, h.y ?? 0, h.z)
          .setRotation(yawQuat()),
      );
      m.body = body;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(
            (BIRTHDAY_CARD.w * sc) / 2,
            BIRTHDAY_CARD.baseH / 2,
            (BIRTHDAY_CARD.d * sc) / 2,
          )
            .setTranslation(0, BIRTHDAY_CARD.baseH / 2, 0)
            .setFriction(0.9),
          body,
        ),
      );
      m.card = {
        home: { x: h.x, z: h.z },
        pos: { x: h.x, z: h.z },
        done: -1,
        jumps: 0,
      };
    } else if (h.kind === "bouncy-castle") {
      // Sensor pad like the slide trampolines: cuboid(5, 2, 5) at +2.5,
      // stretched by scale so authors can tile a bouncy floor.
      const sc = h.scale ?? 1;
      const half = (BOUNCY_CASTLE.size * sc) / 2;
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cuboid(half, BOUNCY_CASTLE.halfH, half)
            .setTranslation(
              h.x,
              (h.y ?? 0) + BOUNCY_CASTLE.halfH + 0.5,
              h.z,
            )
            .setRotation(yawQuat())
            .setSensor(true),
        ),
      );
      m.bouncy = { bounces: 0, lastBounce: -100 };
    } else if (h.kind === "ship") {
      const yaw = h.yaw ?? 0;
      // Fixed, not kinematic: raycast wheels never touch kinematic decks
      // (proven on the rocker), so the ship steps a fixed hull and carries
      // aboard trucks explicitly in before().
      const body = world.createRigidBody(
        R.RigidBodyDesc.fixed()
          .setTranslation(h.x, h.y ?? 0, h.z)
          .setRotation(
            new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw),
          ),
      );
      m.body = body;
      const deck = (
        x: number, y: number, z: number, w: number, hgt: number, d: number, friction: number,
      ) => {
        m.colliders.push(
          world.createCollider(
            R.ColliderDesc.cuboid(w / 2, hgt / 2, d / 2)
              .setTranslation(x, y, z)
              .setFriction(friction),
            body,
          ),
        );
      };
      // Deep slab, not the plank shell: jump landings spear through thin
      // kinematic plates and wedge. Top stays exactly at deck level.
      deck(0, SHIP.deckY - 1.5, 0, SHIP.w, 3, SHIP.d, 1.2);
      // Rails port, starboard and bow; the stern stays open for the landing.
      for (const side of [-1, 1])
        deck(
          side * (SHIP.w / 2 - SHIP.railT / 2), SHIP.deckY + SHIP.railH / 2, 0,
          SHIP.railT, SHIP.railH, SHIP.d, 0.6,
        );
      deck(
        0, SHIP.deckY + SHIP.railH / 2, SHIP.d / 2 - SHIP.railT / 2,
        SHIP.w, SHIP.railH, SHIP.railT, 0.6,
      );
      // Wheelhouse and container rows: solid deck furniture.
      deck(
        SHIP.cabin.x, SHIP.deckY + SHIP.cabin.h / 2, SHIP.cabin.z,
        SHIP.cabin.w, SHIP.cabin.h, SHIP.cabin.d, 0.6,
      );
      for (const side of [-1, 1])
        deck(
          side * SHIP.cargo.x, SHIP.deckY + SHIP.cargo.h / 2, SHIP.cargo.z,
          SHIP.cargo.w, SHIP.cargo.h, SHIP.cargo.d, 0.6,
        );
      m.ship = {};
    } else if (isBirthdayCake(h.kind)) {
      // Drivable centerpiece: one static cylinder per tier, exactly matching
      // the lathe visuals, plus the cherry-stem furniture. Friction 1 like
      // the ground slabs these cakes replace.
      const spec = BIRTHDAY_CAKES[h.kind];
      let base = 0;
      for (const tier of spec.tiers) {
        m.colliders.push(
          world.createCollider(
            R.ColliderDesc.cylinder(tier.h / 2, tier.r)
              .setTranslation(h.x, (h.y ?? 0) + base + tier.h / 2, h.z)
              .setFriction(1),
          ),
        );
        base += tier.h;
      }
      m.colliders.push(
        world.createCollider(
          R.ColliderDesc.cylinder(spec.stemH / 2, spec.stemR)
            .setTranslation(h.x, (h.y ?? 0) + base + spec.stemH / 2, h.z)
            .setFriction(0.6),
        ),
      );
    } else if (isCandyDecor(h.kind)) {
      // Bumpable scenery only: candy kinds have no strike entry, so after() never fires.
      if (h.kind === "candy-cane-arch") {
        solid(CANDY_ARCH.postW, CANDY_ARCH.postH, CANDY_ARCH.postD, -CANDY_ARCH.postX, 0);
        solid(CANDY_ARCH.postW, CANDY_ARCH.postH, CANDY_ARCH.postD, CANDY_ARCH.postX, 0);
      } else if (h.kind === "gumdrop-tree") {
        solid(CANDY_TRUNK.w, CANDY_TRUNK.h, CANDY_TRUNK.d, 0, 0);
      } else if (h.kind === "chocolate-barrier") {
        solid(CANDY_CHOCOLATE.w, CANDY_CHOCOLATE.h, CANDY_CHOCOLATE.d, 0, 0);
      } else if (h.kind === "cotton-candy-stall") {
        solid(CANDY_STALL.w, CANDY_STALL.h, CANDY_STALL.d, 0, 0);
      } else if (h.kind === "gumball-lamp") {
        solid(CANDY_LAMP.w, CANDY_LAMP.h, CANDY_LAMP.d, 0, 0);
      }
    } else if (isSweetDream(h.kind)) {
      // Bumpable scenery only: sweet kinds have no strike entry, so after() never fires.
      if (h.kind === "bunting-string") {
        solid(SWEET_BUNTING.postW, SWEET_BUNTING.postH, SWEET_BUNTING.postD, -SWEET_BUNTING.postX, 0);
        solid(SWEET_BUNTING.postW, SWEET_BUNTING.postH, SWEET_BUNTING.postD, SWEET_BUNTING.postX, 0);
      } else if (h.kind === "balloon-pole") {
        solid(SWEET_BALLOON_POLE.w, SWEET_BALLOON_POLE.h, SWEET_BALLOON_POLE.d, 0, 0);
      } else if (h.kind === "cupcake") {
        solid(SWEET_CUPCAKE.w, SWEET_CUPCAKE.h, SWEET_CUPCAKE.d, 0, 0);
      } else if (h.kind === "gift-box") {
        solid(SWEET_GIFT.w, SWEET_GIFT.h, SWEET_GIFT.d, 0, 0);
      } else if (h.kind === "party-hat") {
        solid(SWEET_HAT.w, SWEET_HAT.h, SWEET_HAT.d, 0, 0);
      }
    } else if (isWinterDream(h.kind)) {
      // Bumpable scenery only: winter kinds have no strike entry, so after() never fires.
      if (h.kind === "gingerbread-house") {
        solid(WINTER_HOUSE.w, WINTER_HOUSE.h, WINTER_HOUSE.d, 0, 0);
      } else if (h.kind === "gingerbread-castle") {
        solid(WINTER_CASTLE.w, WINTER_CASTLE.h, WINTER_CASTLE.d, 0, 0);
      } else if (h.kind === "frosted-pine") {
        solid(WINTER_PINE.w, WINTER_PINE.h, WINTER_PINE.d, 0, 0);
      } else if (h.kind === "peppermint-buoy") {
        solid(WINTER_BUOY.w, WINTER_BUOY.h, WINTER_BUOY.d, 0, 0);
      } else if (h.kind === "ski-lift-tower") {
        solid(WINTER_TOWER.w, WINTER_TOWER.h, WINTER_TOWER.d, 0, 0);
      } else if (h.kind === "sled") {
        solid(WINTER_SLED.w, WINTER_SLED.h, WINTER_SLED.d, 0, 0);
      }
    } else if (isSpookyDream(h.kind)) {
      // Bumpable scenery only: spooky kinds have no strike entry, so after() never fires.
      if (h.kind === "jack-o-lantern") {
        solid(SPOOKY_JACK.w, SPOOKY_JACK.h, SPOOKY_JACK.d, 0, 0);
      } else if (h.kind === "dead-tree") {
        solid(SPOOKY_TREE.w, SPOOKY_TREE.h, SPOOKY_TREE.d, 0, 0);
      } else if (h.kind === "gargoyle") {
        solid(SPOOKY_GARGOYLE.w, SPOOKY_GARGOYLE.h, SPOOKY_GARGOYLE.d, 0, 0);
      } else if (h.kind === "iron-fence") {
        solid(SPOOKY_FENCE.postW, SPOOKY_FENCE.postH, SPOOKY_FENCE.postD, -SPOOKY_FENCE.postX, 0);
        solid(SPOOKY_FENCE.postW, SPOOKY_FENCE.postH, SPOOKY_FENCE.postD, SPOOKY_FENCE.postX, 0);
        solid(SPOOKY_FENCE.postX * 2, SPOOKY_FENCE.railH, SPOOKY_FENCE.railD, 0, 0);
      } else if (h.kind === "spooky-bunting") {
        solid(SPOOKY_BUNTING.postW, SPOOKY_BUNTING.postH, SPOOKY_BUNTING.postD, -SPOOKY_BUNTING.postX, 0);
        solid(SPOOKY_BUNTING.postW, SPOOKY_BUNTING.postH, SPOOKY_BUNTING.postD, SPOOKY_BUNTING.postX, 0);
      }
    } else if (isToyboxDream(h.kind)) {
      // Bumpable scenery only: toybox kinds have no strike entry, so after() never fires.
      if (h.kind === "rubber-duck") {
        solid(TOY_DUCK.w, TOY_DUCK.h, TOY_DUCK.d, 0, 0);
      } else if (h.kind === "brick-arch") {
        solid(TOY_ARCH.postW, TOY_ARCH.postH, TOY_ARCH.postD, -TOY_ARCH.postX, 0);
        solid(TOY_ARCH.postW, TOY_ARCH.postH, TOY_ARCH.postD, TOY_ARCH.postX, 0);
      } else if (h.kind === "domino") {
        solid(TOY_DOMINO.w, TOY_DOMINO.h, TOY_DOMINO.d, 0, 0);
      } else if (h.kind === "toy-die") {
        solid(TOY_DIE.w, TOY_DIE.h, TOY_DIE.d, 0, 0);
      } else if (h.kind === "gummy-bear") {
        solid(TOY_BEAR.w, TOY_BEAR.h, TOY_BEAR.d, 0, 0);
      } else if (h.kind === "toy-train") {
        solid(TOY_TRAIN.w, TOY_TRAIN.h, TOY_TRAIN.d, 0, 0);
      }
    } else if (isStuntDream(h.kind)) {
      // Bumpable scenery only: stunt kinds have no strike entry, so after() never fires.
      if (h.kind === "ferris-wheel") {
        solid(STUNT_FERRIS.w, STUNT_FERRIS.h, STUNT_FERRIS.d, 0, 0);
      } else if (h.kind === "ring-of-fire") {
        solid(STUNT_RING.postW, STUNT_RING.postH, STUNT_RING.postD, -STUNT_RING.postX, 0);
        solid(STUNT_RING.postW, STUNT_RING.postH, STUNT_RING.postD, STUNT_RING.postX, 0);
      } else if (h.kind === "drop-tower") {
        solid(STUNT_TOWER.w, STUNT_TOWER.h, STUNT_TOWER.d, 0, 0);
      } else if (h.kind === "ticket-booth") {
        solid(STUNT_BOOTH.w, STUNT_BOOTH.h, STUNT_BOOTH.d, 0, 0);
      } else if (h.kind === "marquee-star") {
        solid(STUNT_STAR.postW, STUNT_STAR.postH, STUNT_STAR.postD, -STUNT_STAR.postX, 0);
        solid(STUNT_STAR.postW, STUNT_STAR.postH, STUNT_STAR.postD, STUNT_STAR.postX, 0);
      }
    } else if (isIndustrialDream(h.kind)) {
      // Bumpable scenery only: industrial kinds have no strike entry, so after() never fires.
      if (h.kind === "smokestack") {
        solid(IND_STACK.w, IND_STACK.h, IND_STACK.d, 0, 0);
      } else if (h.kind === "power-pylon") {
        solid(IND_PYLON.w, IND_PYLON.h, IND_PYLON.d, 0, 0);
      } else if (h.kind === "gear-works") {
        solid(IND_GEAR.w, IND_GEAR.h, IND_GEAR.d, 0, 0);
      } else if (h.kind === "scrap-pile") {
        solid(IND_SCRAP.w, IND_SCRAP.h, IND_SCRAP.d, 0, 0);
      } else if (h.kind === "pipe-arch") {
        solid(IND_PIPE.postW, IND_PIPE.postH, IND_PIPE.postD, -IND_PIPE.postX, 0);
        solid(IND_PIPE.postW, IND_PIPE.postH, IND_PIPE.postD, IND_PIPE.postX, 0);
      } else if (h.kind === "slime-tank") {
        solid(IND_TANK.w, IND_TANK.h, IND_TANK.d, 0, 0);
      }
    } else if (isOutdoorDream(h.kind)) {
      // Bumpable scenery only: outdoor kinds have no strike entry, so after() never fires.
      if (h.kind === "pine-tree") {
        solid(OUT_PINE.w, OUT_PINE.h, OUT_PINE.d, 0, 0);
      } else if (h.kind === "mesa-rock") {
        solid(OUT_MESA.w, OUT_MESA.h, OUT_MESA.d, 0, 0);
      } else if (h.kind === "trail-arch") {
        solid(OUT_TRAIL.postW, OUT_TRAIL.postH, OUT_TRAIL.postD, -OUT_TRAIL.postX, 0);
        solid(OUT_TRAIL.postW, OUT_TRAIL.postH, OUT_TRAIL.postD, OUT_TRAIL.postX, 0);
      } else if (h.kind === "waterfall") {
        solid(OUT_FALLS.w, OUT_FALLS.h, OUT_FALLS.d, 0, 0);
      } else if (h.kind === "raft-pond") {
        solid(OUT_RAFT.w, OUT_RAFT.h, OUT_RAFT.d, 0, 0);
      } else if (h.kind === "compass-rock") {
        solid(OUT_COMPASS.w, OUT_COMPASS.h, OUT_COMPASS.d, 0, 0);
      }
    } else if (isTempleDecor(h.kind)) {
      // Bumpable scenery only: temple kinds have no strike entry, so after() never fires.
      if (h.kind === "temple-pillar") {
        solid(TEMPLE_PILLAR.w, TEMPLE_PILLAR.h, TEMPLE_PILLAR.d, 0, 0);
      } else if (h.kind === "jungle-arch") {
        solid(TEMPLE_ARCH.postW, TEMPLE_ARCH.postH, TEMPLE_ARCH.postD, -TEMPLE_ARCH.postX, 0);
        solid(TEMPLE_ARCH.postW, TEMPLE_ARCH.postH, TEMPLE_ARCH.postD, TEMPLE_ARCH.postX, 0);
      } else if (h.kind === "ruin-wall") {
        solid(TEMPLE_WALL.w, TEMPLE_WALL.h, TEMPLE_WALL.d, 0, 0);
      } else if (h.kind === "idol-head") {
        solid(TEMPLE_IDOL.w, TEMPLE_IDOL.h, TEMPLE_IDOL.d, 0, 0);
      } else if (h.kind === "vine-gate") {
        solid(TEMPLE_VINE.postW, TEMPLE_VINE.postH, TEMPLE_VINE.postD, -TEMPLE_VINE.postX, 0);
        solid(TEMPLE_VINE.postW, TEMPLE_VINE.postH, TEMPLE_VINE.postD, TEMPLE_VINE.postX, 0);
      } else if (h.kind === "sun-disc") {
        solid(TEMPLE_SUN.w, TEMPLE_SUN.h, TEMPLE_SUN.d, 0, 0);
      }
    } else if (isWestDecor(h.kind)) {
      // Bumpable scenery only: west decor kinds have no strike entry, so after() never fires.
      if (h.kind === "canyon-arch") {
        solid(WEST_ARCH.postW, WEST_ARCH.postH, WEST_ARCH.postD, -WEST_ARCH.postX, 0);
        solid(WEST_ARCH.postW, WEST_ARCH.postH, WEST_ARCH.postD, WEST_ARCH.postX, 0);
      } else if (h.kind === "mine-shaft") {
        solid(WEST_MINE.w, WEST_MINE.h, WEST_MINE.d, 0, 0);
      } else if (h.kind === "water-tower") {
        solid(WEST_TOWER.w, WEST_TOWER.h, WEST_TOWER.d, 0, 0);
      } else if (h.kind === "saloon-facade") {
        solid(WEST_SALOON.w, WEST_SALOON.h, WEST_SALOON.d, 0, 0);
      } else if (h.kind === "gold-cart") {
        solid(WEST_CART.w, WEST_CART.h, WEST_CART.d, 0, 0);
      } else if (h.kind === "windmill-pump") {
        solid(WEST_WINDMILL.w, WEST_WINDMILL.h, WEST_WINDMILL.d, 0, 0);
      }
    } else if (isBayDecor(h.kind)) {
      // Bumpable scenery only: bay decor kinds have no strike entry, so after() never fires.
      if (h.kind === "palm-tree") {
        solid(BAY_PALM.w, BAY_PALM.h, BAY_PALM.d, 0, 0);
      } else if (h.kind === "pirate-mast") {
        solid(BAY_MAST.w, BAY_MAST.h, BAY_MAST.d, 0, 0);
      } else if (h.kind === "treasure-chest") {
        solid(BAY_CHEST.w, BAY_CHEST.h, BAY_CHEST.d, 0, 0);
      } else if (h.kind === "ship-hull") {
        solid(BAY_HULL.w, BAY_HULL.h, BAY_HULL.d, 0, 0);
      } else if (h.kind === "dock-crane") {
        solid(BAY_CRANE.w, BAY_CRANE.h, BAY_CRANE.d, 0, 0);
      } else if (h.kind === "skull-rock") {
        solid(BAY_SKULL.w, BAY_SKULL.h, BAY_SKULL.d, 0, 0);
      }
    } else if (h.kind === "kraken-tentacle") {
      // Staggered tentacles can start partway through a slap.
      m.krakenYaw = krakenYaw(h, this.sim.body.translation(), this.sim.time, DT);
    } else if (h.kind === "storm-cloud") {
      // Radial strike zone only: no static collider, like the snap traps.
      m.storm = { hits: 0, last: -Infinity, armed: true };
    } else if (h.kind === "laser-grid") {
      solid(LASER_GRID.postW, LASER_GRID.postH, LASER_GRID.postD, -LASER_GRID.postX, 0);
      solid(LASER_GRID.postW, LASER_GRID.postH, LASER_GRID.postD, LASER_GRID.postX, 0);
    } else if (h.kind === "leaping-koi") {
      // Airborne arc only: no static collider, lethal on contact mid-leap.
    } else if (h.kind === "hanabi-mortar") {
      solid(HANABI_BASE.w, HANABI_BASE.h, HANABI_BASE.d, 0, 0);
      m.hanabi = { next: h.delay ?? (h.phase % HANABI.period), pending: null, lastBlast: -Infinity };
    } else if (h.kind === "torii-slammer") {
      // Snap-strike zone (DUNGEON_STRIKE): posts are solid, the beam is the strike.
      solid(SAKURA_TORII.postW, SAKURA_TORII.postH, SAKURA_TORII.postD, -SAKURA_TORII.postX, 0);
      solid(SAKURA_TORII.postW, SAKURA_TORII.postH, SAKURA_TORII.postD, SAKURA_TORII.postX, 0);
    } else if (h.kind === "petal-gust") {
      // Force zone only: no static collider.
    } else if (h.kind === "windmill-sweeper") {
      solid(WINDMILL.towerW, WINDMILL.towerH, WINDMILL.towerW, 0, 0);
    } else if (h.kind === "combine-harvester") {
      // Patrol lane only: no static collider, lethal on contact.
    } else if (h.kind === "pitchfork-slammer") {
      // Snap-strike zone (DUNGEON_STRIKE): posts are solid, the fork is the strike.
      solid(FORK_POST.w, FORK_POST.h, FORK_POST.d, -FORK_POST.x, 0);
      solid(FORK_POST.w, FORK_POST.h, FORK_POST.d, FORK_POST.x, 0);
    } else if (h.kind === "farm-tractor") {
      // Patrol lane only: code handles draft boost and contact damage.
      m.tractor = { lastHit: -Infinity };
    } else if (h.kind === "clam-snapper") {
      // Snap-strike zone (DUNGEON_STRIKE): bed rocks are solid, the shell is the strike.
      solid(CLAM_BED.w, CLAM_BED.h, CLAM_BED.d, -CLAM_BED.x, 0);
      solid(CLAM_BED.w, CLAM_BED.h, CLAM_BED.d, CLAM_BED.x, 0);
    } else if (h.kind === "eel-arc") {
      // Radial strike zone only: no static collider, like the storm cells.
      m.eel = { next: h.delay ?? (h.phase % EEL_ARC.period), last: -Infinity };
    } else if (h.kind === "bubble-geyser") {
      solid(GEYSER_BASE.w, GEYSER_BASE.h, GEYSER_BASE.d, 0, 0);
      m.geyser = { next: h.delay ?? (h.phase % BUBBLE_GEYSER.period), pending: null, lastBlast: -Infinity };
    } else if (h.kind === "flytrap-snapper") {
      // Snap-strike zone (DUNGEON_STRIKE): soil mounds are solid, the jaws are the strike.
      solid(FLYTRAP_BED.w, FLYTRAP_BED.h, FLYTRAP_BED.d, -FLYTRAP_BED.x, 0);
      solid(FLYTRAP_BED.w, FLYTRAP_BED.h, FLYTRAP_BED.d, FLYTRAP_BED.x, 0);
    } else if (h.kind === "frog-gulp") {
      // Radial strike zone only: no static collider, like the storm cells.
      m.frog = { next: h.delay ?? (h.phase % FROG_GULP.period), last: -Infinity };
    } else if (h.kind === "centipede-patrol") {
      // Patrol lane only: code handles contact damage.
      m.centipede = { lastHit: -Infinity };
    } else if (h.kind === "pendulum-swinger") {
      // Snap-strike zone (DUNGEON_STRIKE): gate posts are solid, the bob is the strike.
      solid(PENDULUM_BED.w, PENDULUM_BED.h, PENDULUM_BED.d, -PENDULUM_BED.x, 0);
      solid(PENDULUM_BED.w, PENDULUM_BED.h, PENDULUM_BED.d, PENDULUM_BED.x, 0);
    } else if (h.kind === "clockhand-sweeper") {
      solid(CLOCKHAND.towerW, CLOCKHAND.towerH, CLOCKHAND.towerW, 0, 0);
    } else if (h.kind === "spring-launcher") {
      solid(LAUNCHER_BASE.w, LAUNCHER_BASE.h, LAUNCHER_BASE.d, 0, 0);
      m.spring = { next: h.delay ?? (h.phase % SPRING_LAUNCHER.period), pending: null, lastBlast: -Infinity };
    } else if (h.kind === "rolling-pin") {
      // Snap-strike zone (DUNGEON_STRIKE): counter blocks are solid, the pin is the strike.
      solid(ROLLING_BED.w, ROLLING_BED.h, ROLLING_BED.d, -ROLLING_BED.x, 0);
      solid(ROLLING_BED.w, ROLLING_BED.h, ROLLING_BED.d, ROLLING_BED.x, 0);
    } else if (h.kind === "mixer-blade") {
      solid(MIXER.towerW, MIXER.towerH, MIXER.towerW, 0, 0);
    } else if (h.kind === "toaster-launcher") {
      solid(TOASTER_BASE.w, TOASTER_BASE.h, TOASTER_BASE.d, 0, 0);
      m.toaster = { next: h.delay ?? (h.phase % TOASTER_LAUNCHER.period), pending: null, lastBlast: -Infinity };
    } else if (h.kind === "firewall-gate") {
      // Snap-strike zone (DUNGEON_STRIKE): gate posts are solid, the firewall is the strike.
      solid(FIREWALL_GATE.w, FIREWALL_GATE.h, FIREWALL_GATE.d, -FIREWALL_GATE.x, 0);
      solid(FIREWALL_GATE.w, FIREWALL_GATE.h, FIREWALL_GATE.d, FIREWALL_GATE.x, 0);
    } else if (h.kind === "antivirus-sweeper") {
      solid(ANTIVIRUS.towerW, ANTIVIRUS.towerH, ANTIVIRUS.towerW, 0, 0);
    } else if (h.kind === "glitch-mortar") {
      solid(GLITCH_BASE.w, GLITCH_BASE.h, GLITCH_BASE.d, 0, 0);
      m.glitch = { next: h.delay ?? (h.phase % GLITCH_LAUNCHER.period), pending: null, lastBlast: -Infinity };
    } else if (h.kind === "sandstone-crusher") {
      // Snap-strike zone (DUNGEON_STRIKE): gate jambs are solid, the slab is the strike.
      solid(SANDSTONE_CRUSHER.w, SANDSTONE_CRUSHER.h, SANDSTONE_CRUSHER.d, -SANDSTONE_CRUSHER.x, 0);
      solid(SANDSTONE_CRUSHER.w, SANDSTONE_CRUSHER.h, SANDSTONE_CRUSHER.d, SANDSTONE_CRUSHER.x, 0);
    } else if (h.kind === "anubis-sweeper") {
      solid(ANUBIS.towerW, ANUBIS.towerH, ANUBIS.towerW, 0, 0);
    } else if (h.kind === "scarab-mortar") {
      solid(SCARAB_BASE.w, SCARAB_BASE.h, SCARAB_BASE.d, 0, 0);
      m.scarab = { next: h.delay ?? (h.phase % SCARAB_LAUNCHER.period), pending: null, lastBlast: -Infinity };
    } else if (isEgyptDecor(h.kind)) {
      // Bumpable scenery only: egyptian decor has no strike entry, so after() never fires.
      if (h.kind === "sandstone-column") {
        solid(EG_COLUMN.w, EG_COLUMN.h, EG_COLUMN.d, 0, 0);
      } else if (h.kind === "sun-obelisk") {
        solid(EG_OBELISK.w, EG_OBELISK.h, EG_OBELISK.d, 0, 0);
      } else if (h.kind === "pharaoh-statue") {
        solid(EG_STATUE.w, EG_STATUE.h, EG_STATUE.d, 0, 0);
      } else if (h.kind === "desert-palm") {
        solid(EG_PALM.w, EG_PALM.h, EG_PALM.d, 0, 0);
      } else if (h.kind === "sarcophagus") {
        solid(EG_SARCOPHAGUS.w, EG_SARCOPHAGUS.h, EG_SARCOPHAGUS.d, 0, 0);
      }
    } else if (isDigitalDecor(h.kind)) {
      // Bumpable scenery only: digital decor has no strike entry, so after() never fires.
      if (h.kind === "server-rack") {
        solid(DG_RACK.w, DG_RACK.h, DG_RACK.d, 0, 0);
      } else if (h.kind === "capacitor-bank") {
        solid(DG_CAPACITOR.w, DG_CAPACITOR.h, DG_CAPACITOR.d, 0, 0);
      } else if (h.kind === "chip-pylon") {
        solid(DG_PYLON.w, DG_PYLON.h, DG_PYLON.d, 0, 0);
      } else if (h.kind === "fiber-coil") {
        solid(DG_COIL.w, DG_COIL.h, DG_COIL.d, 0, 0);
      } else if (h.kind === "pixel-obelisk") {
        solid(DG_OBELISK.w, DG_OBELISK.h, DG_OBELISK.d, 0, 0);
      }
    } else if (isKitchenDecor(h.kind)) {
      // Bumpable scenery only: kitchen decor has no strike entry, so after() never fires.
      if (h.kind === "boiling-pot") {
        solid(KT_POT.w, KT_POT.h, KT_POT.d, 0, 0);
      } else if (h.kind === "waffle-iron") {
        solid(KT_IRON.w, KT_IRON.h, KT_IRON.d, 0, 0);
      } else if (h.kind === "meatball") {
        solid(KT_MEATBALL.w, KT_MEATBALL.h, KT_MEATBALL.d, 0, 0);
      } else if (h.kind === "cereal-box") {
        solid(KT_CEREAL.w, KT_CEREAL.h, KT_CEREAL.d, 0, 0);
      } else if (h.kind === "soup-spoon") {
        solid(KT_SPOON.w, KT_SPOON.h, KT_SPOON.d, 0, 0);
      }
    } else if (isClockworkDecor(h.kind)) {
      // Bumpable scenery only: clockwork decor has no strike entry, so after() never fires.
      if (h.kind === "brass-gear") {
        solid(CW_GEAR.w, CW_GEAR.h, CW_GEAR.d, 0, 0);
      } else if (h.kind === "pendulum-frame") {
        solid(CW_FRAME.w, CW_FRAME.h, CW_FRAME.d, 0, 0);
      } else if (h.kind === "piston-bank") {
        solid(CW_PISTON.w, CW_PISTON.h, CW_PISTON.d, 0, 0);
      } else if (h.kind === "clock-face") {
        solid(CW_FACE.postW, CW_FACE.postH, CW_FACE.postD, -CW_FACE.postX, 0);
        solid(CW_FACE.postW, CW_FACE.postH, CW_FACE.postD, CW_FACE.postX, 0);
      } else if (h.kind === "copper-pipe") {
        solid(CW_PIPE.w, CW_PIPE.h, CW_PIPE.d, 0, 0);
      }
    } else if (isInsectDecor(h.kind)) {
      // Bumpable scenery only: insect decor has no strike entry, so after() never fires.
      if (h.kind === "grass-blade") {
        solid(IN_GRASS.w, IN_GRASS.h, IN_GRASS.d, 0, 0);
      } else if (h.kind === "honeycomb-wall") {
        solid(IN_HONEY.w, IN_HONEY.h, IN_HONEY.d, 0, 0);
      } else if (h.kind === "flower-stalk") {
        solid(IN_FLOWER.w, IN_FLOWER.h, IN_FLOWER.d, 0, 0);
      } else if (h.kind === "twig-fence") {
        solid(IN_TWIG.w, IN_TWIG.h, IN_TWIG.d, 0, 0);
      } else if (h.kind === "lily-pad") {
        solid(IN_LILY.postW, IN_LILY.postH, IN_LILY.postD, -IN_LILY.postX, 0);
        solid(IN_LILY.postW, IN_LILY.postH, IN_LILY.postD, IN_LILY.postX, 0);
      }
    } else if (isUnderwaterDecor(h.kind)) {
      // Bumpable scenery only: underwater decor has no strike entry, so after() never fires.
      if (h.kind === "coral-formation") {
        solid(UW_CORAL.w, UW_CORAL.h, UW_CORAL.d, 0, 0);
      } else if (h.kind === "shipwreck-hull") {
        solid(UW_HULL.w, UW_HULL.h, UW_HULL.d, 0, 0);
      } else if (h.kind === "biolum-plant") {
        solid(UW_BIOLUM.w, UW_BIOLUM.h, UW_BIOLUM.d, 0, 0);
      } else if (h.kind === "sunken-column") {
        solid(UW_COLUMN.w, UW_COLUMN.h, UW_COLUMN.d, 0, 0);
      } else if (h.kind === "glass-tunnel") {
        solid(UW_TUNNEL.postW, UW_TUNNEL.postH, UW_TUNNEL.postD, -UW_TUNNEL.postX, 0);
        solid(UW_TUNNEL.postW, UW_TUNNEL.postH, UW_TUNNEL.postD, UW_TUNNEL.postX, 0);
      }
    } else if (isFarmDecor(h.kind)) {
      // Bumpable scenery only: farm decor has no strike entry, so after() never fires.
      if (h.kind === "red-barn") {
        solid(FARM_BARN.w, FARM_BARN.h, FARM_BARN.d, 0, 0);
      } else if (h.kind === "corn-row") {
        solid(FARM_CORN.w, FARM_CORN.h, FARM_CORN.d, 0, 0);
      } else if (h.kind === "farm-fence") {
        solid(FARM_FENCE.w, FARM_FENCE.h, FARM_FENCE.d, 0, 0);
      } else if (h.kind === "scarecrow") {
        solid(FARM_SCARE.w, FARM_SCARE.h, FARM_SCARE.d, 0, 0);
      } else if (h.kind === "water-tower") {
        solid(FARM_TOWER.w, FARM_TOWER.h, FARM_TOWER.d, 0, 0);
      }
    } else if (isSakuraDecor(h.kind)) {
      // Bumpable scenery only: sakura decor has no strike entry, so after() never fires.
      if (h.kind === "sakura-tree") {
        solid(SAKURA_TREE.trunkW, SAKURA_TREE.trunkH, SAKURA_TREE.trunkW, 0, 0);
      } else if (h.kind === "torii-gate") {
        solid(SAKURA_TORII.postW, SAKURA_TORII.postH, SAKURA_TORII.postD, -SAKURA_TORII.postX, 0);
        solid(SAKURA_TORII.postW, SAKURA_TORII.postH, SAKURA_TORII.postD, SAKURA_TORII.postX, 0);
      } else if (h.kind === "stone-lantern") {
        solid(SAKURA_LANTERN.w, SAKURA_LANTERN.h, SAKURA_LANTERN.d, 0, 0);
      } else if (h.kind === "koi-pond") {
        // A rounded stone rim, with open water between the banks.
        const r = SAKURA_POND.r + 0.4, count = 32;
        for (let i = 0; i < count; i++) {
          const a = (h.yaw ?? 0) + i * 2 * Math.PI / count;
          const radius = r * Math.cos(Math.PI / count);
          m.colliders.push(world.createCollider(
            R.ColliderDesc.capsule(r * Math.sin(Math.PI / count), 0.55)
              .setTranslation(h.x + Math.sin(a) * radius, (h.y ?? 0) + 0.3, h.z + Math.cos(a) * radius)
              .setRotation(new Quaternion().setFromEuler(new Euler(0, a, Math.PI / 2, "YXZ"))),
          ));
        }
      } else if (h.kind === "bamboo-cluster") {
        solid(SAKURA_BAMBOO.w, SAKURA_BAMBOO.h, SAKURA_BAMBOO.d, 0, 0);
      }
    } else if (isNeonDecor(h.kind)) {
      // Bumpable scenery only: neon kinds have no strike entry, so after() never fires.
      if (h.kind === "neon-pylon") {
        solid(NEON_PYLON.w, NEON_PYLON.h, NEON_PYLON.d, 0, 0);
      } else if (h.kind === "holo-billboard") {
        solid(NEON_BILLBOARD.w, NEON_BILLBOARD.h, NEON_BILLBOARD.d, 0, 0);
      } else if (h.kind === "rooftop-vent") {
        solid(NEON_VENT.w, NEON_VENT.h, NEON_VENT.d, 0, 0);
      } else if (h.kind === "sky-bridge") {
        solid(NEON_BRIDGE.postW, NEON_BRIDGE.postH, NEON_BRIDGE.postD, -NEON_BRIDGE.postX, 0);
        solid(NEON_BRIDGE.postW, NEON_BRIDGE.postH, NEON_BRIDGE.postD, NEON_BRIDGE.postX, 0);
      } else if (h.kind === "traffic-signal") {
        solid(NEON_SIGNAL.w, NEON_SIGNAL.h, NEON_SIGNAL.d, 0, 0);
      } else if (h.kind === "synth-sun") {
        solid(NEON_SUN.w, NEON_SUN.h, NEON_SUN.d, 0, 0);
      }
    } else if (isMedievalDecor(h.kind)) {
      // Bumpable scenery only: medieval kinds have no strike entry, so after() never fires.
      if (h.kind === "castle-wall") {
        solid(MED_WALL.w, MED_WALL.h, MED_WALL.d, 0, 0);
      } else if (h.kind === "castle-gate") {
        solid(MED_GATE.postW, MED_GATE.postH, MED_GATE.postD, -MED_GATE.postX, 0);
        solid(MED_GATE.postW, MED_GATE.postH, MED_GATE.postD, MED_GATE.postX, 0);
      } else if (h.kind === "guard-tower") {
        solid(MED_TOWER.w, MED_TOWER.h, MED_TOWER.d, 0, 0);
      } else if (h.kind === "drawbridge") {
        solid(MED_DRAW.postW, MED_DRAW.postH, MED_DRAW.postD, -MED_DRAW.postX, 0);
        solid(MED_DRAW.postW, MED_DRAW.postH, MED_DRAW.postD, MED_DRAW.postX, 0);
      } else if (h.kind === "banner-pole") {
        solid(MED_BANNER.w, MED_BANNER.h, MED_BANNER.d, 0, 0);
      } else if (h.kind === "village-hut") {
        solid(MED_HUT.w, MED_HUT.h, MED_HUT.d, 0, 0);
      }
    } else if (isCloudDecor(h.kind)) {
      if (h.kind === "cloud-puff") {
        const q = yawQuat();
        m.colliders.push(world.createCollider(R.ColliderDesc.cylinder(0.6, CLOUD_PUFF.w * 0.5)
          .setTranslation(h.x, (h.y ?? 0) + 0.6, h.z).setRotation(q).setSensor(true)));
        for (const lobe of cloudLobes) {
          const v = new Vector3(lobe.x, lobe.y, lobe.z).applyQuaternion(q);
          m.colliders.push(world.createCollider(R.ColliderDesc.ball(lobe.radius)
            .setTranslation(h.x + v.x, (h.y ?? 0) + v.y, h.z + v.z).setSensor(true)));
        }
      } else if (h.kind === "rainbow-arch") {
        solid(CLOUD_RAINBOW.postW, CLOUD_RAINBOW.postH, CLOUD_RAINBOW.postD, -CLOUD_RAINBOW.postX, 0);
        solid(CLOUD_RAINBOW.postW, CLOUD_RAINBOW.postH, CLOUD_RAINBOW.postD, CLOUD_RAINBOW.postX, 0);
      } else if (h.kind === "floating-rock") {
        solid(CLOUD_ROCK.w, CLOUD_ROCK.h, CLOUD_ROCK.d, 0, 0);
      } else if (h.kind === "island-keel") {
        solid(CLOUD_KEEL.w, CLOUD_KEEL.h, CLOUD_KEEL.d, 0, 0, -CLOUD_KEEL.h);
      } else if (h.kind === "sky-lantern") {
        solid(CLOUD_LANTERN.w, CLOUD_LANTERN.h, CLOUD_LANTERN.d, 0, 0);
      } else if (h.kind === "zephyr-flag") {
        solid(CLOUD_FLAG.w, CLOUD_FLAG.h, CLOUD_FLAG.d, 0, 0);
      }
    }
  }
  /** Pre-step kinematic updates: rockers, anchors, trains and the departing ship. */
  before() {
    const s = this.sim;
    for (const m of this.mechanisms) {
      if (m.h.kind === "firefly" || m.h.kind === "cave-fairy") {
        if (m.crushedAt === undefined)
          m.colliders[0].setTranslation(glowPosition(m.h.kind, m.h, s.time + DT));
        continue;
      }
      if (isChocolateTrap(m.h.kind)) {
        const { x, y, roll } = chocolatePose(m.h.kind, s.time + DT);
        const yaw = m.h.yaw ?? 0;
        const sensor = m.colliders[0];
        sensor.setTranslation({
          x: m.h.x + Math.cos(yaw) * x, y: (m.h.y ?? 0) + y, z: m.h.z - Math.sin(yaw) * x,
        });
        sensor.setRotation(new Quaternion().setFromEuler(new Euler(0, yaw, roll, "YXZ")));
        continue;
      }
      if (m.h.kind === "train" && m.body && m.train?.launchedAt !== undefined) {
        const yaw = m.h.yaw ?? 0;
        const dir = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const dist = Math.min(
          TRAIN.range * 2,
          (s.time - m.train.launchedAt) * TRAIN.speed,
        );
        m.body.setTranslation(
          {
            x: m.h.x - dir.x * TRAIN.range + dir.x * dist,
            y: (m.h.y ?? 0) + TRAIN.height / 2,
            z: m.h.z - dir.z * TRAIN.range + dir.z * dist,
          },
          true,
        );
      }
      if (m.h.kind === "cannon" && m.cannon) {
        this.fireCannon(m);
      }
      if (m.h.kind === "storm-cloud" && m.storm) {
        this.fireStorm(m);
      }
      if (m.h.kind === "eel-arc" && m.eel) {
        this.fireEel(m);
      }
      if (m.h.kind === "frog-gulp" && m.frog) {
        this.fireFrog(m);
      }
      if (m.h.kind === "catapult" && m.catapult) {
        this.fireCatapult(m);
      }
      if (m.h.kind === "ship" && m.body && m.ship) {
        const need =
          m.h.trigger ??
          Math.max(1, (s.courseTrack?.checkpoints.length ?? 2) - 1);
        const run = s.trackRun;
        if (
          m.ship.departedAt === undefined &&
          run &&
          run.status === "running" &&
          run.checkpoint >= need
        )
          m.ship.departedAt = s.time;
        const sailed = shipSailed(m.ship.departedAt, s.time);
        if (sailed === m.ship.sailed) continue;
        const prev = m.ship.sailed ?? 0;
        m.ship.sailed = sailed;
        const yaw = m.h.yaw ?? 0;
        const nx = m.h.x + Math.sin(yaw) * sailed;
        const nz = m.h.z + Math.cos(yaw) * sailed;
        const step = sailed - prev;
        m.body.setTranslation({ x: nx, y: m.h.y ?? 0, z: nz }, true);
        // Carry an aboard truck with the hull; fixed decks keep full traction.
        const p = s.body.translation();
        const dx = p.x - nx, dz = p.z - nz;
        const cos = Math.cos(yaw), sin = Math.sin(yaw);
        const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
        const deckTop = (m.h.y ?? 0) + SHIP.deckY;
        if (
          Math.abs(lx) < SHIP.w / 2 + 1 &&
          Math.abs(lz) < SHIP.d / 2 + 1 &&
          p.y > deckTop - 1.5 &&
          p.y < deckTop + 4
        )
          s.body.setTranslation(
            { x: p.x + Math.sin(yaw) * step, y: p.y, z: p.z + Math.cos(yaw) * step },
            true,
          );
        continue;
      }
      if (m.h.kind === "anchor" && m.body && m.anchor?.fired) {
        const a = m.anchor;
        const t = s.time - a.firedAt;
        const baseY = m.h.y ?? 0;
        const ease = (k: number) => {
          k = Math.max(0, Math.min(1, k));
          return k * k * (3 - 2 * k);
        };
        let x = m.h.x, y = baseY, z = m.h.z;
        if (t < ANCHOR.rise) {
          y = baseY + ANCHOR.cruiseHeight * ease(t / ANCHOR.rise);
        } else if (t < ANCHOR.flight) {
          const k = ease(
            (t - ANCHOR.rise) / (ANCHOR.flight - ANCHOR.rise),
          );
          x = m.h.x + (a.target.x - m.h.x) * k;
          z = m.h.z + (a.target.z - m.h.z) * k;
          y = baseY + ANCHOR.cruiseHeight;
        } else if (t < ANCHOR.plunge) {
          const k = (t - ANCHOR.flight) / (ANCHOR.plunge - ANCHOR.flight);
          x = a.target.x;
          z = a.target.z;
          y =
            baseY +
            ANCHOR.cruiseHeight +
            (a.dunkY - baseY - ANCHOR.cruiseHeight) * k * k;
        } else {
          x = a.target.x;
          z = a.target.z;
          y = a.dunkY;
        }
        m.body.setNextKinematicTranslation({ x, y, z });
        continue;
      }
      if (m.h.kind === "teeter-totter" && m.body) {
        const yaw = m.h.yaw ?? 0;
        const tilt =
          TEETER.restTilt +
          TEETER.amp *
            Math.sin(((s.time + m.h.phase) / TEETER.period) * Math.PI * 2);
        m.body.setRotation(
          new Quaternion()
            .setFromAxisAngle(new Vector3(0, 1, 0), yaw)
            .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), tilt)),
          true,
        );
        continue;
      }
      if (m.h.kind === "helium-balloon" && m.body && m.balloon) {
        const b = m.balloon;
        if (b.hooked && !b.popped) {
          // Rise ahead of the haul so the string stays taut.
          const t = m.body.translation();
          m.body.setNextKinematicTranslation({
            x: t.x,
            y: t.y + BALLOON.dragSpeed * 1.15 * DT,
            z: t.z,
          });
        } else if (!b.hooked) {
          m.body.setNextKinematicTranslation({
            x: m.h.x,
            y: (m.h.y ?? 0) + BALLOON.floatHeight +
              Math.sin(s.time * 1.5 + m.h.phase) * 0.6,
            z: m.h.z,
          });
        }
        continue;
      }
      if (m.h.kind !== "rocker" || !m.body) continue;
      const yaw = m.h.yaw ?? 0;
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const p = s.body.translation();
      const dx = p.x - m.h.x, dz = p.z - m.h.z;
      const lx = dx * cos - dz * sin, lz = dx * sin + dz * cos;
      const py = (m.h.y ?? 0) + ROCKER.pivotY;
      // Latching boarding: the entry edge stays pinned down until the car is
      // committed past it, so the rising deck can never trap the nose.
      const nearDeck =
        Math.abs(lx) < ROCKER.w / 2 && Math.abs(p.y - py) < 4;
      if (m.aboard) {
        if (
          lz > ROCKER.d / 2 + 2 ||
          lz < -ROCKER.d / 2 - 3 ||
          !nearDeck
        )
          m.aboard = false;
      } else if (
        lz > -ROCKER.d / 2 + 1 &&
        lz < ROCKER.d / 2 &&
        nearDeck
      ) {
        m.aboard = true;
      }
      let target: number = ROCKER.restTilt;
      if (m.aboard) {
        if (lz < -ROCKER.d / 2 + 8) target = ROCKER.restTilt;
        else if (lz > ROCKER.d / 2 - 2) target = m.tilt ?? ROCKER.restTilt;
        else
          target =
            Math.max(-1, Math.min(1, lz / (ROCKER.d / 2))) * ROCKER.maxTilt;
      }
      const cur = m.tilt ?? ROCKER.restTilt;
      const step = ROCKER.rate * DT;
      m.tilt = cur + Math.max(-step, Math.min(step, target - cur));
      m.body.setNextKinematicTranslation({ x: m.h.x, y: py, z: m.h.z });
      m.body.setNextKinematicRotation(
        new Quaternion().setFromEuler(new Euler(m.tilt, yaw, 0, "YXZ")),
      );
    }
  }
  /** Any active mailbox abduction (input override) or tube ride. */
  get mailboxHolding() {
    return this.mechanisms.some(
      (m) => m.mailbox && m.mailbox.started !== undefined && !m.mailbox.exploded,
    );
  }
  get speedTubeHolding() {
    return this.mechanisms.some((m) => m.tube?.inside ?? false);
  }
  /** Balloon pop tumble (input override). */
  get balloonHolding() {
    return this.mechanisms.some(
      (m) =>
        m.balloon?.popped === true &&
        this.sim.time - m.balloon.popAt < BALLOON.tumble,
    );
  }
  /** Truck render scale during a mailbox abduction (1 when idle). */
  get mailboxShrink() {
    const mb = this.mechanisms.find((m) => m.mailbox)?.mailbox;
    if (!mb || mb.started === undefined) return 1;
    // The burst debris stays small: the truck never un-shrinks.
    if (mb.exploded) return 0.3;
    const t = this.sim.time - mb.started;
    if (t >= MAILBOX.shrink) return 0.01;
    const k = Math.max(0, t / MAILBOX.shrink);
    return 1 - (1 - 0.01) * (k * k * (3 - 2 * k));
  }
  /** Live editing: shift one hazard and its furniture by delta. */
  moveHazard(id: string, x: number, y: number, z: number) {
    const m = this.mechanisms.find((mm) => mm.h.id === id);
    if (!m) return;
    const dx = x - m.h.x;
    const dy = y - (m.h.y ?? 0);
    const dz = z - m.h.z;
    m.h.x = x;
    m.h.y = y;
    m.h.z = z;
    this.gauntlet.move(id, dx, dy, dz);
    if (m.card) {
      m.card.home.x += dx;
      m.card.home.z += dz;
      m.card.pos.x += dx;
      m.card.pos.z += dz;
      m.card.next = m.card.planned = undefined;
    }
    if (m.caterpillar) {
      m.caterpillar.home.x += dx;
      m.caterpillar.home.z += dz;
      m.caterpillar.pos.x += dx;
      m.caterpillar.pos.z += dz;
      m.caterpillar.dest.x += dx;
      m.caterpillar.dest.z += dz;
    }
    if (m.moth) {
      m.moth.home.x += dx;
      m.moth.home.z += dz;
      m.moth.pos.x += dx;
      m.moth.pos.z += dz;
      m.moth.dest.x += dx;
      m.moth.dest.z += dz;
    }
    if (m.body) {
      const p = m.body.translation();
      m.body.setTranslation({ x: p.x + dx, y: p.y + dy, z: p.z + dz }, true);
      return;
    }
    for (const c of m.colliders) {
      const p = c.translation();
      c.setTranslation({ x: p.x + dx, y: p.y + dy, z: p.z + dz });
    }
  }
  /** Live editing: drop one hazard and its colliders. */
  removeHazard(id: string) {
    const at = this.mechanisms.findIndex((mm) => mm.h.id === id);
    if (at < 0) return;
    const [m] = this.mechanisms.splice(at, 1);
    this.gauntlet.remove(id);
    for (const c of m.colliders) this.sim.world.removeCollider(c, true);
    if (m.body) this.sim.world.removeRigidBody(m.body);
    for (const ball of m.cannon?.balls ?? []) {
      this.sim.world.removeCollider(ball.collider, true);
      this.sim.world.removeRigidBody(ball.body);
    }
    for (const stone of m.catapult?.stones ?? []) {
      this.sim.world.removeCollider(stone.collider, true);
      this.sim.world.removeRigidBody(stone.body);
    }
  }
  /** Proximity boulder: rolls along its yaw heading once, lethal on contact. */
  private rollBoulder(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving" || !m.body) return;
    if (!m.triggered) {
      const b = m.body.translation();
      if (Math.hypot(p.x - b.x, p.z - b.z) > BOULDER.trigger) return;
      m.triggered = true;
      const yaw = m.h.yaw ?? 0;
      const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      m.body.setLinvel(
        { x: dir.x * BOULDER.speed, y: 0, z: dir.z * BOULDER.speed },
        true,
      );
      const axis = new Vector3(0, 1, 0).cross(dir);
      m.body.setAngvel(
        {
          x: (axis.x * BOULDER.speed) / BOULDER.radius,
          y: (axis.y * BOULDER.speed) / BOULDER.radius,
          z: (axis.z * BOULDER.speed) / BOULDER.radius,
        },
        true,
      );
      return;
    }
    if (m.settings) {
      if(m.settings.enableHurtbox===false)return;
      const center=m.body.translation();
      if(touches({...m.settings,x:center.x,y:center.y-BOULDER.radius,z:center.z},p)) {
        m.contacts++;
        s.applyHazardDamage("boulder",1);
      }
      return;
    }
    for (const c of m.colliders) {
      let hit = false;
      this.sim.world.contactPairsWith(c, (other) => {
        if (other.parent()?.handle === s.body.handle)
          this.sim.world.contactPair(c, other, (manifold) => {
            if (manifoldTouches(c,manifold)) hit = true;
          });
      });
      if (hit) {
        m.contacts++;
        s.damage("chassis-front", 10000);
        s.damageEvents.push({
          source: "boulder",
          part: "chassis-front",
          time: s.time,
        });
      }
    }
  }
  /** Deck cannon: fires an iron ball downrange every period, lethal on contact. */
  private fireCannon(m: Mechanism) {
    const s = this.sim;
    const cannon = m.cannon!;
    // Retire spent balls first so the view never chases a removed body.
    cannon.balls = cannon.balls.filter((ball) => {
      if (s.time < ball.until) return true;
      s.world.removeCollider(ball.collider, true);
      s.world.removeRigidBody(ball.body);
      return false;
    });
    if (s.status !== "driving") return;
    if (s.time < cannon.next) return;
    cannon.next += CANNON.period;
    const yaw = m.h.yaw ?? 0;
    const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const body = s.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(
          m.h.x + dir.x * 2.5,
          (m.h.y ?? 0) + 2,
          m.h.z + dir.z * 2.5,
        )
        .setLinvel(dir.x * CANNON.ballSpeed, 1.5, dir.z * CANNON.ballSpeed)
        .setCcdEnabled(true),
    );
    const collider = s.world.createCollider(
      R.ColliderDesc.ball(CANNON.ballRadius).setMass(20).setRestitution(0.3),
      body,
    );
    cannon.balls.push({ body, collider, until: s.time + CANNON.fuse });
  }
  private cannonBallHit(m: Mechanism) {
    const s = this.sim;
    if (s.status !== "driving" || !m.cannon) return;
    const live: typeof m.cannon.balls = [];
    for (const ball of m.cannon.balls) {
      let hit = false;
      s.world.contactPairsWith(ball.collider, (other) => {
        if (other.parent()?.handle === s.body.handle)
          s.world.contactPair(ball.collider, other, (manifold) => {
            if (manifold.numSolverContacts() > 0) hit = true;
          });
      });
      if (hit) {
        m.contacts++;
        s.damage("chassis-front", 10000);
        s.damageEvents.push({
          source: "cannon",
          part: "chassis-front",
          time: s.time,
        });
        s.world.removeCollider(ball.collider, true);
        s.world.removeRigidBody(ball.body);
      } else {
        live.push(ball);
      }
    }
    m.cannon.balls = live;
  }
  /** Security laser grid: the lit beam plane is instantly lethal. */
  private laserGridHit(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const shifted = s.time + (m.h.delay ?? m.h.phase);
    if (!laserGridLit(shifted)) return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lx) > LASER_GRID.postX - LASER_GRID.postW / 2) return;
    if (Math.abs(lz) > LASER_GRID.halfDepth) return;
    const dy = p.y - (m.h.y ?? 0);
    if (dy < -1 || dy > LASER_GRID.height) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({
      source: "laser-grid",
      part: "chassis-front",
      time: s.time,
    });
  }
  /** Leaping koi: giant carp arcs across the road, lethal on contact. */
  private koiLeapHit(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const pose = koiLeapPose(s.time + (m.h.delay ?? m.h.phase));
    if (!pose.active) return;
    // Local +X leap axis rotated by yaw (same convention as the collider builder).
    const yaw = m.h.yaw ?? 0;
    const wx = m.h.x + pose.s * Math.cos(yaw);
    const wz = m.h.z - pose.s * Math.sin(yaw);
    const dx = p.x - wx, dz = p.z - wz;
    if (Math.hypot(dx, dz) > LEAPING_KOI.radius + 1.2) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "leaping-koi", part: "chassis-front", time: s.time });
  }
  /** Hanabi mortar: lobs a timed shell onto its fixed target, lethal blast. */
  private hanabiBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.hanabi!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + HANABI.fuse;
      shells.next += HANABI.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * HANABI.range;
    const tz = m.h.z + Math.cos(yaw) * HANABI.range;
    if (Math.hypot(p.x - tx, p.z - tz) > HANABI.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "hanabi-mortar", part: "chassis-front", time: s.time });
  }
  /** Petal gust: periodic directional shove inside its ground zone. */
  private gustPush(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    if (!petalGustBlowing(s.time + (m.h.delay ?? m.h.phase))) return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lx) > PETAL_GUST.halfW || Math.abs(lz) > PETAL_GUST.halfD) return;
    // Kinematic shove: velocity nudges die in tire grip, so the wind carries
    // the truck directly. Small per-step offsets never tunnel.
    const push = PETAL_GUST.shove * DT;
    s.body.setTranslation(
      { x: p.x + Math.sin(yaw) * push, y: p.y, z: p.z + Math.cos(yaw) * push },
      true,
    );
  }
  /** Windmill sweeper: blades sweep the road ring, lethal on blade contact. */
  private sweeperCut(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    // Blade plane faces local +Z: lz is the off-plane distance.
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lz) > 3.5) return;
    const ly = p.y - ((m.h.y ?? 0) + WINDMILL.hubY);
    const r = Math.hypot(lx, ly);
    if (r < WINDMILL.inner || r > WINDMILL.reach) return;
    // Blade tips at rotation.z = angle sit at phi = angle (mod blade count).
    const angle = sweeperAngle(s.time + (m.h.delay ?? m.h.phase));
    const truckPhi = Math.atan2(lx, -ly);
    for (let k = 0; k < WINDMILL.blades; k++) {
      const bladePhi = angle + (k * Math.PI * 2) / WINDMILL.blades;
      const d = Math.atan2(
        Math.sin(truckPhi - bladePhi),
        Math.cos(truckPhi - bladePhi),
      );
      if (Math.abs(d) > WINDMILL.bite) continue;
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({ source: "windmill-sweeper", part: "chassis-front", time: s.time });
      return;
    }
  }
  /** Combine harvester: patrols its lane, lethal header on contact. */
  private harvesterHit(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const lane = harvesterLane(s.time + (m.h.delay ?? m.h.phase));
    const yaw = m.h.yaw ?? 0;
    const wx = m.h.x + lane * Math.cos(yaw);
    const wz = m.h.z - lane * Math.sin(yaw);
    if (Math.hypot(p.x - wx, p.z - wz) > HARVESTER.radius + 1.2) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "combine-harvester", part: "chassis-front", time: s.time });
  }
  /** The tractor gives a slipstream boost behind it and wrecks cars on contact. */
  private tractorDraft(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving" || !m.tractor) return;
    const yaw = m.h.yaw ?? 0;
    const shifted = s.time + (m.h.delay ?? m.h.phase);
    const lane = tractorLane(shifted);
    const wx = m.h.x + lane * Math.cos(yaw);
    const wz = m.h.z - lane * Math.sin(yaw);
    // Heading from the ping-pong slope: +local X while f < 0.5.
    const t = ((shifted % TRACTOR.period) + TRACTOR.period) % TRACTOR.period;
    const fwd = t / TRACTOR.period < 0.5 ? 1 : -1;
    const hx = fwd * Math.cos(yaw), hz = -fwd * Math.sin(yaw);
    const dx = p.x - wx, dz = p.z - wz;
    if (Math.hypot(dx, dz) < TRACTOR.bodyR + 1.2) {
      if (s.time - m.tractor.lastHit >= TRACTOR.cooldown) {
        m.tractor.lastHit = s.time;
        m.contacts++;
        s.damage("chassis-front", TRACTOR.damage);
        s.damageEvents.push({ source: "farm-tractor", part: "chassis-front", time: s.time });
      }
      return;
    }
    // Slipstream: box behind the nose, boost along the heading.
    // Kinematic shove (like the petal gust): velocity nudges die in tire grip.
    const along = dx * hx + dz * hz;
    const across = Math.abs(-dx * hz + dz * hx);
    if (along > -TRACTOR.bodyR || along < -(TRACTOR.bodyR + TRACTOR.draftL)) return;
    if (across > TRACTOR.draftW / 2) return;
    const push = TRACTOR.boost * DT;
    s.body.setTranslation(
      { x: p.x + hx * push, y: p.y, z: p.z + hz * push },
      true,
    );
  }
  /** Siege catapult: lobs a heavy stone in a high arc, lethal on contact. */
  private fireCatapult(m: Mechanism) {
    const s = this.sim;
    const siege = m.catapult!;
    // Retire crumbled stones first so the view never chases a removed body.
    siege.stones = siege.stones.filter((stone) => {
      if (s.time < stone.until) return true;
      s.world.removeCollider(stone.collider, true);
      s.world.removeRigidBody(stone.body);
      return false;
    });
    if (s.status !== "driving") return;
    if (s.time < siege.next) return;
    siege.next += CATAPULT.period;
    siege.last = s.time;
    const yaw = m.h.yaw ?? 0;
    const dir = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const body = s.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(
          m.h.x + dir.x * 3,
          (m.h.y ?? 0) + 4,
          m.h.z + dir.z * 3,
        )
        .setLinvel(dir.x * CATAPULT.ballSpeed, CATAPULT.upSpeed, dir.z * CATAPULT.ballSpeed)
        .setCcdEnabled(true),
    );
    const collider = s.world.createCollider(
      R.ColliderDesc.ball(CATAPULT.ballRadius).setMass(60).setRestitution(0.25),
      body,
    );
    siege.stones.push({ body, collider, until: s.time + CATAPULT.fuse });
  }
  private catapultStoneHit(m: Mechanism) {
    const s = this.sim;
    if (s.status !== "driving" || !m.catapult) return;
    const live: typeof m.catapult.stones = [];
    for (const stone of m.catapult.stones) {
      let hit = false;
      s.world.contactPairsWith(stone.collider, (other) => {
        if (other.parent()?.handle === s.body.handle)
          s.world.contactPair(stone.collider, other, (manifold) => {
            if (manifold.numSolverContacts() > 0) hit = true;
          });
      });
      if (hit) {
        m.contacts++;
        s.damage("chassis-front", 10000);
        s.damageEvents.push({
          source: "catapult",
          part: "chassis-front",
          time: s.time,
        });
        s.world.removeCollider(stone.collider, true);
        s.world.removeRigidBody(stone.body);
      } else {
        live.push(stone);
      }
    }
    m.catapult.stones = live;
  }
  /** Entry activates one chase. Camping under the same cloud cannot retrigger it. */
  private fireStorm(m: Mechanism) {
    const s = this.sim, storm = m.storm!, p = s.body.translation();
    const inside = Math.hypot(p.x-m.h.x,p.z-m.h.z)<=STORM.radius &&
      Math.abs(p.y-(m.h.y??0)-1.5)<=5;
    if (s.status !== "driving" || s.trackRun?.awaitingRespawn) {
      storm.start=undefined;
      return;
    }
    if(storm.start===undefined) {
      if(!inside) storm.armed=true;
      if(!inside || !storm.armed) return;
      storm.start=s.time;
      storm.hits=0;
      storm.armed=false;
    }
    const age=s.time-storm.start;
    if(age>=STORM.period) {storm.start=undefined;return;}
    if(storm.hits>=2 || age<(storm.hits===0 ? 1.25 : 4)) return;
    storm.hits++;
    storm.last=s.time;
    m.contacts++;
    s.applyHazardDamage("storm",STORM.damage,{random:1});
    if(storm.hits===2) s.stormSteeringUntil=s.time+1;
  }
  /** Eel arc: periodic radial discharge, lethal inside its radius. */
  private fireEel(m: Mechanism) {
    const s = this.sim;
    const eel = m.eel!;
    if (s.status !== "driving") return;
    if (s.time < eel.next) return;
    eel.next += EEL_ARC.period;
    eel.last = s.time;
    const p = s.body.translation();
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    if (dx * dx + dz * dz > EEL_ARC.radius * EEL_ARC.radius) return;
    if (Math.abs(p.y - ((m.h.y ?? 0) + 1.5)) > 4) return;
    m.contacts++;
    s.damage("chassis-front", EEL_ARC.damage);
    s.damageEvents.push({
      source: "eel-arc",
      part: "chassis-front",
      time: s.time,
    });
  }
  /** Frog gulp: periodic tongue snap, lethal inside its radius. */
  private fireFrog(m: Mechanism) {
    const s = this.sim;
    const frog = m.frog!;
    if (s.status !== "driving") return;
    if (s.time < frog.next) return;
    frog.next += FROG_GULP.period;
    frog.last = s.time;
    const p = s.body.translation();
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    if (dx * dx + dz * dz > FROG_GULP.radius * FROG_GULP.radius) return;
    if (Math.abs(p.y - ((m.h.y ?? 0) + 1.5)) > 4) return;
    m.contacts++;
    s.damage("chassis-front", FROG_GULP.damage);
    s.damageEvents.push({
      source: "frog-gulp",
      part: "chassis-front",
      time: s.time,
    });
  }
  /** The patrolling centipede wrecks cars on contact along its lane. */
  private centipedeCrawl(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving" || !m.centipede) return;
    const yaw = m.h.yaw ?? 0;
    const shifted = s.time + (m.h.delay ?? m.h.phase);
    const lane = centipedeLane(shifted);
    const wx = m.h.x + lane * Math.cos(yaw);
    const wz = m.h.z - lane * Math.sin(yaw);
    const dx = p.x - wx, dz = p.z - wz;
    if (Math.hypot(dx, dz) < CENTIPEDE.bodyR + 1.2) {
      if (s.time - m.centipede.lastHit >= CENTIPEDE.cooldown) {
        m.centipede.lastHit = s.time;
        m.contacts++;
        s.damage("chassis-front", CENTIPEDE.damage);
        s.damageEvents.push({ source: "centipede-patrol", part: "chassis-front", time: s.time });
      }
    }
  }
  /** Bubble geyser: vents a timed shell onto its fixed target, lethal burst. */
  private geyserBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.geyser!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + BUBBLE_GEYSER.fuse;
      shells.next += BUBBLE_GEYSER.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * BUBBLE_GEYSER.range;
    const tz = m.h.z + Math.cos(yaw) * BUBBLE_GEYSER.range;
    if (Math.hypot(p.x - tx, p.z - tz) > BUBBLE_GEYSER.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "bubble-geyser", part: "chassis-front", time: s.time });
  }
  /** Clockhand sweeper: hands sweep the road ring, lethal on hand contact. */
  private clockhandCut(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    // Hand plane faces local +Z: lz is the off-plane distance.
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lz) > 3.5) return;
    const ly = p.y - ((m.h.y ?? 0) + CLOCKHAND.hubY);
    const r = Math.hypot(lx, ly);
    if (r < CLOCKHAND.inner || r > CLOCKHAND.reach) return;
    // Hand tips at rotation.z = angle sit at phi = angle (mod hand count).
    const angle = clockhandAngle(s.time + (m.h.delay ?? m.h.phase));
    const truckPhi = Math.atan2(lx, -ly);
    for (let k = 0; k < CLOCKHAND.blades; k++) {
      const bladePhi = angle + (k * Math.PI * 2) / CLOCKHAND.blades;
      const d = Math.atan2(
        Math.sin(truckPhi - bladePhi),
        Math.cos(truckPhi - bladePhi),
      );
      if (Math.abs(d) > CLOCKHAND.bite) continue;
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({ source: "clockhand-sweeper", part: "chassis-front", time: s.time });
      return;
    }
  }
  /** Mixer blade: beaters sweep the road ring, lethal on blade contact. */
  private mixerCut(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    // Blade plane faces local +Z: lz is the off-plane distance.
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lz) > 3.5) return;
    const ly = p.y - ((m.h.y ?? 0) + MIXER.hubY);
    const r = Math.hypot(lx, ly);
    if (r < MIXER.inner || r > MIXER.reach) return;
    // Blade tips at rotation.z = angle sit at phi = angle (mod blade count).
    const angle = mixerAngle(s.time + (m.h.delay ?? m.h.phase));
    const truckPhi = Math.atan2(lx, -ly);
    for (let k = 0; k < MIXER.blades; k++) {
      const bladePhi = angle + (k * Math.PI * 2) / MIXER.blades;
      const d = Math.atan2(
        Math.sin(truckPhi - bladePhi),
        Math.cos(truckPhi - bladePhi),
      );
      if (Math.abs(d) > MIXER.bite) continue;
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({ source: "mixer-blade", part: "chassis-front", time: s.time });
      return;
    }
  }
  /** Toaster launcher: launches a timed toast slice onto its fixed target, lethal burst. */
  private toasterBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.toaster!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + TOASTER_LAUNCHER.fuse;
      shells.next += TOASTER_LAUNCHER.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * TOASTER_LAUNCHER.range;
    const tz = m.h.z + Math.cos(yaw) * TOASTER_LAUNCHER.range;
    if (Math.hypot(p.x - tx, p.z - tz) > TOASTER_LAUNCHER.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "toaster-launcher", part: "chassis-front", time: s.time });
  }
  /** Antivirus sweeper: sensor arms sweep the road ring, lethal on arm contact. */
  private antivirusCut(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    // Arm plane faces local +Z: lz is the off-plane distance.
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lz) > 3.5) return;
    const ly = p.y - ((m.h.y ?? 0) + ANTIVIRUS.hubY);
    const r = Math.hypot(lx, ly);
    if (r < ANTIVIRUS.inner || r > ANTIVIRUS.reach) return;
    // Arm tips at rotation.z = angle sit at phi = angle (mod arm count).
    const angle = antivirusAngle(s.time + (m.h.delay ?? m.h.phase));
    const truckPhi = Math.atan2(lx, -ly);
    for (let k = 0; k < ANTIVIRUS.blades; k++) {
      const bladePhi = angle + (k * Math.PI * 2) / ANTIVIRUS.blades;
      const d = Math.atan2(
        Math.sin(truckPhi - bladePhi),
        Math.cos(truckPhi - bladePhi),
      );
      if (Math.abs(d) > ANTIVIRUS.bite) continue;
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({ source: "antivirus-sweeper", part: "chassis-front", time: s.time });
      return;
    }
  }
  /** Glitch mortar: launches a timed glitch packet onto its fixed target, lethal burst. */
  private glitchBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.glitch!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + GLITCH_LAUNCHER.fuse;
      shells.next += GLITCH_LAUNCHER.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * GLITCH_LAUNCHER.range;
    const tz = m.h.z + Math.cos(yaw) * GLITCH_LAUNCHER.range;
    if (Math.hypot(p.x - tx, p.z - tz) > GLITCH_LAUNCHER.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "glitch-mortar", part: "chassis-front", time: s.time });
  }
  /** Anubis sweeper: khopesh blades sweep the road ring, lethal on blade contact. */
  private anubisCut(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const yaw = m.h.yaw ?? 0;
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    // Blade plane faces local +Z: lz is the off-plane distance.
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (Math.abs(lz) > 3.5) return;
    const ly = p.y - ((m.h.y ?? 0) + ANUBIS.hubY);
    const r = Math.hypot(lx, ly);
    if (r < ANUBIS.inner || r > ANUBIS.reach) return;
    // Blade tips at rotation.z = angle sit at phi = angle (mod blade count).
    const angle = anubisAngle(s.time + (m.h.delay ?? m.h.phase));
    const truckPhi = Math.atan2(lx, -ly);
    for (let k = 0; k < ANUBIS.blades; k++) {
      const bladePhi = angle + (k * Math.PI * 2) / ANUBIS.blades;
      const d = Math.atan2(
        Math.sin(truckPhi - bladePhi),
        Math.cos(truckPhi - bladePhi),
      );
      if (Math.abs(d) > ANUBIS.bite) continue;
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({ source: "anubis-sweeper", part: "chassis-front", time: s.time });
      return;
    }
  }
  /** Scarab mortar: hurls a timed scarab swarm onto its fixed target, lethal burst. */
  private scarabBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.scarab!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + SCARAB_LAUNCHER.fuse;
      shells.next += SCARAB_LAUNCHER.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * SCARAB_LAUNCHER.range;
    const tz = m.h.z + Math.cos(yaw) * SCARAB_LAUNCHER.range;
    if (Math.hypot(p.x - tx, p.z - tz) > SCARAB_LAUNCHER.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "scarab-mortar", part: "chassis-front", time: s.time });
  }
  /** Spring launcher: lobs a timed cog shell onto its fixed target, lethal burst. */
  private springBlast(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const shells = m.spring!;
    if (s.status !== "driving") return;
    if (shells.pending === null && s.time >= shells.next) {
      shells.pending = s.time + SPRING_LAUNCHER.fuse;
      shells.next += SPRING_LAUNCHER.period;
    }
    if (shells.pending === null || s.time < shells.pending) return;
    shells.pending = null;
    shells.lastBlast = s.time;
    const yaw = m.h.yaw ?? 0;
    const tx = m.h.x + Math.sin(yaw) * SPRING_LAUNCHER.range;
    const tz = m.h.z + Math.cos(yaw) * SPRING_LAUNCHER.range;
    if (Math.hypot(p.x - tx, p.z - tz) > SPRING_LAUNCHER.radius) return;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({ source: "spring-launcher", part: "chassis-front", time: s.time });
  }
  /** Oncoming train: launches once near the crossing, lethal on contact. */
  private rollTrain(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving" || !m.body || !m.train) return;
    if (m.train.launchedAt === undefined) {
      // Respawn grace: never launch point-blank at a freshly respawned truck.
      if (s.time - s.lastRespawnAt < TRAIN.grace) return;
      if (Math.hypot(p.x - m.h.x, p.z - m.h.z) > TRAIN.trigger) return;
      m.train.launchedAt = s.time;
      return;
    }
    for (const c of m.colliders) {
      let hit = false;
      this.sim.world.contactPairsWith(c, (other) => {
        if (other.parent()?.handle === s.body.handle)
          this.sim.world.contactPair(c, other, (manifold) => {
            if (manifoldTouches(c,manifold)) hit = true;
          });
      });
      if (hit) {
        m.contacts++;
        s.damage("chassis-front", 10000);
        s.damageEvents.push({
          source: "train",
          part: "chassis-front",
          time: s.time,
        });
      }
    }
  }
  private attackWithDinosaur(m: Mechanism, kind: DinosaurKind, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const { h } = m;
    const sc = h.scale ?? 1;
    const { height: baseHeight, reach: baseReach } = DINOSAUR_BITE[kind];
    const height = baseHeight * sc, reach = baseReach * sc;
    // Taller heads rear higher; grow the vertical window by the extra head
    // height so track-level cars stay in reach. Identical at scale 1.
    const dyTrigger = 3 * sc + baseHeight * (sc - 1);
    const dyStrike = 2.6 * sc + baseHeight * (sc - 1);
    const dx = p.x - h.x, dz = p.z - h.z;
    const dy = p.y - ((h.y ?? 0) + height);
    const yaw = h.yaw ?? 0;
    if (s.time - (m.bite?.started ?? -Infinity) >= DINOSAUR_COOLDOWN) {
      const aim = Math.atan2(dx, dz) - yaw;
      const turn = Math.atan2(Math.sin(aim), Math.cos(aim));
      // Aggro range stays flat: the lunge carries the bigger bite, and existing routes stay fair.
      if (Math.abs(turn) <= 1.25 && Math.abs(dy) <= dyTrigger && Math.hypot(dx, dz) <= 10)
        m.bite = { started: s.time, turn, hit: false };
    }
    const bite = m.bite;
    if (!bite || bite.hit) return;
    const pose = dinosaurPose(s.time - bite.started);
    if (!pose.striking || Math.abs(dy) > dyStrike) return;
    const angle = yaw + bite.turn * pose.turn;
    const x = Math.sin(angle), z = Math.cos(angle);
    const mouth = reach + pose.lunge * DINOSAUR_LUNGE * sc;
    if (Math.hypot(dx - x * mouth, dz - z * mouth) > 3.1 * sc) return;
    bite.hit = true;
    m.contacts++;
    const shove = s.body.mass() * 1.4;
    s.body.applyImpulse({ x: x * shove, y: 0, z: z * shove }, true);
    s.applyHazardDamage(kind, 1);
  }
  /** Giant pelican: guards each perch 3 s, flies the rotation, bills trucks in range. */
  private updatePelican(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const pel = m.pelican!;
    const baseY = m.h.y ?? 0;
    const next = (pel.index + 1) % pel.spots.length;
    if (pel.phase === "guard") {
      const spot = pel.spots[pel.index];
      pel.pos = { x: spot.x, y: baseY, z: spot.z };
      if (s.time - pel.phaseT >= PELICAN.guard) {
        pel.phase = "takeoff";
        pel.phaseT = s.time;
        pel.bite = undefined;
      }
    } else if (pel.phase === "takeoff") {
      const k = Math.min(1, (s.time - pel.phaseT) / PELICAN.takeoff);
      pel.pos.y = baseY + PELICAN.flyHeight * k * k;
      const spot = pel.spots[next];
      pel.yaw = Math.atan2(spot.x - pel.pos.x, spot.z - pel.pos.z);
      if (k >= 1) {
        pel.phase = "fly";
        pel.phaseT = s.time;
        pel.flyFrom = { x: pel.pos.x, z: pel.pos.z };
        pel.flyDist = Math.max(
          0.01,
          Math.hypot(spot.x - pel.pos.x, spot.z - pel.pos.z),
        );
      }
    } else if (pel.phase === "fly") {
      const k = Math.min(
        1,
        ((s.time - pel.phaseT) * PELICAN.flySpeed) / pel.flyDist,
      );
      const spot = pel.spots[next];
      pel.pos = {
        x: pel.flyFrom.x + (spot.x - pel.flyFrom.x) * k,
        y: baseY + PELICAN.flyHeight,
        z: pel.flyFrom.z + (spot.z - pel.flyFrom.z) * k,
      };
      if (k >= 1) {
        pel.phase = "land";
        pel.phaseT = s.time;
      }
    } else {
      const k = Math.min(1, (s.time - pel.phaseT) / PELICAN.land);
      const spot = pel.spots[next];
      pel.pos = {
        x: spot.x,
        y: baseY + PELICAN.flyHeight * (1 - k),
        z: spot.z,
      };
      if (k >= 1) {
        pel.phase = "guard";
        pel.phaseT = s.time;
        pel.index = next;
      }
    }
    if (s.status !== "driving" || pel.phase !== "guard") return;
    // Grounded attack: turn on the truck and overlap it with the bill.
    const dx = p.x - pel.pos.x, dz = p.z - pel.pos.z;
    const dy = p.y - (pel.pos.y + PELICAN.height);
    if (
      s.time - (pel.bite?.started ?? -Infinity) >= PELICAN.cooldown &&
      !pel.bite
    ) {
      const aim = Math.atan2(dx, dz) - pel.yaw;
      const turn = Math.atan2(Math.sin(aim), Math.cos(aim));
      if (
        Math.abs(turn) <= 1.4 &&
        Math.abs(dy) <= 4.5 &&
        Math.hypot(dx, dz) <= PELICAN.range
      )
        pel.bite = { started: s.time, turn, hit: false };
    }
    const bite = pel.bite;
    if (!bite || bite.hit) return;
    if (s.time - bite.started > 1.2) {
      pel.bite = undefined;
      return;
    }
    const pose = pelicanPose(s.time - bite.started);
    if (!pose.striking || Math.abs(dy) > 4.5) return;
    const angle = pel.yaw + bite.turn * pose.turn;
    const mx = pel.pos.x + Math.sin(angle) * PELICAN.reach;
    const mz = pel.pos.z + Math.cos(angle) * PELICAN.reach;
    if (Math.hypot(p.x - mx, p.z - mz) > PELICAN.kill) return;
    bite.hit = true;
    m.contacts++;
    s.damage("chassis-front", 10000);
    s.damageEvents.push({
      source: "pelican",
      part: "chassis-front",
      time: s.time,
    });
  }
  /** Deck anchor: touch it or its chain and it hooks the truck, then dunks it. */
  private updateAnchor(m: Mechanism) {
    const s = this.sim;
    if (s.status !== "driving" || !m.body) return;
    const a = m.anchor!;
    const tip = () => {
      const t = m.body!.translation();
      return { x: t.x, y: t.y + 4, z: t.z };
    };
    if (!a.fired) {
      let touch = false;
      for (const c of m.colliders) {
        if (c.isSensor()) continue;
        this.sim.world.contactPairsWith(c, (other) => {
          if (other.parent()?.handle !== s.body.handle) return;
          this.sim.world.contactPair(c, other, (manifold) => {
            if (manifoldTouches(c,manifold)) touch = true;
          });
        });
        if (touch) break;
      }
      if (!touch)
        for (const sensor of a.sensors) {
          for (const state of s.parts.values()) {
            if (
              state.collider &&
              s.world.intersectionPair(sensor, state.collider)
            ) {
              touch = true;
              break;
            }
          }
          if (touch) break;
        }
      if (!touch) return;
      a.fired = true;
      a.firedAt = s.time;
      // Hook the chassis edge facing the anchor; the rope pulls from there.
      const car = s.body.translation();
      const head = tip();
      const dx = head.x - car.x, dz = head.z - car.z;
      const len = Math.hypot(dx, dz) || 1;
      const q = new Quaternion().copy(s.body.rotation()).invert();
      const local = new Vector3((dx / len) * 2, 0, (dz / len) * 2).applyQuaternion(q);
      a.hookLocal = { x: local.x, y: local.y, z: local.z };
      const hw = this.hookWorld(m);
      a.ropeLen =
        Math.hypot(hw.x - head.x, hw.y - head.y, hw.z - head.z) + ANCHOR.slack;
      const dunk =
        s.courseTrack?.custom &&
        nearestLiquid(
          s.courseTrack.custom.prefabs,
          s.courseTrack.custom.solids,
          m.h.x,
          m.h.z,
        );
      if (dunk) {
        a.target = { x: dunk.x, z: dunk.z };
        a.dunkY = dunk.surfaceY - ANCHOR.submerge;
      } else {
        const yaw = m.h.yaw ?? 0;
        a.target = { x: m.h.x + Math.sin(yaw) * 30, z: m.h.z + Math.cos(yaw) * 30 };
        a.dunkY = ANCHOR.sinkDepth;
      }
      m.contacts++;
      s.damage("chassis-front", 5);
      s.damageEvents.push({
        source: "anchor",
        part: "chassis-front",
        time: s.time,
      });
      return;
    }
    // The winch reels the truck all the way into the dunk point.
    a.ropeLen = Math.max(2, a.ropeLen - ANCHOR.reel * DT);
    // Taut rope overrules the engine: drag the truck to the dunk point.
    const hook = this.hookWorld(m);
    const head = tip();
    const dx = head.x - hook.x, dy = head.y - hook.y, dz = head.z - hook.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    if (d > a.ropeLen) {
      const v = ANCHOR.dragSpeed / d;
      s.body.setLinvel({ x: dx * v, y: dy * v, z: dz * v }, true);
    }
  }
  /** Current world position of a hooked truck's chain point. */
  hookWorld(m: Mechanism) {
    const s = this.sim;
    const a = m.anchor!;
    const car = s.body.translation();
    const q = new Quaternion().copy(s.body.rotation());
    const w = new Vector3(a.hookLocal.x, a.hookLocal.y, a.hookLocal.z)
      .applyQuaternion(q)
      .add(new Vector3(car.x, car.y, car.z));
    return { x: w.x, y: w.y, z: w.z };
  }
  /** Hollow spider: silk drag zones stuck trucks, then the spider runs them down. */
  private updateSpider(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const sp = m.spider!;
    const h = m.h;
    const baseY = h.y ?? 0;
    const dx = p.x - h.x, dz = p.z - h.z;
    const inWeb =
      Math.hypot(dx, dz) <= SPIDER.webRadius && Math.abs(p.y - baseY) <= 5;
    const v = s.body.linvel();
    const pace = Math.hypot(v.x, v.z);
    if (inWeb && s.status === "driving") {
      // Silken drag plus a hard cap: momentum dies, the crawl stays slow.
      const damp = Math.max(0, 1 - SPIDER.drag * DT);
      let vx = v.x * damp, vz = v.z * damp;
      const capped = Math.hypot(vx, vz);
      if (capped > SPIDER.maxSpeed) {
        vx *= SPIDER.maxSpeed / capped;
        vz *= SPIDER.maxSpeed / capped;
      }
      s.body.setLinvel({ x: vx, y: v.y, z: vz }, true);
    }
    if (s.status !== "driving") return;
    const sdx = p.x - sp.pos.x, sdz = p.z - sp.pos.z;
    const carDist = Math.hypot(sdx, sdz);
    if (!sp.hunting) {
      if (
        inWeb &&
        pace <= SPIDER.stuckSpeed &&
        Math.abs(p.y - baseY) <= 5
      )
        sp.hunting = true;
      else {
        const home = Math.hypot(h.x-sp.pos.x,h.z-sp.pos.z);
        if (home>0.01) {
          sp.yaw = Math.atan2(h.x-sp.pos.x,h.z-sp.pos.z);
          const step = Math.min(SPIDER.runSpeed*DT,home);
          sp.pos.x += Math.sin(sp.yaw)*step;
          sp.pos.z += Math.cos(sp.yaw)*step;
        }
        return;
      }
    }
    // Give up past the leash; otherwise sprint at the truck.
    if (
      Math.hypot(dx, dz) > SPIDER.webRadius + SPIDER.leash ||
      Math.abs(p.y - baseY) > 6
    ) {
      sp.hunting = false;
      return;
    }
    if (carDist <= SPIDER.kill && Math.abs(p.y - baseY) <= 4) {
      m.contacts++;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({
        source: "spider",
        part: "chassis-front",
        time: s.time,
      });
      sp.hunting = false;
      return;
    }
    const step = SPIDER.runSpeed * DT;
    if (carDist > 0.01) {
      sp.pos.x += (sdx / carDist) * Math.min(step, carDist);
      sp.pos.z += (sdz / carDist) * Math.min(step, carDist);
      sp.yaw = Math.atan2(sdx, sdz);
    }
  }
  /** Require support under the crawler's footprint and clearance through its body. */
  private caterpillarCanMove(m: Mechanism, x: number, z: number, yaw: number) {
    const world = this.sim.world, y = m.h.y ?? 0;
    const forwardX = Math.sin(yaw), forwardZ = Math.cos(yaw);
    const rightX = forwardZ, rightZ = -forwardX;
    const flags = R.QueryFilterFlags.EXCLUDE_DYNAMIC | R.QueryFilterFlags.EXCLUDE_KINEMATIC | R.QueryFilterFlags.EXCLUDE_SENSORS;
    for (const side of [-CATERPILLAR.halfWidth, 0, CATERPILLAR.halfWidth]) {
      for (const along of [CATERPILLAR.front, 0, -CATERPILLAR.back]) {
        const origin = { x: x + forwardX * along + rightX * side, y: y + CATERPILLAR.maxStepUp, z: z + forwardZ * along + rightZ * side };
        const support = world.castRayAndGetNormal(new R.Ray(origin, { x: 0, y: -1, z: 0 }), CATERPILLAR.maxStepUp + CATERPILLAR.maxDrop, true, flags);
        if (!support || support.normal.y < 0.6) return false;
      }
      const rear = { x: x - forwardX * CATERPILLAR.back + rightX * side, y: y + 1.25, z: z - forwardZ * CATERPILLAR.back + rightZ * side };
      if (world.castRay(new R.Ray(rear, { x: forwardX, y: 0, z: forwardZ }), CATERPILLAR.back + CATERPILLAR.front, true, flags)) return false;
    }
    return true;
  }
  /** Giant caterpillar: crawls within 100u of home, avoiding walls and ledges; touch poisons. */
  private updateCaterpillar(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const c = m.caterpillar!;
    const h = m.h;
    const baseY = h.y ?? 0;
    const step = CATERPILLAR.speed * DT;
    const seed = birthdayCardSeed(s.courseTrack?.custom?.name ?? s.courseTrack?.id ?? "", h.id);
    const chooseDestination = () => {
      c.trips++;
      c.dest = wanderDestination(c.home.x, c.home.z, seed, c.trips, CATERPILLAR.wanderRadius);
    };
    const move = () => {
      const dx = c.dest.x - c.pos.x, dz = c.dest.z - c.pos.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.0001) return false;
      const travel = Math.min(step, distance), yaw = Math.atan2(dx, dz);
      const x = c.pos.x + dx / distance * travel, z = c.pos.z + dz / distance * travel;
      if (!this.caterpillarCanMove(m, x, z, yaw)) return false;
      c.pos.x = x; c.pos.z = z; c.yaw = yaw;
      return true;
    };
    if (Math.hypot(c.dest.x - c.pos.x, c.dest.z - c.pos.z) <= Math.max(step, 0.5)) chooseDestination();
    if (!move()) {
      // Bounded deterministic retries: stay put if no direction can fit safely.
      for (let attempt = 0; attempt < 16; attempt++) {
        chooseDestination();
        if (move()) break;
      }
    }
    if (s.status !== "driving") return;
    if (
      Math.hypot(p.x - c.pos.x, p.z - c.pos.z) <= CATERPILLAR.touch &&
      Math.abs(p.y - baseY) <= CATERPILLAR.dy
    ) {
      m.contacts++;
      s.applyPoison("cave-caterpillar");
    }
  }
  /** Dust moth: cruises waypoints, sprinkles falling dust; dust, piles and
   * direct crashes all poison. */
  private updateMoth(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const mo = m.moth!;
    const h = m.h;
    const groundY = h.y ?? 0;
    const cruiseY = groundY + MOTH.cruiseHeight;
    const dx = mo.dest.x - mo.pos.x, dz = mo.dest.z - mo.pos.z;
    const dist = Math.hypot(dx, dz);
    const step = MOTH.speed * DT;
    if (dist <= Math.max(step, 0.5)) {
      mo.pos.x = mo.dest.x;
      mo.pos.z = mo.dest.z;
      mo.trips++;
      const seed = birthdayCardSeed(
        s.courseTrack?.custom?.name ?? s.courseTrack?.id ?? "",
        h.id,
      );
      mo.dest = wanderDestination(mo.home.x, mo.home.z, seed, mo.trips, MOTH.wanderRadius);
    } else {
      mo.pos.x += (dx / dist) * step;
      mo.pos.z += (dz / dist) * step;
      mo.yaw = Math.atan2(dx, dz);
    }
    mo.pos.y = cruiseY;
    if (s.status === "driving" && s.time >= mo.sprinkleAt) {
      mo.sprinkleAt = s.time + MOTH.sprinklePeriod;
      mo.motes.push({ x: mo.pos.x, z: mo.pos.z, y: mo.pos.y });
    }
    for (const mote of mo.motes) mote.y -= MOTH.fallSpeed * DT;
    for (const mote of mo.motes.filter((mt) => mt.y <= groundY + 0.2))
      mo.piles.push({ x: mote.x, z: mote.z, until: s.time + MOTH.pileLife });
    mo.motes = mo.motes.filter((mt) => mt.y > groundY + 0.2);
    mo.piles = mo.piles.filter((pl) => pl.until > s.time);
    if (s.status !== "driving") return;
    const bodyDist = Math.hypot(p.x - mo.pos.x, p.y - mo.pos.y, p.z - mo.pos.z);
    if (bodyDist <= MOTH.crash) {
      m.contacts++;
      s.applyPoison("cave-moth");
      return;
    }
    for (const mote of mo.motes) {
      if (
        Math.hypot(p.x - mote.x, p.z - mote.z) <= MOTH.dustTouch &&
        Math.abs(mote.y - (p.y + 1)) <= 2.5
      ) {
        m.contacts++;
        s.applyPoison("cave-moth-dust");
        return;
      }
    }
    for (const pile of mo.piles) {
      if (
        Math.hypot(p.x - pile.x, p.z - pile.z) <= MOTH.dustTouch &&
        Math.abs(p.y - groundY) <= 2
      ) {
        m.contacts++;
        s.applyPoison("cave-moth-pile");
        return;
      }
    }
  }
  /** Asteroid: tumbling flyby along its yawed lane; lethal on touch. */
  private updateAsteroid(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const a = m.asteroid!;
    a.t += DT;
    const half = ASTEROID.laneLength / 2;
    const offset = ((a.t * ASTEROID.speed) % ASTEROID.laneLength) - half;
    const x = a.center.x + Math.sin(a.yaw) * offset;
    const z = a.center.z + Math.cos(a.yaw) * offset;
    if (s.status !== "driving") return;
    if (Math.hypot(p.x - x, p.y - a.altitude, p.z - z) <= ASTEROID.touch) {
      m.contacts++;
      s.applyHazardDamage("asteroid", 1, 0);
    }
  }
  /** Meteor: crashes from the sky, lies burning, then respawns; lethal. */
  private updateMeteor(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const mo = m.meteor!;
    const h = m.h;
    const groundY = h.y ?? 0;
    if (!mo.live) {
      if (s.time >= mo.respawnAt) {
        mo.live = true;
        mo.y = groundY + METEOR.spawnHeight;
      } else return;
    } else {
      mo.y -= METEOR.fallSpeed * DT;
      if (mo.y <= groundY + 1) {
        mo.y = groundY + 1;
        mo.live = false;
        mo.respawnAt = s.time + METEOR.respawn;
      }
    }
    if (s.status !== "driving" || !mo.live) return;
    if (Math.hypot(p.x - mo.x, p.y - mo.y, p.z - mo.z) <= METEOR.touch) {
      m.contacts++;
      s.applyHazardDamage("meteor", 1, 0);
    }
  }
  /** Walking alien: wanders near home; touch confuses (no damage). */
  private updateAlien(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const a = m.alien!;
    const h = m.h;
    const baseY = h.y ?? 0;
    const step = ALIEN.speed * DT;
    const seed = birthdayCardSeed(
      s.courseTrack?.custom?.name ?? s.courseTrack?.id ?? "",
      h.id,
    );
    const dx = a.dest.x - a.pos.x, dz = a.dest.z - a.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= Math.max(step, 0.5)) {
      a.trips++;
      a.dest = wanderDestination(a.home.x, a.home.z, seed, a.trips, ALIEN.wanderRadius);
    } else {
      a.pos.x += (dx / dist) * step;
      a.pos.z += (dz / dist) * step;
      a.yaw = Math.atan2(dx, dz);
    }
    a.phase += DT * 8;
    if (s.status !== "driving") return;
    if (
      Math.hypot(p.x - a.pos.x, p.z - a.pos.z) <= ALIEN.touch &&
      Math.abs(p.y - baseY) <= ALIEN.dy
    ) {
      m.contacts++;
      s.applyConfusion("alien");
    }
  }
  /** Flying UFO: cruises waypoints, zaps the truck in range for 40% + 2 parts. */
  private updateUfo(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const u = m.ufo!;
    const h = m.h;
    const groundY = h.y ?? 0;
    const cruiseY = groundY + UFO.cruiseHeight;
    const dx = u.dest.x - u.pos.x, dz = u.dest.z - u.pos.z;
    const dist = Math.hypot(dx, dz);
    const step = UFO.speed * DT;
    if (dist <= Math.max(step, 0.5)) {
      u.trips++;
      const seed = birthdayCardSeed(
        s.courseTrack?.custom?.name ?? s.courseTrack?.id ?? "",
        h.id,
      );
      u.dest = wanderDestination(u.home.x, u.home.z, seed, u.trips, UFO.wanderRadius);
    } else {
      u.pos.x += (dx / dist) * step;
      u.pos.z += (dz / dist) * step;
      u.yaw = Math.atan2(dx, dz);
    }
    u.pos.y = cruiseY;
    if (s.status !== "driving") return;
    const range = Math.hypot(p.x - u.pos.x, p.y - u.pos.y, p.z - u.pos.z);
    if (range <= UFO.laserRange && s.time >= u.nextZapAt) {
      u.nextZapAt = s.time + UFO.laserPeriod;
      u.beamUntil = s.time + UFO.laserDuration;
      u.beamTo = { x: p.x, y: p.y + 1, z: p.z };
      m.contacts++;
      s.applyHazardDamage("ufo", UFO.laserFraction, UFO.laserParts);
    }
  }
  /** Cave bat: perched until the truck nears, then flees; harmless. */
  private updateBat(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const b = m.bat!;
    if (b.fled || s.status !== "driving") return;
    const dx = p.x - m.h.x, dy = p.y - (m.h.y ?? 0), dz = p.z - m.h.z;
    if (Math.hypot(dx, dy, dz) <= BAT.fleeRadius) {
      b.fled = true;
      b.fledAt = s.time;
      b.fleeYaw = Math.atan2(-dx, -dz);
      m.contacts++;
    }
  }
  /** Straight speed tube: locked ride at 1.5x entry pace, shot out the end. */
  private updateSpeedTube(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const tube = m.tube!;
    const yaw = m.h.yaw ?? 0;
    const ax = Math.sin(yaw), az = Math.cos(yaw);
    const dx = p.x - m.h.x, dz = p.z - m.h.z;
    const along = dx * ax + dz * az;
    // Local x follows the same yaw frame as the solid() helper.
    const lateral = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    const dy = p.y - (m.h.y ?? 0);
    const inside =
      Math.abs(along) < SPEED_TUBE.length / 2 &&
      Math.abs(lateral) < SPEED_TUBE.radius &&
      Math.abs(dy) < SPEED_TUBE.radius;
    if (!inside) {
      if (tube.inside && along >= SPEED_TUBE.length / 2 && s.status === "driving") {
        // Out the end: shot onward, steering back immediately.
        const v = s.body.linvel();
        const pace = Math.hypot(v.x, v.z);
        const shot = Math.max(pace, tube.cruise, SPEED_TUBE.exitBurst);
        s.body.setLinvel({ x: ax * shot, y: v.y, z: az * shot }, true);
        s.damageEvents.push({
          source: "speed-tube",
          part: "chassis-front",
          time: s.time,
        });
      }
      tube.inside = false;
      return;
    }
    if (s.status !== "driving") return;
    const v = s.body.linvel();
    if (!tube.inside) {
      tube.inside = true;
      tube.cruise = Math.max(
        Math.hypot(v.x, v.z) * SPEED_TUBE.boost,
        SPEED_TUBE.minCruise,
      );
    }
    // Locked to the axis at cruise; lateral drift bleeds away.
    const alongV = v.x * ax + v.z * az;
    const latX = v.x - alongV * ax, latZ = v.z - alongV * az;
    const damp = Math.max(0, 1 - 8 * DT);
    s.body.setLinvel(
      {
        x: ax * tube.cruise + latX * damp,
        y: v.y,
        z: az * tube.cruise + latZ * damp,
      },
      true,
    );
  }
  /** Killer mailbox: shrink, parcel, post, wait, then a smoking burst. */
  private updateMailbox(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const mb = m.mailbox!;
    const baseY = m.h.y ?? 0;
    if (mb.started === undefined) {
      if (s.status !== "driving") return;
      const dx = p.x - m.h.x, dz = p.z - m.h.z;
      const dy = p.y - baseY;
      if (
        Math.hypot(dx, dz) > MAILBOX.sensorR ||
        dy < MAILBOX.sensorBase ||
        dy > MAILBOX.sensorTop
      )
        return;
      mb.started = s.time;
      mb.carFrom = { x: p.x, y: p.y, z: p.z };
      // Freeze the truck for the show; the script drives from here.
      s.body.setBodyType(R.RigidBodyType.KinematicPositionBased, true);
      s.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      s.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      m.contacts++;
      s.damageEvents.push({
        source: "mailbox",
        part: "chassis-front",
        time: s.time,
      });
      return;
    }
    if (mb.exploded) return;
    const t = s.time - mb.started;
    if (t >= MAILBOX.explode) {
      mb.exploded = true;
      // Scorched burst: every part detaches blackened and smoking, then the
      // chassis goes and the run wrecks like any cooked truck.
      const victims = [...s.parts.entries()].filter(
        ([id, part]) => !id.startsWith("chassis") && part.health > 0,
      );
      victims.forEach(([id, part], i) => {
        s.fireDamage(id, part.health);
        const body = s.parts.get(id)!.body!;
        const a = i * 2.4;
        const dir = new Vector3(Math.cos(a), 1.0, Math.sin(a)).normalize();
        const impulse = MAILBOX.burst * body.mass();
        body.applyImpulse(
          { x: dir.x * impulse, y: dir.y * impulse, z: dir.z * impulse },
          true,
        );
      });
      s.mailboxDeathPending = true;
      s.damage("chassis-front", 10000);
      s.damageEvents.push({
        source: "mailbox",
        part: "chassis-front",
        time: s.time,
      });
      return;
    }
    if (t >= MAILBOX.shrink) {
      // Parcel arc into the slot: freeze point, over the rim, down the slot.
      const k = Math.max(0, Math.min(1, (t - MAILBOX.shrink) / (MAILBOX.fly - MAILBOX.shrink)));
      const e = k * k * (3 - 2 * k);
      const from = mb.carFrom;
      const to = { x: m.h.x, y: baseY + 3.5, z: m.h.z };
      const mid = {
        x: (from.x + to.x) / 2,
        y: Math.max(from.y, to.y) + 4,
        z: (from.z + to.z) / 2,
      };
      const a = {
        x: from.x + (mid.x - from.x) * e,
        y: from.y + (mid.y - from.y) * e,
        z: from.z + (mid.z - from.z) * e,
      };
      const b = {
        x: mid.x + (to.x - mid.x) * e,
        y: mid.y + (to.y - mid.y) * e,
        z: mid.z + (to.z - mid.z) * e,
      };
      s.body.setTranslation(
        {
          x: a.x + (b.x - a.x) * e,
          y: a.y + (b.y - a.y) * e,
          z: a.z + (b.z - a.z) * e,
        },
        true,
      );
    }
  }
  /** Birthday candle: standing decor; knocked over, its tip burns like dragon fire. */
  private updateBirthdayCandle(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const body = m.body;
    const cd = m.candle!;
    if (!body) return;
    const t = body.translation();
    const up = new Vector3(0, 1, 0).applyQuaternion(
      new Quaternion().copy(body.rotation()),
    );
    const tipped =
      up.y < BIRTHDAY_CANDLE.tiltCos ||
      Math.hypot(t.x - m.h.x, t.z - m.h.z) > BIRTHDAY_CANDLE.displace;
    cd.tipped = tipped;
    if (!tipped) return;
    // Burning tip in world space, past the end of the fallen stick.
    const tip = new Vector3(0, BIRTHDAY_CANDLE.height / 2 + 0.4, 0)
      .applyQuaternion(new Quaternion().copy(body.rotation()))
      .add(new Vector3(t.x, t.y, t.z));
    if (
      Math.hypot(p.x - tip.x, p.z - tip.z) > BIRTHDAY_CANDLE.tipRadius ||
      Math.abs(p.y - tip.y) > BIRTHDAY_CANDLE.tipDy
    )
      return;
    // Same scorch path as dragon fire: per-part max-HP damage through
    // fireDamage in 50 ms ticks, plus a part break every 20% burned.
    cd.debt += DT;
    while (cd.debt >= BIRTHDAY_CANDLE.tick) {
      cd.debt -= BIRTHDAY_CANDLE.tick;
      s.inFlames = true;
      const f0 = s.fireDamageTaken;
      for (const part of s.partDefs) {
        const st = s.parts.get(part.id)!;
        if (st.body || st.health <= 0) continue;
        s.fireDamage(
          part.id,
          part.hp * BIRTHDAY_CANDLE.dps * BIRTHDAY_CANDLE.tick,
        );
      }
      cd.burned += s.fireDamageTaken - f0;
      m.contacts++;
      if (s.time - cd.lastEvent > 0.15) {
        cd.lastEvent = s.time;
        s.damageEvents.push({
          source: "birthday-candle",
          part: "chassis-front",
          time: s.time,
        });
      }
      while (
        cd.burned >=
        (cd.broken + 1) * BIRTHDAY_CANDLE.breakStep - 1e-9
      ) {
        cd.broken++;
        s.breakRandomPart("birthday-candle");
      }
    }
  }
  /** Helium balloon: string-hooks a random part, hauls the car up, pops, tumbles it. */
  private updateBalloon(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving" || !m.body) return;
    const b = m.balloon!;
    const head = m.body.translation();
    if (!b.hooked) {
      if (
        Math.hypot(p.x - head.x, p.z - head.z) > BALLOON.hookRadius ||
        p.y > head.y
      )
        return;
      const attached = s.partDefs.filter((d) => {
        const st = s.parts.get(d.id)!;
        return st.health > 0 && !st.body;
      });
      if (!attached.length) return;
      const def = attached[Math.floor(Math.random() * attached.length)];
      b.partId = def.id;
      b.hookLocal = { x: def.pos[0], y: def.pos[1], z: def.pos[2] };
      b.hooked = true;
      b.hookY = p.y;
      const hw = this.balloonHookWorld(m);
      b.ropeLen =
        Math.hypot(hw.x - head.x, hw.y - head.y, hw.z - head.z) +
        BALLOON.slack;
      m.contacts++;
      s.damage("chassis-front", 5);
      s.damageEvents.push({
        source: "helium-balloon",
        part: def.id,
        time: s.time,
      });
      return;
    }
    if (b.popped) return;
    if (p.y >= b.hookY + BALLOON.popHeight) {
      b.popped = true;
      b.popAt = s.time;
      // Pop: checked fall plus a hard spin; the tumble reads as rapid rotation.
      const v = s.body.linvel();
      s.body.setLinvel({ x: v.x * 0.25, y: 6, z: v.z * 0.25 }, true);
      s.body.setAngvel(
        { x: BALLOON.spin, y: BALLOON.spin * 0.35, z: -BALLOON.spin * 0.6 },
        true,
      );
      m.contacts++;
      s.damageEvents.push({
        source: "helium-balloon-pop",
        part: b.partId,
        time: s.time,
      });
      return;
    }
    // Taut string overrules the engine: haul the truck up to the balloon.
    const hook = this.balloonHookWorld(m);
    const dx = head.x - hook.x, dy = head.y - hook.y, dz = head.z - hook.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    if (d > b.ropeLen) {
      const v = BALLOON.dragSpeed / d;
      s.body.setLinvel({ x: dx * v, y: dy * v, z: dz * v }, true);
    }
  }
  /** Current world position of a balloon-hooked part. */
  balloonHookWorld(m: Mechanism) {
    const s = this.sim;
    const b = m.balloon!;
    const car = s.body.translation();
    const q = new Quaternion().copy(s.body.rotation());
    const w = new Vector3(b.hookLocal.x, b.hookLocal.y, b.hookLocal.z)
      .applyQuaternion(q)
      .add(new Vector3(car.x, car.y, car.z));
    return { x: w.x, y: w.y, z: w.z };
  }
  /** Bouncy castle: trampoline launch plus exactly one shaken-loose part per
   * bounce. Same arm gate (falling/stalled) and cooldown as slide trampolines. */
  private updateBouncyCastle(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    if (s.status !== "driving") return;
    const b = m.bouncy!;
    const sensor = m.colliders[0];
    if (!sensor) return;
    let touch = false;
    for (const state of s.parts.values()) {
      if (
        state.collider &&
        this.sim.world.intersectionPair(sensor, state.collider)
      ) {
        touch = true;
        break;
      }
    }
    if (!touch) return;
    m.contacts++;
    void p;
    const v = s.body.linvel();
    if (v.y < BOUNCY_CASTLE.armVy && s.time - b.lastBounce > BOUNCY_CASTLE.cooldown) {
      b.lastBounce = s.time;
      b.bounces++;
      s.body.setLinvel({ x: v.x, y: BOUNCY_CASTLE.bounce, z: v.z }, true);
      s.bounced = true;
      s.breakRandomPart("bouncy-castle");
    }
  }
  /** Birthday card: snap shut on overlap, telegraph, jump, squash the landing.
   * Riders who boarded the closed card launch skyward instead of jumping. */
  private updateBirthdayCard(m: Mechanism, p: R.Vector) {
    const s = this.sim;
    const c = m.card!;
    const h = m.h;
    const sc = h.scale ?? 1;
    const baseY = h.y ?? 0;
    const shifted = s.time + h.phase;
    const cycle = birthdayCardCycle(shifted);
    if (c.waiting) {
      if (c.done === cycle) return;
      c.done = cycle;
      const dest = s.cardLandings.choose(m, cycle);
      if (!dest) return;
      c.waiting = false;
      c.pos = dest;
      m.body!.setTranslation({ ...dest, y: baseY }, true);
      m.body!.setEnabled(true);
      return;
    }
    const jumping = birthdayCardLocal(shifted) >= BIRTHDAY_CARD.jumpAt;
    if (c.done !== cycle && c.planned !== cycle && (birthdayCardTelegraphing(shifted) || jumping)) {
      c.next = s.cardLandings.choose(m, cycle);
      c.planned = cycle;
    }
    if (jumping && c.done !== cycle) {
      c.done = cycle;
      const dest = c.next;
      c.next = undefined;
      // A moving object may enter the reserved space after the shadow appears.
      // Skip this jump instead of squashing a player at an unannounced spot.
      if (!dest || !s.cardLandings.clear(m, dest)) return;
      c.jumps++;
      // Riders stand on the closed card in its yaw frame when the jump fires.
      let launched = false;
      if (s.status === "driving") {
        const yaw = h.yaw ?? 0;
        const dx = p.x - c.pos.x, dz = p.z - c.pos.z;
        const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const half = BIRTHDAY_CARD.rideHalf * sc;
        const dy = p.y - baseY;
        if (
          Math.abs(across) <= half &&
          Math.abs(forward) <= half &&
          dy >= 0 &&
          dy <= BIRTHDAY_CARD.rideTop
        ) {
          const v = s.body.linvel();
          s.body.setLinvel({ x: v.x, y: BIRTHDAY_CARD.launch, z: v.z }, true);
          launched = true;
          m.contacts++;
          s.damageEvents.push({
            source: "birthday-card-launch",
            part: "chassis-front",
            time: s.time,
          });
        }
      }
      c.pos = dest;
      if (m.body)
        m.body.setTranslation({ x: dest.x, y: baseY, z: dest.z }, true);
      // The landing squashes ground-level overlap; the launched rider is exempt.
      if (!launched && s.status === "driving") {
        const dx = p.x - dest.x, dz = p.z - dest.z;
        const kill = BIRTHDAY_CARD.kill * sc;
        if (
          dx * dx + dz * dz <= kill * kill &&
          Math.abs(p.y - (baseY + 1.5 * sc)) <= BIRTHDAY_CARD.landDy * sc
        ) {
          m.contacts++;
          s.damage("chassis-front", 10000);
          s.damageEvents.push({
            source: "birthday-card",
            part: "chassis-front",
            time: s.time,
          });
        }
      }
    }
    // The snap shut squashes ground-level overlap, once per cycle.
    if (
      s.status === "driving" &&
      birthdayCardStriking(shifted) &&
      m.lastCycle !== cycle
    ) {
      const dx = p.x - c.pos.x, dz = p.z - c.pos.z;
      const kill = BIRTHDAY_CARD.kill * sc;
      if (
        dx * dx + dz * dz <= kill * kill &&
        Math.abs(p.y - (baseY + 1.5 * sc)) <= BIRTHDAY_CARD.landDy * sc
      ) {
        m.lastCycle = cycle;
        m.contacts++;
        s.damage("chassis-front", 10000);
        s.damageEvents.push({
          source: "birthday-card",
          part: "chassis-front",
          time: s.time,
        });
      }
    }
  }
  private updateStorm(m: Mechanism) {
    const s = this.sim, h = m.h;
    const frame = stormFrame(h, s.time);
    if (!frame.live) return;
    const a = canyonWorldPoint(h, stormMote(frame.pair * 2, s.time, h.beamWidth));
    const b = canyonWorldPoint(h, stormMote(frame.pair * 2 + 1, s.time, h.beamWidth));
    const centre = a.clone().lerp(b, 0.5);
    // Reject distant cells before crossing into Rapier for each car part.
    const p = s.body.translation();
    const halfLength = a.distanceTo(b) / 2;
    if (centre.distanceToSquared(p) > (halfLength + 10) ** 2) return;
    // The core can pass under a parked truck while the visible glow touches
    // its chassis. Only the live envelope burns, never the charge animation.
    const beam = new R.Capsule(halfLength, LIVE_GLOW_RADIUS);
    const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.sub(a).normalize());
    for (let i = 0; i < s.body.numColliders(); i++) {
      if (!s.body.collider(i).intersectsShape(beam, centre, rotation)) continue;
      m.contacts++;
      s.burnLaser();
      break;
    }
  }

  private updateSlime(m: Mechanism) {
    const s = this.sim, h = m.h, p = s.body.translation();
    const wet = h.splashes?.some((target, i) => {
      if (!Number.isFinite(target.y) || Math.abs(p.y - (h.y ?? 0) - target.y - 1.1) > 1.3) return false;
      const { radius } = slimeFrame(s.time, h.phase, i);
      if (!radius) return false;
      const at = canyonWorldPoint(h, new Vector3().copy(target));
      return Math.hypot(at.x - p.x, at.z - p.z) < radius + 0.65;
    });
    if (!wet) {
      m.slimeContact = undefined;
      return;
    }
    const v = s.body.linvel(), drag = Math.exp(-1.65 * DT);
    s.body.setLinvel({ x: v.x * drag, y: v.y, z: v.z * drag }, true);
    // Momentum can carry a car through the slick. Below 9 m/s the
    // corrosive film drains health in quarter-second ticks.
    if (Math.hypot(v.x, v.z) >= 9) return;
    if (m.slimeContact === undefined || s.time >= m.slimeContact + 0.25) {
      m.slimeContact = s.time;
      m.contacts++;
      s.applyHazardDamage(h.kind, 0.045);
    }
  }

  after() {
    const launched = this.gauntlet.after();
    const s = this.sim,
      p = s.body.translation();
    for (const m of this.mechanisms) {
      // Keep the visible aim current even outside an editor-defined hurtbox.
      if (m.h.kind === "kraken-tentacle")
        m.krakenYaw = krakenYaw(m.h, p, s.time, DT, m.krakenYaw);
      if(m.h.kind!=="boulder" && m.settings && (m.settings.enableHurtbox===false || !touches(m.settings,p))) continue;
      const h = m.h;
      if (h.kind === "laser-storm" || h.kind === "slime-volcano") {
        if (s.status !== "driving" || s.trackRun?.awaitingRespawn) continue;
        if (h.kind === "laser-storm") this.updateStorm(m);
        else this.updateSlime(m);
        continue;
      }
      if (isChocolateTrap(h.kind)) {
        if (s.status !== "driving" || s.trackRun?.awaitingRespawn) continue;
        let hit = false;
        s.world.intersectionPairsWith(m.colliders[0], other => {
          if (other.parent()?.handle === s.body.handle) hit = true;
        });
        if (hit) {
          m.contacts++;
          s.damage("chassis-front", 10000);
          s.damageEvents.push({ source: h.kind, part: "chassis-front", time: s.time });
        }
        continue;
      }
      if (h.kind === "gift-crusher") {
        // A custom hurtbox was already checked above. No solid collider or
        // breakable body, so ramming the boxes cannot disarm the mechanism.
        if (s.status !== "driving") continue;
        const pose = giftCrusherPose(s.time + h.phase);
        if (!pose.striking || pose.cycle === m.lastCycle) continue;
        if (!m.settings && !touches(h, p)) continue;
        m.contacts++;
        m.lastCycle = pose.cycle;
        const attached = s.partDefs.filter(d => !s.parts.get(d.id)?.body);
        s.damage("chassis-front", 10000);
        // Squeeze newly detached pieces out of the jaws, not into the boxes.
        const forwardX = Math.sin(h.yaw ?? 0), forwardZ = Math.cos(h.yaw ?? 0);
        for (const d of attached) {
          const body = s.parts.get(d.id)?.body;
          if (!body) continue;
          const at = body.translation();
          const along = (at.x - p.x) * forwardX + (at.z - p.z) * forwardZ;
          const kick = (along > 0 ? 1 : -1) * (5 + Math.abs(along));
          const mass = body.mass();
          body.applyImpulse({
            x: mass * kick * forwardX,
            y: mass * (6 + Math.max(0, at.y - p.y) * 2),
            z: mass * kick * forwardZ,
          }, true);
          body.setAngvel({ x: kick * forwardZ, y: 1, z: -kick * forwardX }, true);
        }
        s.damageEvents.push({ source: h.kind, part: "chassis-front", time: s.time });
        continue;
      }
      if (h.kind === "lime-chomper") {
        if (s.status !== "driving" || !limeJawPose(s.time + h.phase).striking) continue;
        const yaw = h.yaw ?? 0;
        const dx = p.x - h.x, dz = p.z - h.z;
        const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const y = p.y - (h.y ?? 0);
        if (Math.abs(across) <= LIME_JAW.halfWidth && forward >= LIME_JAW.back &&
            forward <= LIME_JAW.tip && y >= -0.5 && y <= 5.8) {
          m.contacts++;
          s.damage("chassis-front", 10000);
          s.damageEvents.push({ source: h.kind, part: "chassis-front", time: s.time });
        }
        continue;
      }
      if (isDinosaur(h.kind)) {
        this.attackWithDinosaur(m, h.kind, p);
        continue;
      }
      if (h.kind === "robot") {
        const shifted = s.time + h.phase;
        const cycle = Math.floor(shifted / SNAP_CYCLE);
        if (snapStriking(shifted) && cycle !== m.lastCycle) {
          const rdx = p.x - h.x,
            rdz = p.z - h.z;
          if (
            rdx * rdx + rdz * rdz <= ROBOT_STOMP_RADIUS * ROBOT_STOMP_RADIUS &&
            Math.abs(p.y - ((h.y ?? 0) + 1.5)) <= 4
          ) {
            m.lastCycle = cycle;
            m.contacts++;
            s.damage("chassis-front", ROBOT_STOMP_DAMAGE);
            s.damageEvents.push({
              source: h.kind,
              part: "chassis-front",
              time: s.time,
            });
          }
        }
        // Sweeping laser: 30% of current health per second of beam exposure,
        // applied in 100ms ticks to every attached part.
        const ldx = p.x - h.x, ldz = p.z - h.z;
        if (
          s.status === "driving" &&
          robotLaserFiring(shifted) &&
          Math.hypot(ldx, ldz) < ROBOT_LASER_RANGE &&
          Math.abs(p.y - ((h.y ?? 0) + 1.5)) <= 4
        ) {
          const bearing = Math.atan2(ldx, ldz) - (h.yaw ?? 0);
          const aim = robotLaserAngle(shifted);
          const err = Math.atan2(Math.sin(bearing - aim), Math.cos(bearing - aim));
          if (Math.abs(err) <= ROBOT_LASER_HALF_ANGLE) {
            const laser = m.laser ?? (m.laser = { debt: 0, lastEvent: -100 });
            laser.debt += DT;
            while (laser.debt >= ROBOT_LASER_TICK) {
              laser.debt -= ROBOT_LASER_TICK;
              for (const d of s.partDefs) {
                const st = s.parts.get(d.id)!;
                if (st.body || st.health <= 0) continue;
                s.damage(d.id, st.health * ROBOT_LASER_DPS * ROBOT_LASER_TICK);
              }
              m.contacts++;
              if (s.time - laser.lastEvent > 0.5) {
                laser.lastEvent = s.time;
                s.damageEvents.push({
                  source: h.kind,
                  part: "chassis-front",
                  time: s.time,
                });
              }
            }
          }
        }
        continue;
      }
      if (h.kind === "boulder") {
        this.rollBoulder(m, p);
        continue;
      }
      if (h.kind === "train") {
        this.rollTrain(m, p);
        continue;
      }
      if (h.kind === "cannon") {
        this.cannonBallHit(m);
        continue;
      }
      if (h.kind === "leaping-koi") {
        this.koiLeapHit(m, p);
        continue;
      }
      if (h.kind === "hanabi-mortar") {
        if (m.hanabi) this.hanabiBlast(m, p);
        continue;
      }
      if (h.kind === "bubble-geyser") {
        if (m.geyser) this.geyserBlast(m, p);
        continue;
      }
      if (h.kind === "spring-launcher") {
        if (m.spring) this.springBlast(m, p);
        continue;
      }
      if (h.kind === "toaster-launcher") {
        if (m.toaster) this.toasterBlast(m, p);
        continue;
      }
      if (h.kind === "glitch-mortar") {
        if (m.glitch) this.glitchBlast(m, p);
        continue;
      }
      if (h.kind === "scarab-mortar") {
        if (m.scarab) this.scarabBlast(m, p);
        continue;
      }
      if (h.kind === "petal-gust") {
        this.gustPush(m, p);
        continue;
      }
      if (h.kind === "windmill-sweeper") {
        this.sweeperCut(m, p);
        continue;
      }
      if (h.kind === "clockhand-sweeper") {
        this.clockhandCut(m, p);
        continue;
      }
      if (h.kind === "mixer-blade") {
        this.mixerCut(m, p);
        continue;
      }
      if (h.kind === "antivirus-sweeper") {
        this.antivirusCut(m, p);
        continue;
      }
      if (h.kind === "anubis-sweeper") {
        this.anubisCut(m, p);
        continue;
      }
      if (h.kind === "combine-harvester") {
        this.harvesterHit(m, p);
        continue;
      }
      if (h.kind === "farm-tractor") {
        this.tractorDraft(m, p);
        continue;
      }
      if (h.kind === "centipede-patrol") {
        this.centipedeCrawl(m, p);
        continue;
      }
      if (h.kind === "catapult") {
        this.catapultStoneHit(m);
        continue;
      }
      if (h.kind === "laser-grid") {
        this.laserGridHit(m, p);
        continue;
      }
      if (h.kind === "pelican") {
        this.updatePelican(m, p);
        continue;
      }
      if (h.kind === "anchor") {
        this.updateAnchor(m);
        continue;
      }
      if (h.kind === "ship") continue;
      if (h.kind === "glow-mushroom" || h.kind === "cloud-puff" ||
          h.kind === "firefly" || h.kind === "cave-fairy") {
        if (m.crushedAt !== undefined || Math.hypot(p.x - h.x, p.z - h.z) > 13) continue;
        const hit = m.colliders.some(c => {
          for (let i = 0; i < s.body.numColliders(); i++)
            if (s.world.intersectionPair(c, s.body.collider(i))) return true;
          return false;
        });
        if (hit) {
          m.crushedAt = s.time;
          m.contacts++;
          for (const c of m.colliders) c.setEnabled(false);
        }
        continue;
      }
      if (h.kind === "spider") {
        this.updateSpider(m, p);
        continue;
      }
      if (h.kind === "cave-caterpillar") {
        this.updateCaterpillar(m, p);
        continue;
      }
      if (h.kind === "cave-moth") {
        this.updateMoth(m, p);
        continue;
      }
      if (h.kind === "cave-bat") {
        this.updateBat(m, p);
        continue;
      }
      if (h.kind === "asteroid") {
        this.updateAsteroid(m, p);
        continue;
      }
      if (h.kind === "meteor") {
        this.updateMeteor(m, p);
        continue;
      }
      if (h.kind === "alien") {
        this.updateAlien(m, p);
        continue;
      }
      if (h.kind === "ufo") {
        this.updateUfo(m, p);
        continue;
      }
      if (h.kind === "birthday-candle") {
        this.updateBirthdayCandle(m, p);
        continue;
      }
      if (h.kind === "helium-balloon") {
        this.updateBalloon(m, p);
        continue;
      }
      if (h.kind === "birthday-card") {
        this.updateBirthdayCard(m, p);
        continue;
      }
      if (h.kind === "bouncy-castle") {
        this.updateBouncyCastle(m, p);
        continue;
      }
      if (h.kind === "speed-tube") {
        this.updateSpeedTube(m, p);
        continue;
      }
      if (h.kind === "mailbox") {
        this.updateMailbox(m, p);
        continue;
      }
      if (h.kind === "teeter-totter") continue;
      if (h.kind === "rocker") continue;
      const strike =
        DUNGEON_STRIKE[h.kind as keyof typeof DUNGEON_STRIKE];
      if (!strike) continue;
      const shifted = s.time + h.phase;
      const cycle = Math.floor(shifted / SNAP_CYCLE);
      if (!snapStriking(shifted) || cycle === m.lastCycle) continue;
      const dx = p.x - h.x,
        dz = p.z - h.z;
      if (h.kind === "kraken-tentacle") {
        if (shifted - cycle * SNAP_CYCLE < 1.89) continue;
        const yaw = m.krakenYaw!, x = Math.sin(yaw), z = Math.cos(yaw);
        const reach = Math.min(9.6, Math.max(0, dx * x + dz * z));
        if (Math.hypot(dx - reach * x, dz - reach * z) > 3.1 - reach * 0.15) continue;
      } else if (dx * dx + dz * dz > strike.radius * strike.radius) continue;
      // Same-story only: deck traps ignore the undercroft and vice versa.
      if (Math.abs(p.y - ((h.y ?? 0) + 1.5)) > 4) continue;
      m.lastCycle = cycle;
      m.contacts++;
      // Instantly lethal, like the chomp books: one shut trap wrecks the truck.
      s.damage("chassis-front", 10000);
      if (strike.slam > 0)
        s.body.applyImpulse(
          { x: 0, y: -s.body.mass() * strike.slam, z: 0 },
          true,
        );
      s.damageEvents.push({
        source: h.kind,
        part: "chassis-front",
        time: s.time,
      });
    }
    // Lit candles always burn: catching fire like a mild oil barrel.
    let candleExposure = 0;
    for (const m of this.mechanisms) {
      if (m.h.kind !== "candle") continue;
      if (Math.abs(p.y - ((m.h.y ?? 0) + 1)) > 3) continue;
      const cdx = p.x - m.h.x,
        cdz = p.z - m.h.z;
      if (cdx * cdx + cdz * cdz < 9) candleExposure++;
    }
    if (candleExposure > 0) {
      s.inFlames = true;
      for (const part of s.partDefs)
        s.fireDamage(part.id, part.hp * 0.01 * DT * candleExposure);
    }
    // Toybox road flames: drive-through burn patches at 40%/s.
    let flameExposure = 0;
    for (const m of this.mechanisms) {
      if (m.h.kind !== "road-flames") continue;
      if (Math.abs(p.y - ((m.h.y ?? 0) + 1)) > ROAD_FLAMES.dy) continue;
      const fdx = p.x - m.h.x,
        fdz = p.z - m.h.z;
      if (fdx * fdx + fdz * fdz < ROAD_FLAMES.radius * ROAD_FLAMES.radius)
        flameExposure++;
    }
    if (flameExposure > 0) {
      s.inFlames = true;
      for (const part of s.partDefs)
        s.fireDamage(
          part.id,
          part.hp * ROAD_FLAMES.dps * DT * flameExposure,
        );
    }
    return launched;
  }
  /**
   * Release every latched hazard and re-arm every proximity one-shot: a
   * respawned truck starts free and re-triggers hazards by approaching.
   * Patrols, cooldowns, timed debuffs, and checkpoint-triggered voyages
   * keep running; smashed props stay smashed.
   */
  resetLatchedHazards() {
    for (const m of this.mechanisms) {
      const a = m.anchor;
      if (m.h.kind === "anchor" && a) {
        a.fired = false;
        a.firedAt = 0;
        a.hookLocal = { x: 0, y: 0, z: 0 };
        a.ropeLen = 0;
        a.target = { x: m.h.x, z: m.h.z };
        a.dunkY = ANCHOR.sinkDepth;
        m.body?.setTranslation({ x: m.h.x, y: m.h.y ?? 0, z: m.h.z }, true);
      }
      const b = m.balloon;
      if (m.h.kind === "helium-balloon" && b) {
        b.hooked = false;
        b.hookLocal = { x: 0, y: 0, z: 0 };
        b.partId = "";
        b.hookY = 0;
        b.ropeLen = 0;
        b.popped = false;
        b.popAt = 0;
        m.body?.setTranslation(
          { x: m.h.x, y: (m.h.y ?? 0) + BALLOON.floatHeight, z: m.h.z },
          true,
        );
      }
      if (m.h.kind === "boulder" && m.body) {
        m.triggered = false;
        m.body.setTranslation(
          { x: m.h.x, y: (m.h.y ?? 0) + BOULDER.radius + 0.02, z: m.h.z },
          true,
        );
        m.body.setRotation(
          new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), m.h.yaw ?? 0),
          true,
        );
        m.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        m.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        m.body.sleep();
      }
      if (m.h.kind === "train" && m.train && m.body) {
        m.train.launchedAt = undefined;
        const yaw = m.h.yaw ?? 0;
        const dx = Math.cos(yaw), dz = -Math.sin(yaw);
        m.body.setTranslation(
          {
            x: m.h.x - dx * TRAIN.range,
            y: (m.h.y ?? 0) + TRAIN.height / 2,
            z: m.h.z - dz * TRAIN.range,
          },
          true,
        );
      }
      // Ships keep their voyage: checkpoint progress persists across lives,
      // so a checkpoint-triggered sailing stays sailed. Resetting here would
      // pop the hull home only for it to re-sail on the next step.
      if (m.h.kind === "cave-bat" && m.bat) {
        m.bat.fled = false;
        m.bat.fledAt = 0;
        m.bat.fleeYaw = m.h.yaw ?? 0;
      }
      if (m.h.kind === "mailbox" && m.mailbox) {
        m.mailbox.started = undefined;
        m.mailbox.exploded = false;
        m.mailbox.carFrom = { x: 0, y: 0, z: 0 };
      }
      if (m.h.kind === "speed-tube" && m.tube) m.tube.inside = false;
    }
  }
  snapshot() {
    return {
      hazards: this.mechanisms.map((m) => {
        const machine = this.gauntlet.inspect(m.h.id);
        const bodyPos =
          m.h.kind === "anchor" || m.h.kind === "ship"
            ? m.body?.translation()
            : undefined;
        const entry: {
          id: string;
          kind: string;
          x: number;
          z: number;
          colliders: number;
          contacts: number;
          striking: boolean;
          perch?: number;
          flying?: boolean;
          yaw?: number;
          fired?: boolean;
          departed?: boolean;
          hunting?: boolean;
          tubed?: boolean;
          posted?: boolean;
          exploded?: boolean;
          tipped?: boolean;
          hooked?: boolean;
          popped?: boolean;
          bounces?: number;
          jumps?: number;
          telegraphing?: boolean;
          tilt?: number;
          trips?: number;
          piles?: number;
          fled?: boolean;
        } = {
          id: m.h.id,
          kind: m.h.kind,
          x: machine?.x ?? bodyPos?.x ?? m.pelican?.pos.x ?? m.card?.pos.x ?? m.caterpillar?.pos.x ?? m.moth?.pos.x ?? m.h.x,
          z: machine?.z ?? bodyPos?.z ?? m.pelican?.pos.z ?? m.card?.pos.z ?? m.caterpillar?.pos.z ?? m.moth?.pos.z ?? m.h.z,
          colliders: m.colliders.length + (machine?.colliders ?? 0),
          contacts: machine?.contacts ?? m.contacts,
          striking: machine?.striking ?? (m.h.kind === "gift-crusher"
            ? giftCrusherPose(this.sim.time + m.h.phase).striking
            : m.h.kind === "lime-chomper"
            ? limeJawPose(this.sim.time + m.h.phase).striking
            : isDinosaur(m.h.kind)
              ? !!m.bite && dinosaurPose(this.sim.time - m.bite.started).striking
              : m.h.kind === "pelican"
                ? !!m.pelican?.bite &&
                  pelicanPose(this.sim.time - m.pelican.bite.started).striking
                : m.h.kind === "anchor"
                  ? !!m.anchor?.fired
                  : m.h.kind === "ship"
                    ? m.ship?.departedAt !== undefined &&
                      shipSailed(m.ship.departedAt, this.sim.time) < SHIP.distance
                    : m.h.kind === "spider"
                      ? !!m.spider?.hunting
                      : m.h.kind === "birthday-candle"
                        ? !!m.candle?.tipped
                        : m.h.kind === "helium-balloon"
                          ? !!m.balloon?.hooked && !m.balloon.popped
                        : m.h.kind === "birthday-card"
                          ? birthdayCardStriking(this.sim.time + m.h.phase)
                          : isMystic(m.h.kind)
                            ? false
                            : m.h.kind === "speed-tube"
                        ? !!m.tube?.inside
                        : m.h.kind === "mailbox"
                          ? m.mailbox?.started !== undefined && !m.mailbox.exploded
                          : m.h.kind === "teeter-totter"
                            ? false
                            : m.h.kind === "windmill-sweeper"
                              ? sweeperBladeDown(this.sim.time + (m.h.delay ?? m.h.phase))
                            : m.h.kind === "clockhand-sweeper"
                              ? clockhandBladeDown(this.sim.time + (m.h.delay ?? m.h.phase))
                            : m.h.kind === "mixer-blade"
                              ? mixerBladeDown(this.sim.time + (m.h.delay ?? m.h.phase))
                            : m.h.kind === "antivirus-sweeper"
                              ? antivirusBladeDown(this.sim.time + (m.h.delay ?? m.h.phase))
                            : m.h.kind === "anubis-sweeper"
                              ? anubisBladeDown(this.sim.time + (m.h.delay ?? m.h.phase))
                              : m.h.kind === "combine-harvester"
                                ? true
                                : m.h.kind === "farm-tractor"
                                  ? true
                                  : m.h.kind === "leaping-koi"
                              ? koiLeapPose(this.sim.time + (m.h.delay ?? m.h.phase)).active
                              : m.h.kind === "hanabi-mortar"
                                ? m.hanabi?.pending !== null && m.hanabi?.pending !== undefined
                              : m.h.kind === "bubble-geyser"
                                ? m.geyser?.pending !== null && m.geyser?.pending !== undefined
                              : m.h.kind === "spring-launcher"
                                ? m.spring?.pending !== null && m.spring?.pending !== undefined
                              : m.h.kind === "toaster-launcher"
                                ? m.toaster?.pending !== null && m.toaster?.pending !== undefined
                              : m.h.kind === "glitch-mortar"
                                ? m.glitch?.pending !== null && m.glitch?.pending !== undefined
                              : m.h.kind === "scarab-mortar"
                                ? m.scarab?.pending !== null && m.scarab?.pending !== undefined
                              : m.h.kind === "centipede-patrol"
                                ? true
                                : m.h.kind === "petal-gust"
                                  ? petalGustBlowing(this.sim.time + (m.h.delay ?? m.h.phase))
                                  : snapStriking(this.sim.time + m.h.phase)),
        };
        if (m.pelican) {
          entry.perch = m.pelican.index;
          entry.flying = m.pelican.phase !== "guard";
          entry.yaw = m.pelican.yaw;
        }
        if (m.anchor) entry.fired = m.anchor.fired;
        if (m.ship) entry.departed = m.ship.departedAt !== undefined;
        if (m.spider) {
          entry.x = m.spider.pos.x;
          entry.z = m.spider.pos.z;
          entry.hunting = m.spider.hunting;
        }
        if (m.tube) entry.tubed = m.tube.inside;
        if (m.mailbox) {
          entry.posted = m.mailbox.started !== undefined;
          entry.exploded = m.mailbox.exploded;
        }
        if (m.candle) entry.tipped = m.candle.tipped;
        if (m.balloon) {
          entry.hooked = m.balloon.hooked;
          entry.popped = m.balloon.popped;
        }
        if (m.bouncy) entry.bounces = m.bouncy.bounces;
        if (m.card) {
          entry.jumps = m.card.jumps;
          entry.telegraphing = m.card.next !== undefined;
        }
        if (m.caterpillar) entry.trips = m.caterpillar.trips;
        if (m.moth) {
          entry.trips = m.moth.trips;
          entry.piles = m.moth.piles.length;
        }
        if (m.bat) entry.fled = m.bat.fled;
        if (m.h.kind === "teeter-totter")
          entry.tilt =
            TEETER.restTilt +
            TEETER.amp *
              Math.sin(
                ((this.sim.time + m.h.phase) / TEETER.period) * Math.PI * 2,
              );
        return entry;
      }),
    };
  }
}
