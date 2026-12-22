import { beforeAll, expect, it } from "vitest";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
  type CustomSolid,
} from "../src/custom-level";
import { bumperDamage, CAROUSEL_OMEGA } from "../src/fairground";
import original from "../levels/official/stunt-parks/Fairground.json";
import clone from "../levels/Fairground-Clone.json";
beforeAll(initPhysics);
function fixture(
  prefabs: CustomPrefab[],
  spawn = { x: 0, y: 2.1, z: -40, yaw: 0 },
  extraSolids: CustomSolid[] = [],
) {
  const level = blankLevel("Fairground Fixture");
  level.prefabs = prefabs;
  level.solids = [...level.solids, ...extraSolids];
  level.spawn = spawn;
  registerCustomTrack(toTrack(validateCustomLevel(level)));
  const sim = new Simulation();
  sim.setTuning({ gravity: 1, carouselSpeed: 1, carouselRestriction: 5, bumperSpeed: 1 });
  sim.startTrack("custom:fairground-fixture");
  return sim;
}
it("keeps the clone's rides and adds the official eight-ring course and gold gift challenge", () => {
  expect(validateCustomLevel(original).collectibles).toHaveLength(8);
  expect(validateCustomLevel(clone).collectibles).toHaveLength(26);
  expect(validateCustomLevel(original).limit).toBe(480);
  expect(original.medals.gold).toBe(300);
  const arena = clone.prefabs.find((p) => p.kind === "bumper-arena")!;
  expect(
    clone.collectibles.some(
      (r) => Math.abs(r.x - arena.x) < 30 && Math.abs(r.z - arena.z) < 23,
    ),
  ).toBe(true);
  expect(clone.collectibles).toEqual(expect.arrayContaining(original.collectibles));
  expect(original.prefabs.slice(0, clone.prefabs.length)).toEqual(clone.prefabs);
  expect(original.solids.slice(0, clone.solids.length)).toEqual(clone.solids);
  const challenge = original.prefabs.slice(clone.prefabs.length);
  expect(challenge.filter(p => p.kind === "gold-gift")).toHaveLength(1);
  expect(challenge.some(p => p.kind === "nitro-barrel")).toBe(true);
  for (const kind of [
    "carousel",
    "bumper-arena",
    "hot-air-balloon",
    "hammer",
    "teeth",
    "burner",
    "axe",
  ])
    expect(original.prefabs.some((p) => p.kind === kind)).toBe(true);
  expect(original.solids.filter((s) => s.kind === "lava")).toHaveLength(6);
});
it("carries an unpowered vehicle around a safe carousel bay for twenty seconds", () => {
  const sim = fixture([{ id: "ride", kind: "carousel", x: 0, z: 0 }], {
    x: 0,
    y: 3.1,
    z: 17,
    yaw: Math.PI / 2,
  });
  try {
    sim.run(20);
    const state = sim.snapshot();
    expect(state.fairground.rideSeconds, JSON.stringify(state)).toBeGreaterThan(
      18,
    );
    expect(state.fairground.explosions).toBe(0);
    expect(Math.hypot(state.position.x, state.position.z)).toBeLessThan(25);
    expect(Math.hypot(state.position.x, state.position.z)).toBeGreaterThan(10);
    expect(Math.hypot(state.position.x, state.position.z - 17)).toBeGreaterThan(
      15,
    );
    expect(state.position.y).toBeGreaterThan(2);
    expect(state.integrity).toBeGreaterThan(0.9);
  } finally {
    sim.dispose();
  }
});
it("carousel speed tuning drives the platform and marked traps launch the car without wrecking it", () => {
  const sim = fixture([{ id: "ride", kind: "carousel", x: 0, z: 0 }]);
  try {
    sim.setTuning({ carouselSpeed: 2 });
    sim.run(1);
    const c = sim.fairground.carousels[0];
    expect(c.angle).toBeCloseTo(CAROUSEL_OMEGA * 2, 8);
    const angle = c.angle + Math.PI / 3;
    sim.body.setTranslation(
      { x: Math.sin(angle) * 17, y: 3.1, z: Math.cos(angle) * 17 },
      true,
    );
    sim.run(0.1);
    expect(sim.fairground.explosions).toBe(1);
    expect(sim.status).toBe("driving");
    expect(sim.body.linvel().y).toBeGreaterThan(20);
    expect(sim.damageEvents.filter(e => e.source === "carousel-trap")).toHaveLength(1);
  } finally {
    sim.dispose();
  }
});
it("calibrates mutual bumper damage by relative momentum", () => {
  expect(bumperDamage(60 * 0.44704, 3000, 3000)).toBeCloseTo(0.25);
  expect(bumperDamage(30 * 0.44704, 3000, 3000)).toBeCloseTo(0.125);
  expect(bumperDamage(0, 3000, 3000)).toBe(0);
  expect(bumperDamage(60 * 0.44704, 6000, 3000)).toBeLessThan(0.25);
});
it("lower carousel restriction allows more movement relative to the deck", () => {
  const relativeSpeeds: number[] = [];
  for (const restriction of [0.1, 5]) {
    const sim = fixture([{ id: "ride", kind: "carousel", x: 0, z: 0 }], {
      x: 0,
      y: 3.1,
      z: 17,
      yaw: Math.PI / 2,
    });
    try {
      expect(sim.tuning.carouselRestriction).toBe(5);
      sim.setTuning({ carouselRestriction: restriction });
      sim.run(1);
      expect(sim.fairground.riding).toBe("ride");
      sim.body.applyImpulse({ x: sim.body.mass() * 5, y: 0, z: 0 }, true);
      sim.run(0.15);
      const deck = sim.fairground.deckVelocity(),
        velocity = sim.body.linvel();
      relativeSpeeds.push(Math.hypot(velocity.x - deck.x, velocity.z - deck.z));
      expect(() => sim.setTuning({ carouselRestriction: 10.1 })).toThrow();
      expect(() => sim.setTuning({ carouselRestriction: 0 })).toThrow();
    } finally {
      sim.dispose();
    }
  }
  expect(relativeSpeeds[0]).toBeGreaterThan(relativeSpeeds[1] * 1.5);
});
it("bumper cars vary their behavior without a player, and only some choose to attack one", () => {
  const sim = fixture([{ id: "arena", kind: "bumper-arena", x: 0, z: 0 }]);
  try {
    const absent = new Set<string>(),
      present = new Set<string>();
    for (let i = 0; i < 32; i++) {
      sim.run(0.25);
      for (const car of sim.fairground.bumpers) {
        absent.add(car.mode);
        expect(car.aggressive).toBe(false);
      }
    }
    for (const mode of ["cruise", "wander", "ram-car", "reverse"])
      expect(absent.has(mode)).toBe(true);
    sim.run(60);
    expect(
      sim.fairground.bumpers.filter(
        (car) => Math.hypot(car.body.linvel().x, car.body.linvel().z) > 0.5,
      ).length,
    ).toBeGreaterThanOrEqual(3);
    sim.body.setTranslation({ x: 0, y: 2.1, z: 0 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    for (let i = 0; i < 32; i++) {
      sim.run(0.25);
      for (const car of sim.fairground.bumpers) present.add(car.mode);
      expect(
        sim.fairground.bumpers.filter((car) => car.aggressive).length,
      ).toBeLessThanOrEqual(2);
    }
    expect(present.has("ram-player")).toBe(true);
    expect(present.has("ram-car")).toBe(true);
    expect(present.has("reverse")).toBe(true);
  } finally {
    sim.dispose();
  }
});
it("bumper speed tuning scales physical patrol speed and survives reset", () => {
  const speeds: number[] = [];
  for (const multiplier of [0.5, 2]) {
    const sim = fixture([{ id: "arena", kind: "bumper-arena", x: 0, z: 0 }]);
    try {
      // Measure the speed setting without another car interrupting the run.
      sim.fairground.bumpers
        .slice(1)
        .forEach((car, i) =>
          car.body.setTranslation({ x: 70, y: 1.2, z: 50 + i * 7 }, true),
        );
      sim.setTuning({ bumperSpeed: multiplier });
      sim.run(0.05);
      const velocity = sim.fairground.bumpers[0].body.linvel();
      speeds.push(Math.hypot(velocity.x, velocity.z));
      sim.startTrack("custom:fairground-fixture");
      expect(sim.tuning.bumperSpeed).toBe(multiplier);
    } finally {
      sim.dispose();
    }
  }
  expect(speeds[1]).toBeGreaterThan(speeds[0] * 3);
});
it("bumper cars patrol, chase an intruder and take real mutual collision damage", () => {
  const sim = fixture([{ id: "arena", kind: "bumper-arena", x: 0, z: 0 }]);
  try {
    sim.run(0.5);
    expect(sim.fairground.bumpers.every((b) => !b.aggressive)).toBe(true);
    sim.body.setTranslation({ x: 0, y: 2.1, z: -21 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 60 * 0.44704 }, true);
    sim.run(0.45);
    expect(sim.fairground.bumpers.some((b) => b.mode === "reverse")).toBe(true);
    expect(sim.fairground.impacts.length).toBeGreaterThan(0);
    expect(sim.fairground.bumpers.some((b) => b.health < 1)).toBe(true);
    expect(sim.snapshot().integrity).toBeLessThan(0.99);
    expect(sim.fairground.impacts[0].playerDamage).toBeGreaterThan(0.1);
  } finally {
    sim.dispose();
  }
});
it("balloons drop at 5–10 second intervals; peels expire and both airborne and ground hits skid", () => {
  const sim = fixture([
    { id: "balloon", kind: "hot-air-balloon", x: 20, y: 20, z: 20 },
  ]);
  try {
    sim.run(10);
    expect(sim.fairground.bananas.length).toBeGreaterThan(0);
    const peel = sim.fairground.bananas[0];
    expect(peel.grounded).toBe(true);
    expect(peel.expires - peel.groundedAt).toBeGreaterThanOrEqual(5);
    expect(peel.expires - peel.groundedAt).toBeLessThanOrEqual(7);
    expect(peel.expires - sim.time).toBeLessThanOrEqual(7);
    sim.body.setTranslation({ x: peel.x, y: 1.8, z: peel.z }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 8 }, true);
    sim.run(0.15);
    expect(sim.fairground.slipping).toBe(true);
    const input = sim.fairground.controls({
      throttle: 1,
      brake: 1,
      handbrake: 1,
      steer: 0,
    });
    expect(input.throttle).toBe(0);
    expect(input.brake).toBe(0);
    expect(input.handbrake).toBe(0);
    expect(Math.abs(input.steer!)).toBeGreaterThanOrEqual(0.55);
    sim.body.setTranslation({ x: -50, y: 2.1, z: -50 }, true);
    sim.run(1.1);
    expect(sim.fairground.slipping).toBe(false);
    sim.run(19);
    expect(sim.fairground.drops.length).toBeGreaterThan(2);
    for (const drop of sim.fairground.drops)
      expect(drop.interval).toBeGreaterThanOrEqual(5);
    for (const drop of sim.fairground.drops)
      expect(drop.interval).toBeLessThanOrEqual(10);
    expect(sim.fairground.bananas.some((b) => b.id === peel.id)).toBe(false);
    for (
      let i = 0;
      i < 1200 && !sim.fairground.bananas.some((b) => !b.grounded);
      i++
    )
      sim.step();
    const falling = sim.fairground.bananas.find((b) => !b.grounded);
    if (!falling)
      throw new Error(
        "Expected an airborne banana in the seeded drop sequence",
      );
    sim.body.setTranslation({ x: falling.x, y: falling.y, z: falling.z }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    sim.run(0.05);
    expect(sim.fairground.slipping).toBe(true);
  } finally {
    sim.dispose();
  }
});
it("peels splat on elevated track decks instead of falling to y=0", () => {
  const sim = fixture(
    [{ id: "balloon", kind: "hot-air-balloon", x: 20, y: 20, z: 20 }],
    { x: -60, y: 2.1, z: -60, yaw: 0 },
    [
      { id: "deck", kind: "road", x: 20, y: 8, z: 20, w: 40, h: 1, d: 40, color: 0x888888 },
    ],
  );
  try {
    sim.run(12);
    const splat = sim.fairground.bananas.find((b) => b.grounded);
    expect(splat, "a peel should have splatted on the deck").toBeDefined();
    expect(splat!.y).toBeCloseTo(8.5 + 0.22, 1);
  } finally {
    sim.dispose();
  }
});
it("peels over lava burn up instead of splatting through to the ground", () => {
  const sim = fixture(
    [{ id: "balloon", kind: "hot-air-balloon", x: 20, y: 20, z: 20 }],
    { x: -60, y: 2.1, z: -60, yaw: 0 },
    [
      { id: "lake", kind: "lava", x: 20, y: 2, z: 20, w: 40, h: 2, d: 40, color: 0xff4400 },
    ],
  );
  try {
    for (let t = 0; t < 15; t += 0.25) {
      sim.run(0.25);
      for (const b of sim.fairground.bananas)
        expect(b.grounded, `peel ${b.id} must not splat over lava`).toBe(false);
    }
  } finally {
    sim.dispose();
  }
});
