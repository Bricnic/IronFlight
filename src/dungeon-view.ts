import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { CHOCOLATE, chocolatePose, isChocolateTrap, type ChocolateTrap } from "./chocolate-traps";
import { buildGiftCrusher } from "./gift-crusher-view";
import { markObjectHelp } from "./object-help";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { pbr } from "./materials";
import {
  ANCHOR,
  DINOSAUR_BITE,
  snapOpenness,
  limeJawPose,
  PELICAN,
  ROBOT_LASER_RANGE,
  robotLaserAngle,
  robotLaserFiring,
  ROCKER,
  BOULDER,
  ASTEROID,
  type DungeonHazard,
} from "./dungeon-hazards";
import { isBayDecor, isBayHazard, isCandyDecor, isCandyLethal, isChristmasDecor, isChristmasLethal, isClockworkDecor, isClockworkHazard, isDigitalDecor, isDigitalHazard, isEgyptDecor, isEgyptHazard, isKitchenDecor, isKitchenHazard, isCloudDecor, isCloudHazard, isDinosaur, isFarmDecor, isFarmHazard, isGauntletMachine, isInsectDecor, isInsectHazard, isMedievalDecor, isMedievalHazard, isNeonDecor, isNeonHazard, isSakuraDecor, isSakuraHazard, isUnderwaterDecor, isUnderwaterHazard, isSweetDream, isWinterDream, isSpookyDream, isToyboxDream, isStuntDream, isIndustrialDream, isOutdoorDream, isTempleDecor, isWestDecor, isWestHazard } from "./custom-level";
import { buildDinosaur, dinosaurAimPitch, poseDinosaur } from "./dinosaur-view";
import { buildAnchor, buildPelican, buildShip, layAnchorChain, posePelican } from "./shipyard-view";
import { buildSpider, poseSpider } from "./hollow-view";
import { buildBat, buildCaterpillar, buildFairy, buildFirefly, buildMoth, buildMushroom, poseBat, poseCaterpillar, poseFairy, poseFirefly, poseMoth, poseMushroom } from "./mystic-view";
import { buildAlien, buildAsteroid, buildHabitatDome, buildMeteor, buildMoonRock, buildSatelliteDish, buildSolarPanel, buildSpaceCrate, buildStationPillar, buildStationTower, buildUfo, poseAlien, poseAsteroid, poseMeteor, poseUfo } from "./space-view";
import { buildMailbox, buildSpeedTube, buildTeeterTotter, poseMailbox } from "./screwball-view";
import { buildBalloon, buildBirthdayCandle, buildBirthdayCake, buildBirthdayCard, buildBouncyCastle, buildCandleFlame, poseBalloon, poseBirthdayCard } from "./birthday-view";
import { buildLimeChomper } from "./toy-track-view";
import { buildLaserStorm, buildSlimeVolcano } from "./canyon-view";
import { buildGauntletMachine } from "./gauntlet-view";
import { buildFlagpole, buildGuidedPipe } from "./guided-pipe-view";
import { buildCandyDecor } from "./candy-view";
import { buildSweetDream, poseSweetDream } from "./sweet-dream-view";
import { buildWinterDream, poseWinterDream } from "./winter-dream-view";
import { buildSpookyDream, poseSpookyDream } from "./spooky-dream-view";
import { buildToyboxDream, poseToyboxDream } from "./toybox-dream-view";
import { buildStuntDream, poseStuntDream } from "./stunt-dream-view";
import { buildIndustrialDream, poseIndustrialDream } from "./industrial-dream-view";
import { buildOutdoorDream, poseOutdoorDream } from "./outdoor-dream-view";
import { buildTempleDecor, poseTempleDecor } from "./temple-view";
import { TRAIN_WHEEL_R, buildWestDecor, buildWestHazard, poseWestDecor } from "./west-view";
import { buildBayDecor, buildBayHazard, poseBayDecor, poseBayHazard } from "./bay-view";
import { buildCloudDecor, buildCloudHazard, poseCloudDecor } from "./cloud-view";
import { buildMedievalDecor, buildMedievalHazard, poseMedievalDecor } from "./medieval-view";
import { buildNeonDecor, buildNeonHazard, poseNeonDecor } from "./neon-view";
import { buildSakuraDecor, buildSakuraHazard, poseSakuraDecor } from "./sakura-view";
import { buildFarmDecor, buildFarmHazard, poseFarmDecor } from "./farm-view";
import { buildUnderwaterDecor, buildUnderwaterHazard, poseUnderwaterDecor } from "./underwater-view";
import { buildInsectDecor, buildInsectHazard, poseInsectDecor } from "./insect-view";
import { buildClockworkDecor, buildClockworkHazard, poseClockworkDecor } from "./clockwork-view";
import { buildKitchenDecor, buildKitchenHazard, poseKitchenDecor } from "./kitchen-view";
import { buildDigitalDecor, buildDigitalHazard, poseDigitalDecor } from "./digital-view";
import { buildEgyptDecor, buildEgyptHazard, poseEgyptDecor } from "./egypt-view";
import { BUBBLE_GEYSER, CATAPULT, CENTIPEDE, EEL_ARC, FROG_GULP, GLITCH_LAUNCHER, HANABI, HARVESTER, LEAPING_KOI, PETAL_GUST, SCARAB_LAUNCHER, SPRING_LAUNCHER, STORM, TOASTER_LAUNCHER, TRACTOR, TRAIN, anubisAngle, antivirusAngle, centipedeLane, clockhandAngle, harvesterLane, koiLeapPose, laserGridLit, mixerAngle, petalGustBlowing, sweeperAngle, tractorLane } from "./dungeon-hazards";
import { buildChristmasDecor } from "./christmas-view";
import { buildCandyLethal, poseCandyLethal } from "./candy-lethal-view";
import { buildChristmasLethal, poseChristmasLethal } from "./christmas-lethal-view";
import { assignCandleLights, buildCandleLightPool, CANDLE_LIGHT_COUNT, type CandleSource } from "./candle-lights";
import { assignMysticLights, buildMysticLightPool, MYSTIC_SOURCE_COLORS, type MysticSource } from "./mystic-lights";
import type { Simulation } from "./simulation";

const standard = (color: number, metalness = 0.15, roughness = 0.55) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
type Model = {
  h: DungeonHazard;
  root: T.Group;
  /** Animated pivots, driven by snapOpenness in update(). */
  pivots: T.Group[];
  triangles: number;
  dinosaur?: ReturnType<typeof buildDinosaur>;
  machine?: ReturnType<typeof buildGauntletMachine>;
  giftCrusher?: ReturnType<typeof buildGiftCrusher>;
  chocolate?: (time: number) => void;
  laser?: T.Group;
  pelican?: ReturnType<typeof buildPelican>;
  anchor?: ReturnType<typeof buildAnchor>;
  spider?: ReturnType<typeof buildSpider>;
  mailbox?: ReturnType<typeof buildMailbox>;
  balloon?: ReturnType<typeof buildBalloon>;
  card?: ReturnType<typeof buildBirthdayCard>;
  caterpillar?: ReturnType<typeof buildCaterpillar>;
  moth?: ReturnType<typeof buildMoth>;
  asteroid?: ReturnType<typeof buildAsteroid>;
  meteor?: ReturnType<typeof buildMeteor>;
  alien?: ReturnType<typeof buildAlien>;
  ufo?: ReturnType<typeof buildUfo>;
  bat?: ReturnType<typeof buildBat>;
  mushroom?: ReturnType<typeof buildMushroom>;
  fairy?: ReturnType<typeof buildFairy>;
  firefly?: ReturnType<typeof buildFirefly>;
};
/** Authoring primitives are merged per material and moving assembly after construction. */
function consolidate(root: T.Group) {
  for (const child of root.children.filter((c) => c instanceof T.Group))
    consolidate(child as T.Group);
  const batches = new Map<T.Material, T.Mesh[]>();
  for (const c of root.children)
    if (
      c instanceof T.Mesh &&
      !c.userData.animate &&
      !Array.isArray(c.material)
    ) {
      const batch = batches.get(c.material) ?? [];
      batch.push(c);
      batches.set(c.material, batch);
    }
  for (const [mat, meshes] of batches) {
    if (meshes.length < 2) continue;
    const pieces = meshes.map((m) => {
      m.updateMatrix();
      return (
        m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      ).applyMatrix4(m.matrix);
    });
    const geometry = mergeGeometries(pieces, false);
    pieces.forEach((g) => g.dispose());
    if (!geometry) continue;
    const merged = new T.Mesh(geometry, mat);
    merged.castShadow = true;
    merged.receiveShadow = true;
    root.add(merged);
    for (const m of meshes) {
      root.remove(m);
      m.geometry.dispose();
    }
  }
}
const labelMessages: Record<string, [string, string]> = {
  hands: ["STONE CLAP", "TIMED CRUSH / DRIVE BETWEEN"],
  scissors: ["GIANT SNIP", "TIMED BLADES / DRIVE BETWEEN"],
  clippers: ["CRUSH CLIP", "TIMED JAWS / DRIVE BETWEEN"],
  cup: ["SQUISH CUP", "TIMED SQUASH / DRIVE BETWEEN"],
  "road-flames": ["ROAD FLAMES", "BURNING PITCH / DRIVE THROUGH FAST"],
  clip: ["BAG CLIP", "LETHAL SNAP / CROSS WHEN FLAT"],
  flagpole: ["FLAG POLE", "RIDE UP / KNOCK THE FLAG"],
  robot: ["SCRAP BOT", "SWEEPING LASER / TIME THE STOMP"],
  "lime-chomper": ["LIME CHOMPER", "CROSS WHEN THE JAWS ARE OPEN"],
  boulder: ["BOULDER DASH", "ROLLS WHEN CLOSE / SLOW OR DODGE"],
  train: ["IRON HORSE", "THUNDERS THROUGH ONCE / CROSS FIRST"],
  cannon: ["CANNON BATTERY", "FIRES DOWNRANGE / TIME THE GAPS"],
  "kraken-tentacle": ["KRAKEN", "DODGE AS THE ARM FALLS"],
  "storm-cloud": ["STORM CELL", "TWO STRIKES / AVOID THE SHADOW"],
  catapult: ["SIEGE ENGINE", "LOBS STONES / MIND THE SHADOW"],
  "laser-grid": ["LASER GRID", "BEAMS CYCLE / CROSS WHEN DARK"],
  "leaping-koi": ["LEAPING KOI", "ARCS ACROSS / TIME THE SPLASH"],
  "hanabi-mortar": ["HANABI MORTAR", "SHELLS LAND ON THE RING / CLEAR OUT"],
  "torii-slammer": ["TORII SLAMMER", "BEAM DROPS / CROSS WHEN RAISED"],
  "petal-gust": ["PETAL GUST", "SHOVES WHEN BLOOMING / BRACE OR WAIT"],
  "windmill-sweeper": ["WINDMILL", "BLADES SWEEP / CROSS BETWEEN SWINGS"],
  "combine-harvester": ["HARVESTER", "PATROLS THE LANE / TIME THE GAP"],
  "pitchfork-slammer": ["PITCHFORK", "TINES DROP / CROSS WHEN RAISED"],
  "farm-tractor": ["TRACTOR", "DRAFT BEHIND FOR BOOST / DO NOT TOUCH"],
  "clam-snapper": ["CLAM SNAPPER", "SHELL SLAMS / CROSS WHEN OPEN"],
  "flytrap-snapper": ["FLYTRAP", "JAWS SLAM / CROSS WHEN OPEN"],
  "frog-gulp": ["FROG GULP", "TONGUE EVERY 6S / KEEP MOVING"],
  "centipede-patrol": ["CENTIPEDE", "CRAWLS THE LANE / DO NOT TOUCH"],
  "pendulum-swinger": ["PENDULUM", "BOB SWEEPS / CROSS WHEN ASIDE"],
  "clockhand-sweeper": ["CLOCKHAND", "HANDS SWEEP / CROSS BETWEEN SWINGS"],
  "spring-launcher": ["SPRING LAUNCHER", "COGS LAND ON THE RING / CLEAR OUT"],
  "rolling-pin": ["ROLLING PIN", "PIN SWEEPS / CROSS WHEN ASIDE"],
  "mixer-blade": ["MIXER BLADE", "BEATERS SWEEP / CROSS BETWEEN SWINGS"],
  "toaster-launcher": ["TOASTER LAUNCHER", "TOAST LANDS ON THE RING / CLEAR OUT"],
  "firewall-gate": ["FIREWALL GATE", "FIREWALL SWEEPS / CROSS WHEN ASIDE"],
  "antivirus-sweeper": ["ANTIVIRUS SWEEPER", "SENSORS SWEEP / CROSS BETWEEN SWINGS"],
  "glitch-mortar": ["GLITCH MORTAR", "PACKETS LAND ON THE RING / CLEAR OUT"],
  "sandstone-crusher": ["SANDSTONE CRUSHER", "SLAB SLAMS / CROSS WHEN RAISED"],
  "anubis-sweeper": ["ANUBIS SWEEPER", "KHOPESH SWEEPS / CROSS BETWEEN SWINGS"],
  "scarab-mortar": ["SCARAB MORTAR", "SWARMS LAND ON THE RING / CLEAR OUT"],
  "eel-arc": ["EEL ARC", "SHOCK EVERY 6S / KEEP MOVING"],
  "bubble-geyser": ["BUBBLE GEYSER", "BURSTS LAND ON THE RING / CLEAR OUT"],
  spider: ["WEB SPINNER", "STICKY SILK / RUNS YOU DOWN"],
  "cave-caterpillar": ["CAVE CATERPILLAR", "GIANT CRAWLER / TOUCH IS VENOM"],
  "cave-moth": ["DUST MOTH", "GREEN SPRINKLES / DODGE THE DUST"],
  "cave-bat": ["CAVE BAT", "HARMLESS / SPOOKS WHEN CLOSE"],
  asteroid: ["ASTEROID", "TUMBLING ROCK / LETHAL ON TOUCH"],
  meteor: ["METEOR", "CRASHES DOWN / LETHAL ON TOUCH"],
  alien: ["SPACE ALIEN", "WANDERS / TOUCH CONFUSES"],
  ufo: ["UFO", "ZAPS TRUCKS IN RANGE / 40% + 2 PARTS"],
  "glow-mushroom": ["GLOWCAP", "CAVE LIGHT / LOVELY AND HARMLESS"],
  "cave-fairy": ["CAVE FAIRY", "CAVE LIGHT / LOVELY AND HARMLESS"],
  firefly: ["FIREFLY", "CAVE LIGHT / LOVELY AND HARMLESS"],
  "speed-tube": ["SPEED TUBE", "NO STEERING / 1.5X OUT"],
  "teeter-totter": ["TEETER-TOTTER", "TIMED CROSSING / MIND THE GAP"],
  mailbox: ["EVIL MAILBOX", "DO NOT TOUCH / SERIOUSLY"],
  "gift-crusher": ["DEVIL GIFTS", "FLASHING EYES / CLEAR THE CENTER"],
  "birthday-candle": ["BIRTHDAY CANDLE", "KNOCK IT OVER / MIND THE FLAME"],
  "helium-balloon": ["HELIUM BALLOON", "HOOKS A PART / HOLD ON TIGHT"],
  "birthday-card": ["BIRTHDAY CARD", "JUMPS WHEN IT OPENS / RIDE IT TO FLY"],
  "bouncy-castle": ["BOUNCY CASTLE", "TRAMPOLINE LAUNCH / COSTS A PART"],
  "birthday-cake-grand": ["GRAND BIRTHDAY CAKE", "DRIVE THE TIERS / MIND THE CHERRY"],
  "birthday-cake-table": ["TABLE BIRTHDAY CAKE", "DRIVE THE TIERS / MIND THE CHERRY"],
  pelican: ["HARBOUR PELICAN", "GUARDS 3 PERCHES / MIND THE BILL"],
  anchor: ["DECK ANCHOR", "HOOKS TRUCKS / DUNKS THEM"],
  ship: ["DEPARTING FERRY", "SAILS ON THE GATES / CATCH IT"],
  "jawbreaker-crusher": ["JAWBREAKER CRUSHER", "TIMED CRUSH / DRIVE BETWEEN"],
  "candy-snap-jaws": ["CANDY SNAP JAWS", "TIMED BITE / DRIVE BETWEEN"],
  "gummy-vice": ["GUMMY VICE", "TIMED SQUEEZE / DRIVE BETWEEN"],
  "peppermint-slammer": ["PEPPERMINT SLAMMER", "TIMED STAMP / DRIVE BETWEEN"],
  "taffy-snapper": ["TAFFY SNAPPER", "TIMED SNAP / DRIVE BETWEEN"],
  "licorice-shears": ["LICORICE SHEARS", "TIMED BLADES / DRIVE BETWEEN"],
  "sugar-chomper": ["SUGAR CHOMPER", "TIMED BITE / DRIVE BETWEEN"],
  "caramel-crusher": ["CARAMEL CRUSHER", "TIMED PRESS / DRIVE BETWEEN"],
  "christmas-nutcracker": ["NUTCRACKER", "TIMED CRUSH / DRIVE BETWEEN"],
  "christmas-ice-vice": ["ICE VICE", "TIMED SQUEEZE / DRIVE BETWEEN"],
  "christmas-toy-chomper": ["TOY CHOMPER", "TIMED BITE / DRIVE BETWEEN"],
  "christmas-yeti-jaws": ["YETI JAWS", "TIMED BITE / DRIVE BETWEEN"],
  "christmas-ornament-slammer": ["ORNAMENT SLAMMER", "TIMED STAMP / DRIVE BETWEEN"],
  "christmas-sleigh-crusher": ["SLEIGH CRUSHER", "TIMED PRESS / DRIVE BETWEEN"],
  "christmas-icicle-shears": ["ICICLE SHEARS", "TIMED BLADES / DRIVE BETWEEN"],
  "christmas-tinsel-snapper": ["TINSEL SNAPPER", "TIMED SNAP / DRIVE BETWEEN"],
};
/** Upright billboard label anchored above the model at the given local height. */
export function buildDungeonLabel(h: DungeonHazard, topY: number): T.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#141b20";
  ctx.fillRect(0, 0, 768, 192);
  ctx.strokeStyle = "#ecb34e";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 756, 180);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd28d";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText(labelMessages[h.kind][0], 384, 76);
  ctx.fillStyle = "#eef0e4";
  ctx.font = "bold 23px sans-serif";
  ctx.fillText(labelMessages[h.kind][1], 384, 133);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  const label = new T.Sprite(
    new T.SpriteMaterial({ map: tex, depthTest: true }),
  );
  label.scale.set(6, 1.5, 1);
  label.position.set(0, topY, 0);
  return markObjectHelp(label);
}
const boneMat = () =>
  new T.MeshStandardMaterial({
    color: 0xd8c9a8,
    metalness: 0.05,
    roughness: 0.6,
  });
/** Fine horizontal streaks for brushed steel; stub-safe (fillRect only). */
function brushedTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const w =
      Math.sin(y * 12.9898) * 43758.5453 +
      Math.sin(y * 3.7) * 12543.21;
    const v = 118 + Math.floor(36 * (w - Math.floor(w)));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
const brushedSteel = (color: number) => {
  const mat = new T.MeshStandardMaterial({
    color,
    metalness: 0.9,
    roughness: 0.55,
    roughnessMap: brushedTexture(),
  });
  return mat;
};
const darkMat = () =>
  new T.MeshStandardMaterial({ color: 0x14161c, roughness: 0.9 });
/** A bare skull about 0.9 wide; shared by the skull prop and skeletons. */
export function buildSkullMesh(scale = 1) {
  const group = new T.Group();
  const bone = boneMat(),
    dark = darkMat();
  const add = (
    geometry: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const cranium = add(new T.SphereGeometry(0.42, 28, 20), bone, 0, 0.08, 0);
  cranium.scale.set(1, 0.92, 1.05);
  add(new T.BoxGeometry(0.42, 0.3, 0.3), bone, 0, -0.18, 0.3);
  add(new T.BoxGeometry(0.36, 0.14, 0.26), bone, 0, -0.38, 0.28);
  for (const side of [-1, 1])
    add(new T.SphereGeometry(0.115, 16, 12), dark, side * 0.17, 0.1, 0.36);
  const nose = add(new T.ConeGeometry(0.06, 0.14, 4), dark, 0, -0.12, 0.44);
  nose.rotation.x = Math.PI;
  for (let i = 0; i < 4; i++)
    add(
      new T.BoxGeometry(0.07, 0.1, 0.03),
      bone,
      -0.12 + i * 0.08,
      -0.3,
      0.44,
    );
  group.scale.setScalar(scale);
  return group;
}
/** A standing skeleton about 2.6 tall; decor inside cages and jail cells. */
export function buildSkeletonMesh(scale = 1) {
  const group = new T.Group();
  const bone = boneMat();
  const add = (
    geometry: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new T.Mesh(geometry, bone);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const skull = buildSkullMesh(0.9);
  skull.position.set(0, 2.5, 0);
  group.add(skull);
  add(new T.CylinderGeometry(0.1, 0.12, 1.3, 12), 0, 1.7, 0);
  for (let i = 0; i < 3; i++) {
    const rib = add(
      new T.TorusGeometry(0.5 - i * 0.05, 0.07, 8, 20, Math.PI * 1.5),
      0,
      2.2 - i * 0.22,
      0,
    );
    rib.rotation.set(0, 0, Math.PI * 0.75);
  }
  add(new T.BoxGeometry(0.52, 0.24, 0.3), 0, 0.95, 0);
  for (const side of [-1, 1]) {
    const arm = add(
      new T.CylinderGeometry(0.07, 0.08, 1.15, 10),
      side * 0.62,
      1.75,
      0,
    );
    arm.rotation.z = side * 0.12;
    const hand = add(new T.SphereGeometry(0.11, 10, 8), side * 0.7, 1.15, 0);
    hand.scale.set(0.8, 1.2, 0.8);
    const leg = add(
      new T.CylinderGeometry(0.09, 0.1, 0.85, 10),
      side * 0.2,
      0.42,
      0,
    );
    leg.rotation.z = -side * 0.05;
    add(new T.BoxGeometry(0.16, 0.1, 0.34), side * 0.22, 0.05, 0.06);
  }
  group.scale.setScalar(scale);
  return group;
}
function buildHandClaw(
  bone: T.Material,
  spreadY: number,
  spreadZ: number,
): T.Group {
  // Three chained knuckle segments with an increasing downward curl.
  const claw = new T.Group();
  let parent: T.Object3D = claw;
  let length = 1.5;
  const segs: [number, number][] = [
    [0.42, 1.5],
    [0.3, 1.25],
    [0.18, 1.0],
  ];
  for (const [i, [radius, len]] of segs.entries()) {
    const joint = new T.Group();
    joint.position.set(i === 0 ? 0 : length, 0, 0);
    joint.rotation.z = -0.18 - i * 0.16;
    joint.rotation.y = spreadZ * 0.35;
    const seg = new T.Mesh(
      new T.CylinderGeometry(radius * 0.72, radius, len, 28),
      bone,
    );
    seg.rotation.z = -Math.PI / 2;
    seg.position.x = len / 2;
    seg.castShadow = true;
    seg.receiveShadow = true;
    joint.add(seg);
    const knuckle = new T.Mesh(new T.SphereGeometry(radius, 24, 18), bone);
    knuckle.castShadow = true;
    joint.add(knuckle);
    parent.add(joint);
    parent = joint;
    length = len;
    void spreadY;
  }
  const tip = new T.Mesh(new T.ConeGeometry(0.16, 0.7, 24), bone);
  tip.rotation.z = -Math.PI / 2 - 0.5;
  tip.position.set(length + 0.25, -0.15, 0);
  tip.castShadow = true;
  parent.add(tip);
  return claw;
}
/** Deterministic radial jitter for craggy rock; indexed-safe. */
function crag(geo: T.BufferGeometry, seed: number, amount: number) {
  const pos = geo.attributes.position,
    v = new T.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const h = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const s = 1 + (h - Math.floor(h) - 0.5) * amount;
    pos.setXYZ(i, v.x * s, v.y * s, v.z * s);
  }
  geo.computeVertexNormals();
  return geo;
}
function buildHandsModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const stone = pbr("dark_rock_02", 1, {
    color: 0xf2f4f6,
    roughness: 0.95,
  });
  stone.flatShading = true;
  const bone = boneMat();
  const gem = new T.MeshStandardMaterial({
    color: 0x7a0d05,
    emissive: 0xff1a00,
    emissiveIntensity: 3.5,
    roughness: 0.3,
  });
  const strap = standard(0xc9b184, 0, 0.9);
  const pivots: T.Group[] = [];
  // No altar: the truck drives straight through the clap zone.
  for (const side of [-1, 1]) {
    const pivot = new T.Group();
    pivot.position.set(side * 10.5, 6.2, 0);
    // Segments run inward along local X; mirror with rotation, not scale.
    const inward = new T.Group();
    inward.rotation.y = side < 0 ? 0 : Math.PI;
    pivot.add(inward);
    const segR = [2.1, 1.9, 1.7];
    for (const [i, r] of segR.entries()) {
      const chunk = new T.Mesh(
        crag(new T.IcosahedronGeometry(r, 3), side * 10 + i, 0.35),
        stone,
      );
      chunk.position.set(1.4 + i * 1.7, i === 0 ? 0.3 : 0, 0);
      chunk.scale.set(1.15, 0.95, 0.95);
      chunk.rotation.set(i * 1.3, i * 0.7, 0.4);
      chunk.castShadow = true;
      chunk.receiveShadow = true;
      inward.add(chunk);
      const plate = new T.Mesh(new T.BoxGeometry(1.5, 0.5, 2.6), stone);
      plate.position.set(1.4 + i * 1.7, r * 0.75, 0);
      plate.rotation.y = i * 0.5;
      plate.castShadow = true;
      inward.add(plate);
      for (const sz of [-1, 1]) {
        const spike = new T.Mesh(new T.ConeGeometry(0.45, 1.6, 16), stone);
        spike.position.set(1.4 + i * 1.7, -r * 0.7, sz * r * 0.55);
        spike.rotation.x = sz * 2.6;
        spike.castShadow = true;
        inward.add(spike);
      }
    }
    const jewel = new T.Mesh(new T.IcosahedronGeometry(0.85, 2), gem);
    jewel.position.set(3.1, 2.1, 0);
    inward.add(jewel);
    const socket = new T.Mesh(new T.TorusGeometry(0.95, 0.22, 10, 20), stone);
    socket.position.set(3.1, 1.9, 0);
    socket.rotation.x = Math.PI / 2 - 0.3;
    inward.add(socket);
    const palm = new T.Mesh(
      crag(new T.SphereGeometry(1.7, 36, 26), side * 20, 0.2),
      stone,
    );
    palm.position.set(5.9, -0.2, 0);
    palm.scale.set(1.2, 0.9, 1.1);
    palm.castShadow = true;
    palm.receiveShadow = true;
    inward.add(palm);
    for (const [i, strapMesh] of [0, 1, 2].entries()) {
      void strapMesh;
      const tatter = new T.Mesh(
        new T.PlaneGeometry(0.7, 3.2, 1, 4),
        strap,
      );
      const pos = tatter.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++)
        pos.setZ(v, Math.sin(v * 1.7 + i) * 0.25);
      tatter.geometry.computeVertexNormals();
      tatter.position.set(1.2 + i * 1.6, 1.8, side * (0.6 - i * 0.6));
      tatter.rotation.set(0.3, 0.4 * i, 0.5 + i * 0.3);
      tatter.castShadow = true;
      (tatter.material as T.Material).side = T.DoubleSide;
      inward.add(tatter);
    }
    // Five-claw fan: outer talons spread wide, middle talons reach furthest.
    const spreads: [number, number, number][] = [
      [0.55, -0.85, 0.85],
      [0.2, -0.45, 1],
      [0, 0, 1.1],
      [0.2, 0.45, 1],
      [0.55, 0.85, 0.85],
    ];
    for (const [lift, fan, reach] of spreads) {
      const claw = buildHandClaw(bone, lift, fan);
      claw.position.set(7.2, -0.2 + lift, fan * 1.1);
      claw.rotation.y = -fan * 0.4;
      claw.scale.setScalar(reach * 1.15);
      inward.add(claw);
    }
    root.add(pivot);
    pivots.push(pivot);
  }
  return pivots;
}
function bladeShape(mirror: 1 | -1) {
  // Pivot at the origin, tip nine below; serrated on the inner edge.
  const shape = new T.Shape();
  const X = (x: number) => x * mirror;
  shape.moveTo(X(-0.7), 1.6);
  shape.lineTo(X(0.7), 1.6);
  shape.lineTo(X(0.75), -1.2);
  const teeth = 9;
  for (let i = 0; i < teeth; i++) {
    const y0 = -1.2 - ((i * 8.3) / teeth),
      y1 = -1.2 - (((i + 0.5) * 8.3) / teeth),
      y2 = -1.2 - (((i + 1) * 8.3) / teeth);
    shape.lineTo(X(0.75), y0);
    shape.lineTo(X(1.25), y1);
    shape.lineTo(X(0.75), y2);
  }
  shape.lineTo(X(0.12), -10.6);
  shape.lineTo(X(0), -11.2);
  shape.lineTo(X(-0.35), -9.8);
  shape.lineTo(X(-0.7), -1.2);
  shape.closePath();
  return shape;
}
function buildScissorsModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const steel = brushedSteel(0xc7ccd2);
  const rust = pbr("green_metal_rust", 1, {
    color: 0xb98a5a,
    metalness: 0.55,
    roughness: 0.6,
  });
  const dark = standard(0x2b2f33, 0.7, 0.45);
  const pivot = new T.Group();
  pivot.position.set(0, 11, 0);
  root.add(pivot);
  // No cutting block: the blades stab the ground; the truck drives between them.
  const bolt = new T.Mesh(new T.CylinderGeometry(0.9, 0.9, 1.7, 32), dark);
  bolt.rotation.x = Math.PI / 2;
  bolt.castShadow = true;
  pivot.add(bolt);
  for (const side of [-1, 1]) {
    const cap = new T.Mesh(new T.SphereGeometry(0.5, 24, 18), steel);
    cap.position.z = side * 0.95;
    pivot.add(cap);
    const washer = new T.Mesh(
      new T.TorusGeometry(1.0, 0.2, 12, 28),
      dark,
    );
    washer.position.z = side * 0.7;
    pivot.add(washer);
  }
  const arms: T.Group[] = [];
  for (const side of [-1, 1] as (1 | -1)[]) {
    const arm = new T.Group();
    const bladeGeo = new T.ExtrudeGeometry(bladeShape(side), {
      depth: 0.45,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, side * 0.28 - 0.225);
    const blade = new T.Mesh(bladeGeo, steel);
    blade.castShadow = true;
    blade.receiveShadow = true;
    arm.add(blade);
    const shank = new T.Mesh(new T.BoxGeometry(1.15, 5.6, 0.55), rust);
    shank.position.set(side * 1.7, 3.6, side * 0.28);
    shank.rotation.z = -side * 0.32;
    shank.castShadow = true;
    arm.add(shank);
    const ring = new T.Mesh(new T.TorusGeometry(2.0, 0.55, 24, 64), rust);
    ring.position.set(side * 3.1, 6.4, side * 0.28);
    ring.castShadow = true;
    arm.add(ring);
    pivot.add(arm);
    arms.push(arm);
  }
  return arms;
}
function buildClippersModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const steel = brushedSteel(0xa8b0b8);
  const dark = standard(0x3a4046, 0.75, 0.45);
  // Side rails pin the crusher to the ground.
  for (const side of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(1.4, 1.0, 9.5), dark);
    rail.position.set(side * 4.2, 0.5, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
    const foot = new T.Mesh(new T.BoxGeometry(2.4, 0.5, 2.4), dark);
    foot.position.set(side * 4.2, 0.25, -3.5);
    foot.castShadow = true;
    root.add(foot);
  }
  // Lower jaw: thin ground scoop with eight short upward teeth.
  const scoop = new T.Mesh(new T.BoxGeometry(7.2, 0.35, 6.4), steel);
  scoop.position.set(0, 0.18, 0.4);
  scoop.castShadow = true;
  scoop.receiveShadow = true;
  root.add(scoop);
  for (let i = 0; i < 8; i++) {
    const tooth = new T.Mesh(new T.ConeGeometry(0.55, 0.9, 4), steel);
    tooth.rotation.y = Math.PI / 4;
    tooth.position.set(-3.05 + i * 0.87, 0.8, 0.4);
    tooth.castShadow = true;
    root.add(tooth);
  }
  // Pivot cheeks and pin at the back.
  for (const side of [-1, 1]) {
    const cheek = new T.Mesh(new T.BoxGeometry(0.9, 3.6, 2.6), steel);
    cheek.position.set(side * 3.6, 1.8, -3.0);
    cheek.castShadow = true;
    root.add(cheek);
    const gusset = new T.Mesh(new T.BoxGeometry(0.7, 2.6, 3.0), steel);
    gusset.position.set(side * 3.6, 2.3, 0.6);
    gusset.rotation.x = 0.5;
    gusset.castShadow = true;
    root.add(gusset);
  }
  const back = new T.Mesh(new T.BoxGeometry(8.1, 3.4, 0.8), steel);
  back.position.set(0, 1.7, -4.1);
  back.castShadow = true;
  root.add(back);
  const pin = new T.Mesh(new T.CylinderGeometry(0.75, 0.75, 8.6, 32), dark);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, 3.6, -3.0);
  pin.castShadow = true;
  root.add(pin);
  for (const x of [-2.4, 0, 2.4]) {
    const knuckle = new T.Mesh(
      new T.CylinderGeometry(1.05, 1.05, 1.1, 32),
      steel,
    );
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(x, 3.6, -3.0);
    knuckle.castShadow = true;
    root.add(knuckle);
  }
  for (const [x, y, z] of [
    [-4.2, 1.05, -3.2],
    [4.2, 1.05, -3.2],
    [-4.2, 1.05, 3.2],
    [4.2, 1.05, 3.2],
    [-3.6, 3.4, -1.6],
    [3.6, 3.4, -1.6],
    [-3.6, 3.4, -4.4],
    [3.6, 3.4, -4.4],
  ]) {
    const dome = new T.Mesh(new T.SphereGeometry(0.3, 18, 14), dark);
    dome.position.set(x, y, z);
    dome.castShadow = true;
    root.add(dome);
  }
  for (const side of [-1, 1]) {
    const nut = new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 0.5, 6), dark);
    nut.rotation.z = Math.PI / 2;
    nut.position.set(side * 4.5, 3.6, -3.0);
    root.add(nut);
  }
  // Upper jaw: hinged plate with eight downward teeth. Shut, the tips bite
  // just under the roofline; open, the truck clears the mouth.
  const jaw = new T.Group();
  jaw.position.set(0, 3.6, -3.0);
  const plate = new T.Mesh(new T.BoxGeometry(7.2, 1.0, 7.0), steel);
  plate.position.set(0, 0.3, 3.5);
  plate.castShadow = true;
  jaw.add(plate);
  for (let i = 0; i < 8; i++) {
    const tooth = new T.Mesh(new T.ConeGeometry(0.6, 1.2, 4), steel);
    tooth.rotation.x = Math.PI;
    tooth.rotation.y = Math.PI / 4;
    tooth.position.set(-3.05 + i * 0.87, -0.7, 3.5);
    tooth.castShadow = true;
    jaw.add(tooth);
  }
  const spine = new T.Mesh(new T.BoxGeometry(1.6, 0.8, 7.0), dark);
  spine.position.set(0, 1.1, 3.5);
  jaw.add(spine);
  root.add(jaw);
  // Lever arm: long bar angled up and right, counter-rocking with the jaw.
  const lever = new T.Group();
  lever.position.set(0, 3.6, -3.0);
  const bar = new T.Mesh(new T.BoxGeometry(1.3, 0.55, 13), steel);
  bar.position.set(0, 0, -5.6);
  bar.castShadow = true;
  lever.add(bar);
  const grip = new T.Mesh(new T.BoxGeometry(1.7, 0.8, 2.2), dark);
  grip.position.set(0, 0.1, -11.2);
  lever.add(grip);
  lever.rotation.x = 0.47;
  lever.rotation.y = 0.5;
  root.add(lever);
  return [jaw, lever];
}
function buildCupModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const ceramic = standard(0xf2ede4, 0, 0.5);
  const coffee = standard(0x2a1608, 0, 0.35);
  const pivot = new T.Group();
  pivot.position.set(0, 8.2, 0);
  const body = new T.Mesh(new T.CylinderGeometry(4, 3.2, 5, 24), ceramic);
  body.castShadow = true;
  body.receiveShadow = true;
  pivot.add(body);
  const brew = new T.Mesh(new T.CylinderGeometry(3.5, 3.5, 0.3, 24), coffee);
  brew.position.y = 2.2;
  pivot.add(brew);
  const handle = new T.Mesh(new T.TorusGeometry(1.6, 0.35, 12, 24), ceramic);
  handle.position.x = 4.4;
  handle.rotation.y = Math.PI / 2;
  handle.castShadow = true;
  pivot.add(handle);
  root.add(pivot);
  return [pivot];
}
function buildClipModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const steel = brushedSteel(0xb9c2cc);
  const dark = standard(0x3a4046, 0.75, 0.45);
  // Flat bed plate: the safe ramp while the trap is closed.
  const bed = new T.Mesh(new T.BoxGeometry(7.4, 0.4, 6.2), steel);
  bed.position.set(0, 0.2, 0);
  bed.castShadow = true;
  bed.receiveShadow = true;
  root.add(bed);
  for (const side of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(1.0, 0.5, 6.2), dark);
    rail.position.set(side * 4.2, 0.25, 0);
    rail.castShadow = true;
    root.add(rail);
  }
  // Spring-steel upper jaw on a rear hinge; wire handles ride along.
  const pivot = new T.Group();
  pivot.position.set(0, 0.9, -2.6);
  const jaw = new T.Mesh(new T.BoxGeometry(6.6, 0.35, 5.6), steel);
  jaw.position.set(0, 0.2, 2.6);
  jaw.castShadow = true;
  pivot.add(jaw);
  const tip = new T.Mesh(new T.BoxGeometry(6.6, 0.35, 1.1), steel);
  tip.position.set(0, -0.15, 5.4);
  tip.rotation.x = 0.5;
  tip.castShadow = true;
  pivot.add(tip);
  for (const side of [-1, 1]) {
    const wire = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 4.6, 10), dark);
    wire.position.set(side * 2.4, 1.4, -1.4);
    wire.rotation.x = 1.1;
    wire.castShadow = true;
    pivot.add(wire);
  }
  root.add(pivot);
  return [pivot];
}
function buildRobotModel(h: DungeonHazard, root: T.Group): { pivots: T.Group[]; laser: T.Group } {
  const red = standard(0xc23b2e, 0.35, 0.5);
  const dark = standard(0x2b2f33, 0.7, 0.5);
  const lamp = new T.MeshStandardMaterial({
    color: 0xffe28a,
    emissive: 0xffb830,
    emissiveIntensity: 2,
  });
  for (const side of [-1, 1]) {
    const leg = new T.Mesh(new T.BoxGeometry(0.9, 3, 0.9), dark);
    leg.position.set(side * 0.8, 1.5, 0);
    leg.castShadow = true;
    root.add(leg);
  }
  const torso = new T.Mesh(new T.BoxGeometry(3.2, 3, 2.2), red);
  torso.position.set(0, 4.5, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);
  const head = new T.Mesh(new T.BoxGeometry(1.8, 1.4, 1.8), red);
  head.position.set(0, 6.7, 0);
  head.castShadow = true;
  root.add(head);
  const eyes = new T.Mesh(new T.BoxGeometry(1.4, 0.3, 0.2), lamp);
  eyes.position.set(0, 6.8, 0.95);
  root.add(eyes);
  const pivots: T.Group[] = [];
  for (const side of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(side * 2.1, 5.5, 0);
    const limb = new T.Mesh(new T.BoxGeometry(0.8, 3.4, 0.8), red);
    limb.position.set(0, -1.4, 0);
    limb.castShadow = true;
    arm.add(limb);
    const claw = new T.Mesh(new T.BoxGeometry(1.2, 0.8, 1.2), dark);
    claw.position.set(0, -3.2, 0);
    claw.castShadow = true;
    arm.add(claw);
    root.add(arm);
    pivots.push(arm);
  }
  const laser = new T.Group();
  laser.position.set(0, 6.8, 0.9);
  const core = new T.Mesh(
    new T.BoxGeometry(0.35, 0.35, ROBOT_LASER_RANGE),
    new T.MeshBasicMaterial({ color: 0xff2a1a }),
  );
  core.position.z = ROBOT_LASER_RANGE / 2;
  const glow = new T.Mesh(
    new T.BoxGeometry(0.9, 0.9, ROBOT_LASER_RANGE),
    new T.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false }),
  );
  glow.position.z = ROBOT_LASER_RANGE / 2;
  laser.add(core, glow);
  root.add(laser);
  return { pivots, laser };
}
function buildCageModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const iron = standard(0x2b2f33, 0.7, 0.5);
  const base = new T.Mesh(new T.CylinderGeometry(1.85, 2.0, 0.35, 24), iron);
  base.position.y = 0.18;
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const bar = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 3.6, 12), iron);
    bar.position.set(Math.cos(a) * 1.45, 2.1, Math.sin(a) * 1.45);
    bar.castShadow = true;
    root.add(bar);
  }
  for (const y of [0.6, 3.6]) {
    const ring = new T.Mesh(new T.TorusGeometry(1.45, 0.14, 10, 28), iron);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    ring.castShadow = true;
    root.add(ring);
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(1.45, 24, 12, 0, Math.PI * 2, 0, Math.PI / 3),
    iron,
  );
  dome.position.y = 3.6;
  dome.castShadow = true;
  root.add(dome);
  const skeleton = buildSkeletonMesh(0.78);
  skeleton.position.y = 0.35;
  root.add(skeleton);
  return [];
}
function buildCactiPatchModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const sand = standard(0xd9b98a, 0, 0.9);
  const green = standard(0x3fa34d, 0, 0.7);
  const rib = standard(0x2e7d3a, 0, 0.8);
  const mound = new T.Mesh(new T.CylinderGeometry(2.4, 3, 1, 20), sand);
  mound.position.y = 0.5;
  mound.castShadow = true;
  mound.receiveShadow = true;
  root.add(mound);
  const saguaro = (x: number, z: number, height: number, arms: number) => {
    const trunk = new T.Mesh(
      new T.CapsuleGeometry(0.35, height, 8, 16),
      green,
    );
    trunk.position.set(x, 1 + height / 2 + 0.35, z);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    root.add(trunk);
    for (let i = 0; i < arms; i++) {
      const side = i % 2 ? -1 : 1;
      const arm = new T.Mesh(new T.CapsuleGeometry(0.2, 0.9, 6, 12), green);
      arm.position.set(x + side * 0.55, 1.6 + i * 0.5, z);
      arm.rotation.z = side * 1.1;
      arm.castShadow = true;
      root.add(arm);
    }
    for (let i = 0; i < 4; i++) {
      const spike = new T.Mesh(new T.ConeGeometry(0.06, 0.3, 6), rib);
      const a = (i / 4) * Math.PI * 2 + x;
      spike.position.set(x + Math.cos(a) * 0.38, 2 + i * 0.4, z + Math.sin(a) * 0.38);
      spike.rotation.z = -Math.cos(a) * 1.2;
      spike.rotation.x = Math.sin(a) * 1.2;
      root.add(spike);
    }
  };
  saguaro(-1.2, 0.5, 2.2, 2);
  saguaro(1.1, -0.8, 3, 1);
  saguaro(0.4, 1.3, 1.6, 2);
  void h;
  return [];
}
function buildRockerModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const wood = standard(0x9a6f3c, 0, 0.8);
  const darkWood = standard(0x6e4a26, 0, 0.85);
  const stone = standard(0x5a5f66, 0, 0.9);
  const axle = new T.Mesh(
    new T.CylinderGeometry(1, 1, ROCKER.w + 1, 16),
    darkWood,
  );
  axle.rotation.z = Math.PI / 2;
  axle.position.y = ROCKER.pivotY - 0.6;
  axle.castShadow = true;
  axle.receiveShadow = true;
  root.add(axle);
  for (const side of [-1, 1]) {
    const foot = new T.Mesh(
      new T.BoxGeometry(2, ROCKER.pivotY - 0.6, 3),
      stone,
    );
    foot.position.set(side * (ROCKER.w / 2 - 1), (ROCKER.pivotY - 0.6) / 2, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    root.add(foot);
  }
  const tilt = new T.Group();
  tilt.position.y = ROCKER.pivotY;
  const deck = new T.Mesh(
    new T.BoxGeometry(ROCKER.w, ROCKER.h, ROCKER.d),
    wood,
  );
  deck.castShadow = true;
  deck.receiveShadow = true;
  tilt.add(deck);
  for (const z of [-11.5, -8.2, -4.9, -1.6, 1.6, 4.9, 8.2, 11.5]) {
    const slat = new T.Mesh(new T.BoxGeometry(ROCKER.w, 0.05, 1), darkWood);
    slat.position.set(0, 0.32, z);
    slat.receiveShadow = true;
    tilt.add(slat);
  }
  for (const z of [-10, -5, 0, 5, 10]) {
    const beam = new T.Mesh(
      new T.BoxGeometry(ROCKER.w + 0.5, 0.25, 0.8),
      darkWood,
    );
    beam.position.set(0, -0.4, z);
    beam.castShadow = true;
    tilt.add(beam);
  }
  for (const side of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.8, 1.2, ROCKER.d), darkWood);
    rail.position.set(side * (ROCKER.w / 2 - 0.4), 0.9, 0);
    rail.castShadow = true;
    tilt.add(rail);
  }
  root.add(tilt);
  void h;
  return [tilt];
}
function buildBoulderModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const rock = new T.MeshStandardMaterial({
    color: 0x6b5d4f,
    roughness: 1,
    flatShading: true,
  });
  const ball = new T.Mesh(new T.IcosahedronGeometry(BOULDER.radius, 3), rock);
  ball.castShadow = true;
  ball.receiveShadow = true;
  root.add(ball);
  void h;
  return [];
}
function buildJailCellModel(h: DungeonHazard, root: T.Group): T.Group[] {
  // Bars are physics solids (see course.ts); the model holds the prisoner.
  const skeleton = buildSkeletonMesh(1);
  skeleton.position.set(0.8, 0, -0.6);
  skeleton.rotation.y = 0.7;
  root.add(skeleton);
  const straw = standard(0x8a7648, 0, 1);
  for (let i = 0; i < 5; i++) {
    const wisp = new T.Mesh(new T.BoxGeometry(1.4, 0.08, 0.12), straw);
    wisp.position.set(-1.5 + (i % 3) * 1.2, 0.06, 1.5 + Math.floor(i / 3) * 0.8);
    wisp.rotation.y = i * 0.7;
    root.add(wisp);
  }
  const bowl = new T.Mesh(
    new T.CylinderGeometry(0.45, 0.3, 0.3, 16),
    standard(0x4a4f55, 0.4, 0.7),
  );
  bowl.position.set(-1.8, 0.15, -1.6);
  root.add(bowl);
  return [];
}
/** Candle cluster: iron dish, three wax sticks, unlit flame cores. Flames are pivots so update() flickers them. */
function buildCandleModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const iron = standard(0x23262b, 0.75, 0.45);
  const wax = standard(0xe8dcc0, 0, 0.55);
  const wickMat = standard(0x14100b, 0, 1);
  const dish = new T.Mesh(new T.CylinderGeometry(1.0, 1.1, 0.18, 24), iron);
  dish.position.y = 0.09;
  dish.castShadow = true;
  dish.receiveShadow = true;
  root.add(dish);
  const rim = new T.Mesh(new T.TorusGeometry(1.0, 0.07, 10, 28), iron);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.18;
  root.add(rim);
  const flames: T.Group[] = [];
  const sticks: [number, number, number][] = [
    [0, 0, 1.6],
    [0.48, 0.22, 1.1],
    [-0.38, -0.3, 0.8],
  ];
  for (const [i, [sx, sz, sh]] of sticks.entries()) {
    const stick = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, sh, 20), wax);
    stick.position.set(sx, 0.18 + sh / 2, sz);
    stick.castShadow = true;
    stick.receiveShadow = true;
    root.add(stick);
    const collar = new T.Mesh(new T.TorusGeometry(0.25, 0.06, 8, 20), wax);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(sx, 0.18 + sh - 0.06, sz);
    root.add(collar);
    const wick = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.14, 8), wickMat);
    wick.position.set(sx, 0.18 + sh + 0.05, sz);
    root.add(wick);
    const flame = buildCandleFlame(0.17, 0.5);
    flame.position.set(sx, 0.18 + sh + 0.32, sz);
    flame.userData.base = 0.9 + i * 0.12;
    root.add(flame);
    flames.push(flame);
  }
  const origin = new T.Object3D();
  origin.name = "prefab-light-origin";
  origin.position.set(0, 2.1, 0);
  root.add(origin);
  for (const [dx, dz, s] of [
    [0.72, -0.45, 1],
    [-0.7, 0.5, 0.75],
  ]) {
    const drip = new T.Mesh(new T.SphereGeometry(0.16 * s, 12, 10), wax);
    drip.scale.y = 0.45;
    drip.position.set(dx, 0.2, dz);
    root.add(drip);
  }
  void h;
  return flames;
}
function buildRoadFlamesModel(h: DungeonHazard, root: T.Group): T.Group[] {
  const scorch = standard(0x1c1512, 0, 0.95);
  const ember = new T.MeshStandardMaterial({
    color: 0xff5a1a,
    emissive: 0xff4400,
    emissiveIntensity: 2,
    roughness: 0.6,
  });
  const strip = new T.Mesh(new T.BoxGeometry(9, 0.2, 9), scorch);
  strip.position.y = 0.1;
  strip.receiveShadow = true;
  root.add(strip);
  for (const [ex, ez] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 0]] as const) {
    const coal = new T.Mesh(new T.BoxGeometry(1.2, 0.3, 1.2), ember);
    coal.position.set(ex, 0.25, ez);
    root.add(coal);
  }
  const flames: T.Group[] = [];
  const spots: [number, number, number][] = [
    [-3, -3, 1.4], [3, -3, 1.1], [0, 0, 1.6], [-3, 3, 1.1], [3, 3, 1.4],
  ];
  for (const [i, [sx, sz, s]] of spots.entries()) {
    const flame = buildCandleFlame(0.5 * s, 1.6 * s);
    flame.position.set(sx, 0.3 + 0.8 * s, sz);
    flame.userData.base = 0.9 + i * 0.06;
    root.add(flame);
    flames.push(flame);
  }
  const origin = new T.Object3D();
  origin.name = "prefab-light-origin";
  origin.position.set(0, 2.5, 0);
  root.add(origin);
  void h;
  return flames;
}
function buildChocolateTrap(root: T.Group, kind: ChocolateTrap) {
  const block = new T.Group();
  root.add(block);
  const cocoa = new T.MeshStandardMaterial({ color: 0x783518, roughness: 0.43 });
  const icing = new T.MeshStandardMaterial({ color: 0xffedcf, roughness: 0.65 });
  const chocolate = new RoundedBoxGeometry(1.09, 1.09, CHOCOLATE.depth, 3, 0.12);
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    const square = new T.Mesh(chocolate, cocoa);
    square.castShadow = square.receiveShadow = true;
    square.position.set(i * 1.1, j * 1.1, 0);
    block.add(square);
  }
  // White chocolate skulls warn drivers approaching from either side.
  for (const side of [-1, 1]) {
    const stamp = new T.Group();
    stamp.position.z = side * CHOCOLATE.depth / 2;
    stamp.rotation.y = side < 0 ? Math.PI : 0;
    block.add(stamp);
    const skull = new T.Mesh(new T.SphereGeometry(0.78, 24, 16), icing);
    skull.scale.z = 0.15;
    skull.position.y = 0.19;
    stamp.add(skull);
    for (const x of [-0.3, 0.3]) {
      const eye = new T.Mesh(new T.SphereGeometry(0.2, 12, 10), cocoa);
      eye.position.set(x, 0.24, 0.075);
      eye.scale.z = 0.35;
      stamp.add(eye);
    }
    for (const x of [-0.3, 0, 0.3]) {
      const tooth = new T.Mesh(new T.BoxGeometry(0.24, 0.45, 0.13), icing);
      tooth.position.set(x, -0.62, 0);
      stamp.add(tooth);
    }
  }
  const update = (time: number) => {
    const { x, y, roll } = chocolatePose(kind, time);
    block.position.set(x, y, 0);
    block.rotation.z = roll;
  };
  update(0);
  return update;
}

export function buildDungeonModel(h: DungeonHazard): Model {
  const root = new T.Group();
  root.name = h.id;
  root.position.set(h.x, h.y ?? 0, h.z);
  root.rotation.y = h.yaw ?? 0;
  const model: Model = { h, root, pivots: [], triangles: 0 };
  if (h.kind === "hands") {
    model.pivots = buildHandsModel(h, root);
    root.add(buildDungeonLabel(h, 16.5));
  } else if (h.kind === "scissors") {
    model.pivots = buildScissorsModel(h, root);
    root.add(buildDungeonLabel(h, 22.5));
  } else if (h.kind === "clippers") {
    model.pivots = buildClippersModel(h, root);
    root.add(buildDungeonLabel(h, 14.5));
  } else if (h.kind === "cup") {
    model.pivots = buildCupModel(h, root);
    root.add(buildDungeonLabel(h, 16));
  } else if (h.kind === "clip") {
    model.pivots = buildClipModel(h, root);
    root.add(buildDungeonLabel(h, 13));
  } else if (h.kind === "robot") {
    ({ pivots: model.pivots, laser: model.laser } = buildRobotModel(h, root));
    root.add(buildDungeonLabel(h, 13));
  } else if (h.kind === "cage") {
    model.pivots = buildCageModel(h, root);
  } else if (h.kind === "cacti-patch") {
    model.pivots = buildCactiPatchModel(h, root);
  } else if (h.kind === "rocker") {
    model.pivots = buildRockerModel(h, root);
  } else if (h.kind === "boulder") {
    model.pivots = buildBoulderModel(h, root);
    root.add(buildDungeonLabel(h, 5));
  } else if (h.kind === "candle") {
    model.pivots = buildCandleModel(h, root);
  } else if (h.kind === "road-flames") {
    model.pivots = buildRoadFlamesModel(h, root);
    root.add(buildDungeonLabel(h, 6));
  } else if (h.kind === "lime-chomper") {
    model.pivots = [buildLimeChomper(root)];
    root.add(buildDungeonLabel(h, 21));
  } else if (h.kind === "guided-pipe") {
    buildGuidedPipe(root);
  } else if (h.kind === "flagpole") {
    model.pivots = [buildFlagpole(root)];
    root.add(buildDungeonLabel(h, 36));
  } else if (isCandyDecor(h.kind)) {
    model.pivots = buildCandyDecor(root, h.kind);
  } else if (isSweetDream(h.kind)) {
    model.pivots = buildSweetDream(root, h.kind);
  } else if (isWinterDream(h.kind)) {
    model.pivots = buildWinterDream(root, h.kind);
  } else if (isSpookyDream(h.kind)) {
    model.pivots = buildSpookyDream(root, h.kind);
  } else if (isToyboxDream(h.kind)) {
    model.pivots = buildToyboxDream(root, h.kind);
  } else if (isStuntDream(h.kind)) {
    model.pivots = buildStuntDream(root, h.kind);
  } else if (isIndustrialDream(h.kind)) {
    model.pivots = buildIndustrialDream(root, h.kind);
  } else if (isOutdoorDream(h.kind)) {
    model.pivots = buildOutdoorDream(root, h.kind, h.spillLength);
  } else if (isTempleDecor(h.kind)) {
    model.pivots = buildTempleDecor(root, h.kind);
  } else if (isWestDecor(h.kind)) {
    model.pivots = buildWestDecor(root, h.kind);
  } else if (isWestHazard(h.kind)) {
    model.pivots = buildWestHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 9));
  } else if (isBayDecor(h.kind)) {
    model.pivots = buildBayDecor(root, h.kind);
  } else if (isBayHazard(h.kind)) {
    model.pivots = buildBayHazard(root, h.kind);
    root.add(buildDungeonLabel(h, h.kind === "kraken-tentacle" ? 14 : 7));
  } else if (isCloudDecor(h.kind)) {
    model.pivots = buildCloudDecor(root, h.kind);
  } else if (isCloudHazard(h.kind)) {
    model.pivots = buildCloudHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 17));
  } else if (isMedievalDecor(h.kind)) {
    model.pivots = buildMedievalDecor(root, h.kind);
  } else if (isMedievalHazard(h.kind)) {
    model.pivots = buildMedievalHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 9));
  } else if (isNeonDecor(h.kind)) {
    model.pivots = buildNeonDecor(root, h.kind);
  } else if (isNeonHazard(h.kind)) {
    model.pivots = buildNeonHazard(root, h.kind);
  } else if (isSakuraDecor(h.kind)) {
    model.pivots = buildSakuraDecor(root, h.kind);
  } else if (isSakuraHazard(h.kind)) {
    model.pivots = buildSakuraHazard(root, h.kind);
  } else if (isFarmDecor(h.kind)) {
    model.pivots = buildFarmDecor(root, h.kind);
  } else if (isFarmHazard(h.kind)) {
    model.pivots = buildFarmHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isUnderwaterDecor(h.kind)) {
    model.pivots = buildUnderwaterDecor(root, h.kind);
  } else if (isUnderwaterHazard(h.kind)) {
    model.pivots = buildUnderwaterHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isInsectDecor(h.kind)) {
    model.pivots = buildInsectDecor(root, h.kind);
  } else if (isInsectHazard(h.kind)) {
    model.pivots = buildInsectHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isClockworkDecor(h.kind)) {
    model.pivots = buildClockworkDecor(root, h.kind);
  } else if (isClockworkHazard(h.kind)) {
    model.pivots = buildClockworkHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isKitchenDecor(h.kind)) {
    model.pivots = buildKitchenDecor(root, h.kind);
  } else if (isKitchenHazard(h.kind)) {
    model.pivots = buildKitchenHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isDigitalDecor(h.kind)) {
    model.pivots = buildDigitalDecor(root, h.kind);
  } else if (isDigitalHazard(h.kind)) {
    model.pivots = buildDigitalHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isEgyptDecor(h.kind)) {
    model.pivots = buildEgyptDecor(root, h.kind);
  } else if (isEgyptHazard(h.kind)) {
    model.pivots = buildEgyptHazard(root, h.kind);
    root.add(buildDungeonLabel(h, 12));
  } else if (isChristmasDecor(h.kind)) {
    model.pivots = buildChristmasDecor(root, h.kind);
  } else if (isChristmasLethal(h.kind)) {
    model.pivots = buildChristmasLethal(root, h.kind);
    root.add(buildDungeonLabel(h, 14.5));
  } else if (isCandyLethal(h.kind)) {
    model.pivots = buildCandyLethal(root, h.kind);
    root.add(buildDungeonLabel(h, 14.5));
  } else if (h.kind === "laser-storm") {
    model.machine = buildLaserStorm(root, h);
  } else if (h.kind === "slime-volcano") {
    model.machine = buildSlimeVolcano(root, h);
  } else if (isGauntletMachine(h.kind)) {
    model.machine = buildGauntletMachine(root, { ...h, kind: h.kind });
  } else if (isDinosaur(h.kind)) {
    root.scale.setScalar(h.scale ?? 1);
    model.dinosaur = buildDinosaur(root, h.kind);
    poseDinosaur(model.dinosaur, 0, 0);
  } else if (h.kind === "pelican") {
    model.pelican = buildPelican(root);
    root.add(buildDungeonLabel(h, 9.5));
  } else if (h.kind === "anchor") {
    model.anchor = buildAnchor(root);
    root.add(buildDungeonLabel(h, 8));
  } else if (h.kind === "ship") {
    buildShip(root);
    root.add(buildDungeonLabel(h, 16));
  } else if (h.kind === "spider") {
    model.spider = buildSpider(root);
    root.add(buildDungeonLabel(h, 7));
  } else if (h.kind === "cave-caterpillar") {
    model.caterpillar = buildCaterpillar(root);
    root.add(buildDungeonLabel(h, 6));
  } else if (h.kind === "cave-moth") {
    model.moth = buildMoth(root);
    root.add(buildDungeonLabel(h, 14));
  } else if (h.kind === "cave-bat") {
    // Ambient decor carries no warning label (like candles and jail cells).
    model.bat = buildBat(root);
  } else if (h.kind === "glow-mushroom") {
    model.mushroom = buildMushroom(root);
  } else if (h.kind === "cave-fairy") {
    model.fairy = buildFairy(root);
  } else if (h.kind === "firefly") {
    model.firefly = buildFirefly(root);
  } else if (h.kind === "station-pillar") {
    buildStationPillar(root);
  } else if (h.kind === "solar-panel") {
    buildSolarPanel(root);
  } else if (h.kind === "satellite-dish") {
    buildSatelliteDish(root);
  } else if (h.kind === "moon-rock") {
    buildMoonRock(root);
  } else if (h.kind === "space-crate") {
    buildSpaceCrate(root);
  } else if (h.kind === "station-tower") {
    buildStationTower(root);
  } else if (h.kind === "habitat-dome") {
    buildHabitatDome(root);
  } else if (h.kind === "asteroid") {
    model.asteroid = buildAsteroid(root);
    root.add(buildDungeonLabel(h, 8));
  } else if (h.kind === "meteor") {
    model.meteor = buildMeteor(root);
    root.add(buildDungeonLabel(h, 8));
  } else if (h.kind === "alien") {
    model.alien = buildAlien(root);
    root.add(buildDungeonLabel(h, 7));
  } else if (h.kind === "ufo") {
    model.ufo = buildUfo(root);
    root.add(buildDungeonLabel(h, 6));
  } else if (h.kind === "speed-tube") {
    buildSpeedTube(root);
    root.add(buildDungeonLabel(h, 8));
  } else if (h.kind === "teeter-totter") {
    buildTeeterTotter(root);
    root.add(buildDungeonLabel(h, 5));
  } else if (h.kind === "mailbox") {
    model.mailbox = buildMailbox(root);
    root.add(buildDungeonLabel(h, 9));
  } else if (isChocolateTrap(h.kind)) {
    model.chocolate = buildChocolateTrap(root, h.kind);
  } else if (h.kind === "gift-crusher") {
    model.giftCrusher = buildGiftCrusher(root);
    root.add(buildDungeonLabel(h, 7.5));
  } else if (h.kind === "birthday-candle") {
    model.pivots = buildBirthdayCandle(root);
    root.add(buildDungeonLabel(h, 6));
  } else if (h.kind === "helium-balloon") {
    model.balloon = buildBalloon(root);
    root.add(buildDungeonLabel(h, 7));
  } else if (h.kind === "birthday-card") {
    model.card = buildBirthdayCard(root);
    root.add(buildDungeonLabel(h, 13));
  } else if (h.kind === "bouncy-castle") {
    buildBouncyCastle(root, h.scale ?? 1);
    root.add(buildDungeonLabel(h, 8));
  } else if (h.kind === "birthday-cake-grand" || h.kind === "birthday-cake-table") {
    const { topY } = buildBirthdayCake(root, h.kind);
    root.add(buildDungeonLabel(h, topY + 16));
  } else {
    model.pivots = buildJailCellModel(h, root);
  }
  // Rest pose matches the cycle start (fully open); update() drives it live.
  if (h.kind === "hands" && model.pivots.length >= 2) {
    model.pivots[0].rotation.z = 0.96;
    model.pivots[1].rotation.z = -0.96;
  } else if (h.kind === "scissors" && model.pivots.length >= 2) {
    model.pivots[0].rotation.z = -0.62;
    model.pivots[1].rotation.z = 0.62;
  } else if (h.kind === "clippers" && model.pivots.length >= 2) {
    model.pivots[0].rotation.x = -1.05;
    model.pivots[1].rotation.x = 0.9;
  }
  consolidate(root);
  root.traverse((o) => {
    if (o instanceof T.Mesh)
      model.triangles +=
        (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });

  return model;
}
export class DungeonView extends T.Group {
  private key = "";
  private builtTrack?: Simulation["courseTrack"];
  private models: Model[] = [];
  private candlePool: T.PointLight[] = [];
  private mysticPool: T.PointLight[] = [];
  /** Live editing: shift one hazard model by delta. */
  moveModel(id: string, dx: number, dy: number, dz: number) {
    const m = this.models.find((m) => m.h.id === id);
    if (m) m.root.position.add(new T.Vector3(dx, dy, dz));
  }
  /** Bill inspection for tests: bill tip world position plus bill openness. */
  inspectPelican(id: string) {
    const m = this.models.find((m) => m.h.id === id && m.pelican);
    if (!m?.pelican) return undefined;
    m.root.updateMatrixWorld(true);
    const tip = m.pelican.billTip.getWorldPosition(new T.Vector3());
    return {
      tip: { x: tip.x, y: tip.y, z: tip.z },
      billOpen: m.pelican.billLower.rotation.x,
    };
  }
  /** Strike inspection for tests: head world position plus jaw openness. */
  inspectDinosaur(id: string) {
    const m = this.models.find((m) => m.h.id === id && m.dinosaur);
    if (!m?.dinosaur) return undefined;
    m.root.updateMatrixWorld(true);
    const head = m.dinosaur.head.getWorldPosition(new T.Vector3());
    return {
      head: { x: head.x, y: head.y, z: head.z },
      jawOpen: m.dinosaur.jaw.rotation.x,
    };
  }
  /** Live editing: drop one hazard model by id. */
  removeModel(id: string) {
    const at = this.models.findIndex((m) => m.h.id === id);
    if (at < 0) return;
    const [m] = this.models.splice(at, 1);
    m.root.traverse((o) => {
      if (o instanceof T.Sprite) {
        const mat = o.material as T.SpriteMaterial;
        if (mat.map instanceof T.CanvasTexture) mat.map.dispose();
        mat.dispose();
        return;
      }
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        for (const mat of Array.isArray(o.material)
          ? o.material
          : [o.material]) {
          if (
            mat instanceof T.MeshBasicMaterial &&
            mat.map instanceof T.CanvasTexture
          )
            mat.map.dispose();
          if (
            mat instanceof T.MeshStandardMaterial &&
            mat.roughnessMap instanceof T.CanvasTexture
          )
            mat.roughnessMap.dispose();
          mat.dispose();
        }
      }
    });
    m.root.removeFromParent();
  }
  update(s: Simulation) {
    const key = s.courseTrack?.id ?? "";
    // Editor saves replace the definition without changing the level id.
    if (key !== this.key || s.courseTrack !== this.builtTrack) {
      this.builtTrack = s.courseTrack;
      this.traverse((o) => {
        if (o instanceof T.Sprite) {
          const mat = o.material as T.SpriteMaterial;
          if (mat.map instanceof T.CanvasTexture) mat.map.dispose();
          mat.dispose();
          return;
        }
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
            if (
              m instanceof T.MeshStandardMaterial &&
              m.roughnessMap instanceof T.CanvasTexture
            )
              m.roughnessMap.dispose();
            m.dispose();
          }
        }
      });
      this.clear();
      this.models = [];
      this.key = key;
      if (s.courseTrack)
        for (const { h } of s.dungeon.mechanisms) {
          const m = buildDungeonModel(h);
          this.models.push(m);
          this.add(m.root);
        }
    }
    for (const mech of s.dungeon.mechanisms) {
      if (this.models.some((m) => m.h.id === mech.h.id)) continue;
      const m = buildDungeonModel(mech.h);
      this.models.push(m);
      this.add(m.root);
    }
    for (const m of this.models) {
      if (m.chocolate) {
        m.chocolate(s.time);
        continue;
      }
      if (m.giftCrusher) {
        m.giftCrusher(s.time + m.h.phase);
        continue;
      }
      if (m.machine) {
        m.machine(s.time, s.dungeon.gauntlet.machines.get(m.h.id)?.state);
        continue;
      }
      if (m.dinosaur && isDinosaur(m.h.kind)) {
        const bite = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id)?.bite;
        const elapsed = bite ? s.time - bite.started : 0;
        let aim = 0;
        if (bite) {
          const car = s.body.translation();
          const restHead = m.root.localToWorld(
            new T.Vector3(0, DINOSAUR_BITE[m.h.kind].height, 1.65),
          );
          aim = dinosaurAimPitch(
            restHead.y,
            car.y,
            Math.hypot(car.x - restHead.x, car.z - restHead.z),
          );
        }
        poseDinosaur(m.dinosaur, elapsed, bite?.turn ?? 0, aim);
        continue;
      }
      if (m.h.kind === "rocker") {
        const tilt = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.tilt;
        if (m.pivots[0] && tilt !== undefined) m.pivots[0].rotation.x = tilt;
        continue;
      }
      if (m.h.kind === "boulder") {
        const body = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.body;
        if (body) {
          m.root.position.copy(body.translation());
          m.root.quaternion.copy(body.rotation());
        }
        continue;
      }
      if (m.h.kind === "train") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const body = mech?.body;
        if (body) {
          const t = body.translation();
          m.root.position.set(t.x, m.h.y ?? 0, t.z);
          m.root.rotation.y = m.h.yaw ?? 0;
        }
        const launchedAt = mech?.train?.launchedAt;
        if (launchedAt !== undefined) {
          const rolled = ((s.time - launchedAt) * TRAIN.speed) / TRAIN_WHEEL_R;
          for (const w of m.pivots) w.rotation.z = -rolled;
        }
        continue;
      }
      if (m.h.kind === "cannon") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const ball = mech?.cannon?.balls[0];
        const mesh = m.pivots[0];
        if (mesh) {
          if (ball) {
            const t = ball.body.translation();
            m.root.updateMatrixWorld(true);
            mesh.visible = true;
            m.root.worldToLocal(mesh.position.set(t.x, t.y, t.z));
          } else {
            mesh.visible = false;
          }
        }
        continue;
      }
      if (m.h.kind === "storm-cloud") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const bolt = m.pivots[0];
        if (bolt) {
          const state=mech?.storm, cloud=m.pivots[1];
          const age=state?.start===undefined ? -1 : s.time-state.start;
          const chase=Math.max(0,Math.min(1,age*2,(STORM.period-age)*2));
          if(cloud) {
            cloud.position.copy(s.body.translation()).sub(m.root.position)
              .applyQuaternion(m.root.quaternion.clone().invert()).divide(m.root.scale);
            cloud.position.y-=1.5;
            cloud.position.multiplyScalar(chase);
          }
          bolt.visible=age>=0 && s.time-(state?.last??-Infinity)<STORM.flash;
        }
        continue;
      }
      if (m.h.kind === "laser-grid") {
        const beams = m.pivots[0];
        if (beams) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          beams.visible = laserGridLit(shifted);
        }
        continue;
      }
      if (m.h.kind === "leaping-koi") {
        const koi = m.pivots[0];
        if (koi) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          const pose = koiLeapPose(shifted);
          koi.visible = pose.active;
          if (pose.active) {
            koi.position.set(pose.s, pose.y + 1.2, 0);
            // Nose along the arc tangent (koi faces local +X).
            const f = pose.s / LEAPING_KOI.span + 0.5;
            koi.rotation.z = Math.atan2(
              Math.PI * LEAPING_KOI.height * Math.cos(f * Math.PI),
              LEAPING_KOI.span,
            );
          }
        }
        continue;
      }
      if (m.h.kind === "hanabi-mortar") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const shell = m.pivots[0];
        if (shell) {
          // Stateful like the storm bolt: the shell flies from launch to landing.
          const pending = mech?.hanabi?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          shell.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / HANABI.fuse;
            shell.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * HANABI.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.hanabi?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "torii-slammer") {
        const beam = m.pivots[0];
        if (beam) {
          // Snap cycle: beam rides high while open, slams down to shut.
          const openness = snapOpenness(s.time + m.h.phase);
          beam.position.y = 1.2 + openness * 7.6;
        }
        continue;
      }
      if (m.h.kind === "windmill-sweeper") {
        const rotor = m.pivots[0];
        if (rotor) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rotor.rotation.z = sweeperAngle(shifted);
        }
        continue;
      }
      if (m.h.kind === "combine-harvester") {
        const rig = m.pivots[0];
        if (rig) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rig.position.set(harvesterLane(shifted), 0, 0);
          const t = ((shifted % HARVESTER.period) + HARVESTER.period) % HARVESTER.period;
          rig.rotation.y = t / HARVESTER.period < 0.5 ? 0 : Math.PI;
        }
        continue;
      }
      if (m.h.kind === "pitchfork-slammer") {
        const fork = m.pivots[0];
        if (fork) {
          // Snap cycle: fork rides high while open, slams down to shut.
          const openness = snapOpenness(s.time + m.h.phase);
          fork.position.y = 1.2 + openness * 7.6;
        }
        continue;
      }
      if (m.h.kind === "farm-tractor") {
        const rig = m.pivots[0];
        if (rig) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rig.position.set(tractorLane(shifted), 0, 0);
          const t = ((shifted % TRACTOR.period) + TRACTOR.period) % TRACTOR.period;
          rig.rotation.y = t / TRACTOR.period < 0.5 ? 0 : Math.PI;
        }
        continue;
      }
      if (m.h.kind === "clam-snapper") {
        const shell = m.pivots[0];
        if (shell) {
          // Snap cycle: shell rides high while open, slams down to shut.
          const openness = snapOpenness(s.time + m.h.phase);
          shell.position.y = 2.4 + openness * 5.6;
        }
        continue;
      }
      if (m.h.kind === "eel-arc") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const arc = m.pivots[0];
        if (arc) {
          const last = mech?.eel?.last ?? -Infinity;
          arc.visible = s.time - last < EEL_ARC.flash;
        }
        continue;
      }
      if (m.h.kind === "bubble-geyser") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const shell = m.pivots[0];
        if (shell) {
          // Stateful like the hanabi shell: flies from launch to landing.
          const pending = mech?.geyser?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          shell.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / BUBBLE_GEYSER.fuse;
            shell.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * BUBBLE_GEYSER.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.geyser?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "flytrap-snapper") {
        const jaw = m.pivots[0];
        if (jaw) {
          // Snap cycle: jaw rides high while open, slams down to shut.
          const openness = snapOpenness(s.time + m.h.phase);
          jaw.position.y = 2.6 + openness * 5.4;
        }
        continue;
      }
      if (m.h.kind === "frog-gulp") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const tongue = m.pivots[0];
        if (tongue) {
          const last = mech?.frog?.last ?? -Infinity;
          tongue.visible = s.time - last < FROG_GULP.flash;
        }
        continue;
      }
      if (m.h.kind === "centipede-patrol") {
        const rig = m.pivots[0];
        if (rig) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rig.position.set(centipedeLane(shifted), 0, 0);
          const t = ((shifted % CENTIPEDE.period) + CENTIPEDE.period) % CENTIPEDE.period;
          rig.rotation.y = t / CENTIPEDE.period < 0.5 ? 0 : Math.PI;
          // Leg ripple: alternating tripod gait, visual nodes only.
          for (const leg of rig.children) {
            const n = leg.userData.leg as number | undefined;
            if (n === undefined) continue;
            leg.rotation.x = Math.sin(s.time * 9 + n * 1.05) * 0.35;
          }
        }
        continue;
      }
      if (m.h.kind === "pendulum-swinger") {
        const swing = m.pivots[0];
        if (swing) {
          // Snap cycle: bob hangs aside while open, sweeps center to strike.
          const openness = snapOpenness(s.time + m.h.phase);
          swing.rotation.z = openness * 0.95;
        }
        continue;
      }
      if (m.h.kind === "clockhand-sweeper") {
        const rotor = m.pivots[0];
        if (rotor) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rotor.rotation.z = clockhandAngle(shifted);
        }
        continue;
      }
      if (m.h.kind === "spring-launcher") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const shell = m.pivots[0];
        if (shell) {
          // Stateful like the geyser shell: flies from launch to landing.
          const pending = mech?.spring?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          shell.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / SPRING_LAUNCHER.fuse;
            shell.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * SPRING_LAUNCHER.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.spring?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "rolling-pin") {
        const swing = m.pivots[0];
        if (swing) {
          // Snap cycle: pin rolls aside while open, sweeps center to strike.
          const openness = snapOpenness(s.time + m.h.phase);
          swing.rotation.z = openness * 0.95;
        }
        continue;
      }
      if (m.h.kind === "mixer-blade") {
        const rotor = m.pivots[0];
        if (rotor) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rotor.rotation.z = mixerAngle(shifted);
        }
        continue;
      }
      if (m.h.kind === "firewall-gate") {
        const swing = m.pivots[0];
        if (swing) {
          // Snap cycle: firewall rolls aside while open, sweeps center to strike.
          const openness = snapOpenness(s.time + m.h.phase);
          swing.rotation.z = openness * 0.95;
        }
        continue;
      }
      if (m.h.kind === "antivirus-sweeper") {
        const rotor = m.pivots[0];
        if (rotor) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rotor.rotation.z = antivirusAngle(shifted);
        }
        continue;
      }
      if (m.h.kind === "glitch-mortar") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const packet = m.pivots[0];
        if (packet) {
          // Stateful like the geyser shell: flies from launch to landing.
          const pending = mech?.glitch?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          packet.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / GLITCH_LAUNCHER.fuse;
            packet.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * GLITCH_LAUNCHER.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.glitch?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "sandstone-crusher") {
        const swing = m.pivots[0];
        if (swing) {
          // Snap cycle: slab hoists while open, slams center to strike.
          const openness = snapOpenness(s.time + m.h.phase);
          swing.rotation.z = openness * 0.95;
        }
        continue;
      }
      if (m.h.kind === "anubis-sweeper") {
        const rotor = m.pivots[0];
        if (rotor) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          rotor.rotation.z = anubisAngle(shifted);
        }
        continue;
      }
      if (m.h.kind === "scarab-mortar") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const swarm = m.pivots[0];
        if (swarm) {
          // Stateful like the glitch packet: flies from launch to landing.
          const pending = mech?.scarab?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          swarm.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / SCARAB_LAUNCHER.fuse;
            swarm.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * SCARAB_LAUNCHER.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.scarab?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "toaster-launcher") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const toast = m.pivots[0];
        if (toast) {
          // Stateful like the geyser shell: flies from launch to landing.
          const pending = mech?.toaster?.pending;
          const flying = pending !== null && pending !== undefined && s.time < pending;
          toast.visible = flying;
          if (flying) {
            const f = 1 - (pending - s.time) / TOASTER_LAUNCHER.fuse;
            toast.position.set(0, 3 + Math.sin(f * Math.PI) * 16, f * TOASTER_LAUNCHER.range);
          }
        }
        const flash = m.pivots[1];
        if (flash) {
          const last = mech?.toaster?.lastBlast ?? -Infinity;
          const since = s.time - last;
          flash.visible = since < 0.45;
          if (flash.visible) {
            const grow = 0.5 + (since / 0.45) * 0.8;
            flash.scale.set(grow, grow * 0.7, grow);
          }
        }
        continue;
      }
      if (m.h.kind === "petal-gust") {
        const petals = m.pivots[0];
        if (petals) {
          const shifted = s.time + (m.h.delay ?? m.h.phase);
          const blowing = petalGustBlowing(shifted);
          petals.visible = blowing;
          if (blowing) {
            const kids = petals.children;
            for (let i = 0; i < kids.length; i++) {
              const petal = kids[i];
              // Golden-ratio scatter: deterministic spread without per-mesh state.
              const seed = (i * 0.61803398875) % 1;
              const lane = (i % 11) / 10 - 0.5;
              const row = Math.floor(i / 11) / 3;
              const f = (s.time * 0.55 + seed + row * 0.25) % 1;
              petal.position.set(
                lane * PETAL_GUST.halfW * 2 + Math.sin(s.time * 2 + seed * 9) * 1.2,
                0.6 + row * 1.6 + Math.sin(s.time * 3 + seed * 17) * 0.4,
                (f - 0.5) * PETAL_GUST.halfD * 2,
              );
              petal.rotation.set(seed * 9 + s.time * 2, seed * 17 + s.time * 3, 0);
            }
          }
        }
        continue;
      }
      if (m.h.kind === "catapult") {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const arm = m.pivots[0];
        const last = mech?.catapult?.last ?? -Infinity;
        if (arm) {
          const since = s.time - last;
          if (since < 0.25) {
            arm.rotation.x = -0.55 + (since / 0.25) * 1.45;
          } else if (since < CATAPULT.period) {
            arm.rotation.x = 0.9 - ((since - 0.25) / (CATAPULT.period - 0.25)) * 1.45;
          } else {
            arm.rotation.x = -0.55;
          }
        }
        const stone = m.pivots[1];
        const live = mech?.catapult?.stones[0];
        if (stone) {
          if (live) {
            const t = live.body.translation();
            m.root.updateMatrixWorld(true);
            stone.visible = true;
            m.root.worldToLocal(stone.position.set(t.x, t.y, t.z));
          } else {
            stone.visible = false;
          }
        }
        continue;
      }
      if (m.h.kind === "pelican" && m.pelican) {
        const pel = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.pelican;
        if (pel) {
          let aim = 0;
          if (pel.bite) {
            const car = s.body.translation();
            aim = dinosaurAimPitch(
              pel.pos.y + PELICAN.height,
              car.y,
              Math.hypot(car.x - pel.pos.x, car.z - pel.pos.z),
            );
          }
          posePelican(m.pelican, m.root, pel, s.time, aim);
        }
        continue;
      }
      if (m.h.kind === "anchor" && m.anchor) {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        const body = mech?.body;
        if (body && mech?.anchor) {
          const t = body.translation();
          m.root.position.set(t.x, t.y, t.z);
          m.root.rotation.y = m.h.yaw ?? 0;
          m.root.updateMatrixWorld(true);
          const a = mech.anchor;
          const yaw = m.h.yaw ?? 0;
          const far = a.fired
            ? s.dungeon.hookWorld(mech)
            : {
                x: m.h.x + Math.sin(yaw) * ANCHOR.chain,
                y: (m.h.y ?? 0) + 0.5,
                z: m.h.z + Math.cos(yaw) * ANCHOR.chain,
              };
          const local = m.root.worldToLocal(new T.Vector3(far.x, far.y, far.z));
          layAnchorChain(m.anchor, [0, 4.6, 0], [local.x, local.y, local.z]);
        }
        continue;
      }
      if (m.h.kind === "ship") {
        const body = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.body;
        if (body) m.root.position.copy(body.translation());
        continue;
      }
      if (m.h.kind === "spider" && m.spider) {
        const sp = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.spider;
        if (sp) poseSpider(m.spider, m.root, m.h.x, m.h.z, sp, s.time);
        continue;
      }
      if (m.h.kind === "cave-caterpillar" && m.caterpillar) {
        const cat = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.caterpillar;
        if (cat) poseCaterpillar(m.caterpillar, m.root, m.h.y ?? 0, cat, s.time, s.weather.night);
        continue;
      }
      if (m.h.kind === "cave-moth" && m.moth) {
        const mo = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.moth;
        if (mo) poseMoth(m.moth, m.root, m.h, mo, s.time, s.weather.night);
        continue;
      }
      if (m.h.kind === "cave-bat" && m.bat) {
        const bat = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.bat;
        if (bat) poseBat(m.bat, m.root, m.h, bat, s.time, s.weather.night);
        continue;
      }
      if (m.h.kind === "glow-mushroom" && m.mushroom) {
        const crushed = s.dungeon.mechanisms.find(({h})=>h.id===m.h.id)?.crushedAt;
        const fall = crushed===undefined ? 0 : Math.min(1, (s.time-crushed)/0.39);
        m.root.visible=fall<1;
        if (m.root.visible) {
          poseMushroom(m.mushroom, m.root, m.h, s.time, s.weather.night);
          m.root.scale.set(1+fall*0.35, 1-fall, 1+fall*0.35);
          m.root.rotation.z=fall*1.35;
        }
        continue;
      }
      if (m.fairy || m.firefly || m.h.kind === "cloud-puff") {
        const hit = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id)?.crushedAt;
        const t = hit === undefined ? 0 : Math.min(1, (s.time - hit) / 0.45);
        m.root.visible = t < 1;
        if (!m.root.visible) continue;
        if (m.h.kind === "cloud-puff") {
          m.root.scale.set(1 + t * 0.4, 1 - t, 1 + t * 0.4);
        } else {
          if (m.fairy) poseFairy(m.fairy, m.root, m.h, s.time, s.weather.night);
          if (m.firefly) poseFirefly(m.firefly, m.root, m.h, s.time, s.weather.night);
          m.root.position.y += t * 6;
          m.root.scale.setScalar(1 - t);
        }
        continue;
      }
      if (m.h.kind === "asteroid" && m.asteroid) {
        const a = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.asteroid;
        if (a) {
          const half = ASTEROID.laneLength / 2;
          const offset = ((a.t * ASTEROID.speed) % ASTEROID.laneLength) - half;
          poseAsteroid(
            m.asteroid,
            m.root,
            a.center.x + Math.sin(a.yaw) * offset,
            a.altitude,
            a.center.z + Math.cos(a.yaw) * offset,
            s.time,
          );
        }
        continue;
      }
      if (m.h.kind === "meteor" && m.meteor) {
        const mo = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.meteor;
        if (mo) poseMeteor(m.meteor, m.root, mo.x, mo.y, mo.z, mo.live, s.time);
        continue;
      }
      if (m.h.kind === "alien" && m.alien) {
        const al = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.alien;
        if (al) poseAlien(m.alien, m.root, al.pos.x, m.h.y ?? 0, al.pos.z, al.yaw, al.phase);
        continue;
      }
      if (m.h.kind === "ufo" && m.ufo) {
        const u = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.ufo;
        if (u)
          poseUfo(
            m.ufo,
            m.root,
            u.pos.x,
            u.pos.y,
            u.pos.z,
            u.yaw,
            s.time < u.beamUntil ? s.body.translation() : null,
            s.time,
          );
        continue;
      }
      if (m.h.kind === "teeter-totter") {
        const body = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.body;
        if (body) {
          m.root.position.copy(body.translation());
          m.root.quaternion.copy(body.rotation());
        }
        continue;
      }
      if (m.h.kind === "mailbox" && m.mailbox) {
        const mb = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.mailbox;
        poseMailbox(m.mailbox, m.root, m.h, mb, s.time);
        continue;
      }
      if (m.h.kind === "birthday-candle") {
        const body = s.dungeon.mechanisms.find(
          ({ h }) => h.id === m.h.id,
        )?.body;
        if (body) {
          m.root.position.copy(body.translation());
          m.root.quaternion.copy(body.rotation());
        }
        m.pivots.forEach((f, i) => {
          const base = (f.userData.base as number | undefined) ?? 1;
          const w =
            1 +
            0.12 * Math.sin(s.time * 13 + m.h.phase + i * 2.1) +
            0.06 * Math.sin(s.time * 29 + i * 1.3);
          f.scale.set(base * w, base * (1 + (w - 1) * 1.6), base * w);
        });
        continue;
      }
      if (m.h.kind === "helium-balloon" && m.balloon) {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        poseBalloon(m.balloon, m.root, mech, s, s.time);
        continue;
      }
      if (m.h.kind === "birthday-card" && m.card) {
        const mech = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id);
        poseBirthdayCard(m.card, m.root, mech, m.h, s);
        continue;
      }
      if (m.h.kind === "lime-chomper") {
        m.pivots[0].rotation.x = -0.82 * limeJawPose(s.time + m.h.phase).openness;
        continue;
      }
      const open = snapOpenness(s.time + m.h.phase);
      if (m.h.kind === "hands" && m.pivots.length >= 2) {
        m.pivots[0].rotation.z = -0.79 + open * 1.75;
        m.pivots[1].rotation.z = 0.79 - open * 1.75;
      } else if (m.h.kind === "scissors" && m.pivots.length >= 2) {
        m.pivots[0].rotation.z = -(0.02 + open * 0.6);
        m.pivots[1].rotation.z = 0.02 + open * 0.6;
      } else if (m.h.kind === "clippers" && m.pivots.length >= 2) {
        m.pivots[0].rotation.x = 0.22 - open * 1.27;
        m.pivots[1].rotation.x = 0.05 + open * 0.85;
      } else if (m.h.kind === "cup" && m.pivots.length >= 1) {
        m.pivots[0].position.y = 1.2 + open * 7;
      } else if (m.h.kind === "clip" && m.pivots.length >= 1) {
        // Flat ramp while crossable; the jaw snaps up when the trap fires.
        m.pivots[0].rotation.x = (1 - open) * -1.15;
      } else if (m.h.kind === "flagpole" && m.pivots.length >= 1) {
        const knocked = s.guidedPipe.knocked;
        m.pivots[0].position.y =
          knocked?.id === m.h.id
            ? Math.max(0.6, 29.5 - (s.time - knocked.at) * 25)
            : 29.5;
      } else if (m.h.kind === "robot" && m.pivots.length >= 2) {
        // Arms wind up while crossable, then smash down on the stomp.
        m.pivots[0].rotation.x = open * -1.2;
        m.pivots[1].rotation.x = open * -1.2;
        if (m.laser) {
          const shifted = s.time + m.h.phase;
          m.laser.rotation.y = robotLaserAngle(shifted);
          m.laser.visible = robotLaserFiring(shifted);
        }
      } else if (isChristmasLethal(m.h.kind)) {
        poseChristmasLethal(m.h.kind, m.pivots, open);
      } else if (isCandyLethal(m.h.kind)) {
        poseCandyLethal(m.h.kind, m.pivots, open);
      } else if (m.h.kind === "kraken-tentacle") {
        const yaw = s.dungeon.mechanisms.find(({ h }) => h.id === m.h.id)?.krakenYaw
          ?? m.root.rotation.y;
        poseBayHazard(m.h.kind, m.pivots, open, s.time + m.h.phase, yaw - m.root.rotation.y);
      } else if (isSweetDream(m.h.kind)) {
        poseSweetDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isWinterDream(m.h.kind)) {
        poseWinterDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isSpookyDream(m.h.kind)) {
        poseSpookyDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isToyboxDream(m.h.kind)) {
        poseToyboxDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isStuntDream(m.h.kind)) {
        poseStuntDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isIndustrialDream(m.h.kind)) {
        poseIndustrialDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isOutdoorDream(m.h.kind)) {
        poseOutdoorDream(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isTempleDecor(m.h.kind)) {
        poseTempleDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isWestDecor(m.h.kind)) {
        poseWestDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isBayDecor(m.h.kind)) {
        poseBayDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isCloudDecor(m.h.kind)) {
        poseCloudDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isMedievalDecor(m.h.kind)) {
        poseMedievalDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isNeonDecor(m.h.kind)) {
        poseNeonDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isSakuraDecor(m.h.kind)) {
        poseSakuraDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isFarmDecor(m.h.kind)) {
        poseFarmDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isUnderwaterDecor(m.h.kind)) {
        poseUnderwaterDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isInsectDecor(m.h.kind)) {
        poseInsectDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isClockworkDecor(m.h.kind)) {
        poseClockworkDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isKitchenDecor(m.h.kind)) {
        poseKitchenDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isDigitalDecor(m.h.kind)) {
        poseDigitalDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (isEgyptDecor(m.h.kind)) {
        poseEgyptDecor(m.h.kind, m.pivots, s.time + m.h.phase);
      } else if (m.h.kind === "candle" || m.h.kind === "road-flames") {
        m.pivots.forEach((f, i) => {
          const base = (f.userData.base as number | undefined) ?? 1;
          const w =
            1 +
            0.12 * Math.sin(s.time * 13 + m.h.phase + i * 2.1) +
            0.06 * Math.sin(s.time * 29 + i * 1.3);
          f.scale.set(base * w, base * (1 + (w - 1) * 1.6), base * w);
        });
      }
    }
    if (this.candlePool.length === 0) this.candlePool = buildCandleLightPool();
    for (const light of this.candlePool) if (!light.parent) this.add(light);
    const focus = s.body.translation();
    assignCandleLights(
      this.candlePool,
      this.candleSources(),
      new T.Vector3(focus.x, focus.y, focus.z),
      s.weather.night && !s.courseTrack?.custom,
      s.time,
    );
    if (this.mysticPool.length === 0) this.mysticPool = buildMysticLightPool();
    for (const light of this.mysticPool) if (!light.parent) this.add(light);
    assignMysticLights(
      this.mysticPool,
      this.mysticSources(),
      new T.Vector3(focus.x, focus.y, focus.z),
      s.weather.night && !s.courseTrack?.custom,
      s.time,
    );
  }
  candleSources(): CandleSource[] {
    return this.models
      .filter((m) => m.h.kind === "candle")
      .map((m) => ({
        id: m.h.id,
        x: m.root.position.x,
        z: m.root.position.z,
        y: m.root.position.y,
        phase: m.h.phase,
      }));
  }
  candleLightStats() {
    return {
      active: this.candlePool.filter((l) => l.visible).length,
      total: CANDLE_LIGHT_COUNT,
    };
  }
  mysticSources(): MysticSource[] {
    const colors = MYSTIC_SOURCE_COLORS;
    return this.models
      .filter((m) => m.root.visible && m.h.kind in colors)
      .map((m) => ({
        id: m.h.id,
        kind: m.h.kind,
        x: m.root.position.x,
        z: m.root.position.z,
        y: m.root.position.y,
        phase: m.h.phase,
        color: colors[m.h.kind],
      }));
  }
  mysticLightStats() {
    return {
      active: this.mysticPool.filter((l) => l.visible).length,
      total: this.mysticPool.length,
    };
  }
  inspect() {
    return this.models.map((m) => ({
      id: m.h.id,
      kind: m.h.kind,
      triangles: m.triangles,
      animated: m.h.kind === "cloud-puff" || !!m.chocolate || m.pivots.length > 0 || !!m.dinosaur || !!m.pelican || !!m.anchor || !!m.spider || !!m.mailbox || !!m.balloon || !!m.card || !!m.caterpillar || !!m.moth || !!m.bat || !!m.mushroom || !!m.fairy || !!m.firefly || !!m.asteroid || !!m.meteor || !!m.alien || !!m.ufo || m.h.kind === "ship" || m.h.kind === "teeter-totter" || (!!m.machine && m.h.kind !== "start-gate"),
    }));
  }
}
