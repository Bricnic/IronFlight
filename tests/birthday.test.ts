import { Quaternion, Vector3 } from "three";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import { officialFileTracks } from "../src/official-levels";
import {
  blankLevel,
  BIRTHDAY_PREFAB_KINDS,
  DUNGEON_PREFAB_KINDS,
  PREFAB_KINDS,
  prefabSection,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import {
  BALLOON,
  BIRTHDAY_CANDLE,
  DUNGEON_STRIKE,
  dungeonHazards,
} from "../src/dungeon-hazards";
import { buildDungeonModel } from "../src/dungeon-view";
import { GIFT_CRUSHER, giftCrusherPose } from "../src/gift-crusher";
import { touches } from "../src/contacts";

beforeAll(initPhysics);

beforeEach(() => {
  const ctx = {
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 10 }),
  };
  vi.stubGlobal("document", {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ctx,
    }),
    createElementNS: () => ({
      addEventListener: () => {},
      removeEventListener: () => {},
      src: "",
    }),
  });
});

function fixture(name: string, prefabs: CustomPrefab[]) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  return sim;
}

it("builds an editor-placeable lethal gift crusher with two synchronized pairs", () => {
  expect(prefabSection("gift-crusher")).toBe("lethal");
  const model = buildDungeonModel({ id: "trap", kind: "gift-crusher", x: 0, z: 0, phase: 0 });
  const left = model.root.getObjectByName("left-gifts")!;
  const right = model.root.getObjectByName("right-gifts")!;
  for (const t of [0, 2, 2.4, 2.58, 2.6, 2.7, 3, 3.6, 6.18]) {
    model.giftCrusher!(t);
    const pose = giftCrusherPose(t);
    expect(right.position.x).toBeCloseTo(GIFT_CRUSHER.box + pose.gap);
    expect(left.position.x).toBeCloseTo(-right.position.x);
    expect(pose.striking).toBe([2.58, 2.6, 6.18].includes(t));
  }
  expect(giftCrusherPose(GIFT_CRUSHER.impact).gap).toBeCloseTo(0);
});

it("ignores parked boxes, closing edges, the closed hold, reopening and overflights, then wrecks at center", () => {
  const sim = fixture("Devil gifts", [
    { id: "trap", kind: "gift-crusher", x: 0, y: 2, z: 40, yaw: Math.PI / 2 },
  ]);
  try {
    const check = (time: number, x = 0, z = 40, y = 4) => {
      sim.time = time;
      sim.body.setTranslation({ x, y, z }, true);
      sim.dungeon.after();
    };
    check(0, 0, 48);
    check(1);
    check(2.4);
    check(2.58, 0, 44);
    check(2.58, 5);
    check(2.58, 0, 40, 9);
    check(2.69);
    check(3);
    expect(sim.snapshot().integrity).toBe(1);
    expect(sim.dungeon.mechanisms[0].contacts).toBe(0);
    check(6.18);
    expect(sim.status).toBe("wrecked");
    expect(sim.snapshot().integrity).toBe(0);
    expect(sim.damageEvents.some(e => e.source === "gift-crusher")).toBe(true);
    expect(sim.dungeon.mechanisms[0].contacts).toBe(1);
    expect(sim.parts.get("chassis-front")!.body!.linvel().y).toBeGreaterThan(0);
  } finally {
    sim.dispose();
  }
});

it("honors a disabled crusher hurtbox", () => {
  const sim = fixture("Harmless gifts", [
    { id: "trap", kind: "gift-crusher", x: 0, z: 40, enableHurtbox: false },
  ]);
  try {
    sim.time = GIFT_CRUSHER.impact;
    sim.body.setTranslation({ x: 0, y: 2, z: 40 }, true);
    sim.dungeon.after();
    expect(sim.snapshot().integrity).toBe(1);
  } finally {
    sim.dispose();
  }
});

it("keeps real pickups distinct and re-arms Birthday Table Loop's crushers after a safe pass", () => {
  const track = officialFileTracks.find(t => t.id === "custom:birthday-table-loop")!;
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  try {
    const traps = sim.dungeon.mechanisms.filter(m => m.h.kind === "gift-crusher");
    expect(traps).toHaveLength(9);
    const run = sim.trackRun!;
    expect(run.gifts.boxes).toHaveLength(5);
    expect(touches(traps[4].h, run.gifts.bonus!)).toBe(true);
    for (const m of traps) {
      expect(m.colliders).toHaveLength(0);
      for (const box of run.gifts.boxes) expect(touches(m.h, box)).toBe(false);
    }
    const first = traps[0];
    sim.body.setTranslation({ x: first.h.x, y: 1.8, z: first.h.z + 5 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: -20 }, true);
    for (let i = 0; i < 60; i++) sim.step({});
    expect(sim.body.translation().z).toBeLessThan(first.h.z);
    expect(sim.status).toBe("driving");
    expect(run.gifts.count).toBe(0);
    sim.body.setTranslation({ x: first.h.x, y: 1.8, z: first.h.z }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 450 && sim.status === "driving"; i++) sim.step({ brake: 1 });
    expect(first.contacts).toBe(1);
    expect(sim.status).toBe("wrecked");
    expect(run.gifts.count).toBe(0);
  } finally {
    sim.dispose();
  }
});

it("registers the birthday prefabs with models and no strike entries", () => {
  for (const kind of ["birthday-candle", "helium-balloon"]) {
    expect(PREFAB_KINDS).toContain(kind);
    expect(DUNGEON_PREFAB_KINDS).toContain(kind);
    expect(BIRTHDAY_PREFAB_KINDS).toContain(kind);
    expect((DUNGEON_STRIKE as Record<string, unknown>)[kind]).toBeUndefined();
    const model = buildDungeonModel({ id: kind, kind: kind as never, x: 0, z: 0, phase: 0 });
    expect(model.triangles, kind).toBeGreaterThan(0);
  }
  const level = validateCustomLevel({
    ...blankLevel("Birthday Parking"),
    prefabs: [
      { id: "c", kind: "birthday-candle", x: 0, z: 0 },
      { id: "b", kind: "helium-balloon", x: 0, z: 0 },
    ],
  });
  expect(dungeonHazards(toTrack(level)).map((h) => h.kind)).toEqual([
    "birthday-candle",
    "helium-balloon",
  ]);
});

it("birthday candle is decor standing, dragon-fire once knocked over", () => {
  const sim = fixture("Candle Burn", [
    { id: "c", kind: "birthday-candle", x: 0, z: 40 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "birthday-candle")!;
    // Parked against the standing candle: decor, no ignition.
    sim.body.setTranslation({ x: 0, y: 2, z: 40 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 60; i++) sim.step({ brake: 1 });
    expect(mech().candle!.tipped).toBe(false);
    expect(sim.fireDamageTaken).toBe(0);
    // Knock it flat: past 45 degrees, the burning tip ignites the car.
    const tipped = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 1.35);
    mech().body!.setRotation(
      { x: tipped.x, y: tipped.y, z: tipped.z, w: tipped.w },
      true,
    );
    for (let i = 0; i < 12; i++) sim.step({ brake: 1 });
    expect(mech().candle!.tipped).toBe(true);
    // First 50 ms tick lands ~5% of max integrity through the fire path.
    expect(sim.fireDamageTaken).toBeGreaterThan(0);
    expect(sim.fireDamageTaken).toBeLessThan(0.12);
    // inFlames is only set on tick steps, so sample across one tick period.
    let flamed = false;
    for (let i = 0; i < 12; i++) {
      sim.step({ brake: 1 });
      flamed = flamed || sim.inFlames;
    }
    expect(flamed).toBe(true);
    expect(sim.damageEvents.some((e) => e.source === "birthday-candle")).toBe(true);
    // Keep burning: soot darkens through the dragon-fire scorch path, and
    // every 20% burned breaks one more part.
    for (let i = 0; i < 600; i++) sim.step({ brake: 1 });
    expect(sim.scorch).toBeGreaterThan(0.2);
    const breaks = sim.damageEvents.filter(
      (e) => e.source === "birthday-candle" && e.part !== "chassis-front",
    );
    expect(breaks.length).toBeGreaterThanOrEqual(1);
    expect(breaks.length).toBeLessThanOrEqual(
      Math.floor(sim.fireDamageTaken / BIRTHDAY_CANDLE.breakStep) + 1,
    );
    expect([...sim.parts.values()].some((p) => !!p.body)).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("helium balloon hooks a part, hauls up, pops and tumbles the car", () => {
  const sim = fixture("Balloon Ride", [
    { id: "b", kind: "helium-balloon", x: 0, z: 60 },
  ]);
  try {
    const mech = () =>
      sim.dungeon.mechanisms.find((m) => m.h.kind === "helium-balloon")!;
    sim.body.setTranslation({ x: 0, y: 2, z: 60 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 120 && !mech().balloon!.hooked; i++)
      sim.step({ brake: 1 });
    expect(mech().balloon!.hooked).toBe(true);
    expect(sim.parts.has(mech().balloon!.partId)).toBe(true);
    const hookY = mech().balloon!.hookY;
    expect(hookY).toBeGreaterThan(0);
    // Full throttle cannot beat the haul: the car climbs at winch pace.
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 30; i++) sim.step({ throttle: 1 });
    expect(sim.body.linvel().y).toBeGreaterThan(BALLOON.dragSpeed * 0.8);
    expect(sim.body.translation().y).toBeGreaterThan(hookY + 2);
    // Past ~25 units above the hook point the balloon pops.
    for (let i = 0; i < 600 && !mech().balloon!.popped; i++)
      sim.step({ throttle: 1 });
    expect(mech().balloon!.popped).toBe(true);
    expect(sim.body.translation().y).toBeGreaterThanOrEqual(
      hookY + BALLOON.popHeight - 2,
    );
    expect(
      sim.damageEvents.some((e) => e.source === "helium-balloon-pop"),
    ).toBe(true);
    // The pop kicks a rapid tumble with brief control loss.
    const spin = sim.body.angvel();
    expect(Math.hypot(spin.x, spin.y, spin.z)).toBeGreaterThan(8);
    expect(sim.dungeon.balloonHolding).toBe(true);
    for (let i = 0; i < 600 && sim.dungeon.balloonHolding; i++)
      sim.step({ throttle: 1, steer: 1 });
    expect(sim.dungeon.balloonHolding).toBe(false);
    expect(sim.snapshot().dungeon.hazards.find((h) => h.kind === "helium-balloon")!.popped).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("Bouncy House gates trigger in order at track height", () => {
  const id = "custom:bouncy-house" as const;
  registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
  const sim = new Simulation();
  try {
    sim.startTrack(id);
    // Teleport before each gate, face through its plane, check progress.
    // Throttle follows the nose, so each leg sets its heading first.
    const gates = sim.trackRun!.track.checkpoints;
    expect(gates).toHaveLength(4);
    gates.forEach((gate, i) => {
      sim.body.setTranslation({
        x: gate.x - gate.nx * 5,
        y: gate.y,
        z: gate.z - gate.nz * 5,
      }, true);
      const q = new Quaternion().setFromAxisAngle(
        new Vector3(0, 1, 0),
        Math.atan2(gate.nx, gate.nz),
      );
      sim.body.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }, true);
      sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      sim.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      for (let s = 0; s < 120; s++) sim.step({ throttle: 1 });
      expect(sim.trackRun!.checkpoint, `gate ${i}`).toBe(i + 1);
    });
    expect(sim.trackRun!.status).toBe("completed");
  } finally {
    sim.dispose();
  }
});

it("birthday candles stand undisturbed for 30s on every birthday track", () => {
  for (const id of [
    "custom:birthday-cake-circuit",
    "custom:birthday-table-loop",
    "custom:bouncy-house",
  ] as const) {
    registerCustomTrack(officialFileTracks.find((t) => t.id === id)!);
    const sim = new Simulation();
    try {
      sim.startTrack(id);
      for (let i = 0; i < 3600; i++) sim.step({});
      const candles = [sim, ...sim.resizedPrefabs.map(p => p.sim)]
        .flatMap(s => s.dungeon.mechanisms)
        .filter(m => m.h.kind === "birthday-candle");
      const placed = sim.trackRun!.track.custom!.prefabs.filter(p => p.kind === "birthday-candle");
      expect(placed.length, id).toBeGreaterThan(0);
      expect(candles, id).toHaveLength(placed.length);
      for (const m of candles) {
        const q = m.body!.rotation();
        const upY = 1 - 2 * (q.x * q.x + q.z * q.z);
        const t = m.body!.translation();
        expect(upY, `${id} ${m.h.id} upright`).toBeGreaterThan(
          BIRTHDAY_CANDLE.tiltCos,
        );
        expect(
          Math.hypot(t.x - m.h.x, t.z - m.h.z),
          `${id} ${m.h.id} unmoved`,
        ).toBeLessThan(BIRTHDAY_CANDLE.displace);
      }
    } finally {
      sim.dispose();
    }
  }
});
