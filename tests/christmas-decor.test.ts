import { beforeAll, expect, it } from "vitest";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { prefabSection } from "../src/custom-level";
import { PropView } from "../src/prop-view";
import { officialTracks } from "../src/official-levels";
import { isMarket } from "../src/winter-market";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  CHRISTMAS_PREFAB_KINDS,
  DUNGEON_PREFAB_KINDS,
  isChristmasDecor,
  placeInLevel,
  PREFAB_KINDS,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import { DUNGEON_STRIKE, dungeonHazards } from "../src/dungeon-hazards";
import { buildDungeonModel } from "../src/dungeon-view";
import { buildChristmasDecor } from "../src/christmas-view";

beforeAll(initPhysics);

const KINDS = [...CHRISTMAS_PREFAB_KINDS];

function fixture(prefabs: CustomPrefab[], spawn = { x: 0, y: 2.1, z: -20, yaw: 0 }) {
  const level = blankLevel("Christmas Fixture");
  level.prefabs = prefabs;
  level.spawn = spawn;
  registerCustomTrack(toTrack(validateCustomLevel(level)));
  const sim = new Simulation();
  sim.startTrack("custom:christmas-fixture");
  return sim;
}

it("registers four christmas decor prefabs as non-lethal dungeon scenery", () => {
  expect(KINDS).toHaveLength(4);
  for (const kind of KINDS) {
    for (const list of [PREFAB_KINDS, DUNGEON_PREFAB_KINDS, CHRISTMAS_PREFAB_KINDS])
      expect(list).toContain(kind);
    expect(isChristmasDecor(kind)).toBe(true);
    expect(
      (DUNGEON_STRIKE as Record<string, unknown>)[kind],
      `${kind} must never strike`,
    ).toBeUndefined();
  }
  expect(isChristmasDecor("cage")).toBe(false);
});

it("validates christmas prefabs with yaw and places them from the palette", () => {
  const level = validateCustomLevel({
    ...blankLevel("Christmas Parking"),
    prefabs: KINDS.map((kind, i) => ({
      id: `christmas-${i}`,
      kind,
      x: i * 10,
      z: 0,
      y: 0,
      yaw: 0.5,
    })),
  });
  expect(level.prefabs).toHaveLength(4);
  expect(dungeonHazards(toTrack(level)).map((h) => h.kind).sort()).toEqual(
    [...KINDS].sort(),
  );
  const placed = placeInLevel(blankLevel("Christmas Placement"), {
    type: "prefab",
    kind: "christmas-tree",
    x: 5,
    z: 5,
  });
  expect(placed.prefabs).toHaveLength(1);
  expect(placed.prefabs[0].kind).toBe("christmas-tree");
});

it("builds four detailed static models headlessly", () => {
  for (const kind of KINDS) {
    const raw = new T.Group();
    buildChristmasDecor(raw, kind);
    let parts = 0;
    raw.traverse((o) => {
      if (o instanceof T.Mesh) parts++;
    });
    expect(parts, `${kind} parts`).toBeGreaterThanOrEqual(10);
    const model = buildDungeonModel({ id: `test-${kind}`, kind, x: 0, z: 0, phase: 0 });
    expect(model.pivots, `${kind} pivots`).toHaveLength(0);
    expect(model.triangles, `${kind} triangles`).toBeGreaterThan(100);
    let labels = 0;
    model.root.traverse((o) => {
      if (o instanceof T.Sprite) labels++;
    });
    expect(labels, `${kind} labels`).toBe(0);
  }
});

it("spawns solid colliders that never deal damage", () => {
  const sim = fixture(
    KINDS.map((kind, i) => ({ id: `christmas-${i}`, kind, x: i * 30, z: 60 })),
  );
  try {
    const mechanisms = sim.dungeon.mechanisms.filter((m) => isChristmasDecor(m.h.kind));
    expect(mechanisms).toHaveLength(4);
    for (const m of mechanisms) {
      const want =
        m.h.kind === "christmas-light-arch" || m.h.kind === "christmas-reindeer" ? 2 : 1;
      expect(m.colliders.length, m.h.kind).toBe(want);
    }
    for (let i = 0; i < 120; i++) sim.step({ throttle: 0 });
    expect(
      sim.damageEvents.filter((e) => isChristmasDecor(e.source)),
    ).toHaveLength(0);
    expect(sim.dungeon.mechanisms.every((m) => m.contacts === 0)).toBe(true);
  } finally {
    sim.dispose();
  }
});

it("breaks the gift wall into individual presents and still passes under the arch", () => {
  const wall = fixture([{ id: "wall", kind: "christmas-gift-wall", x: 0, z: 30 }]);
  try {
    for (let i = 0; i < 480; i++) wall.step({ throttle: 1 });
    const prop = wall.props.props[0];
    expect(prop.broken).toBe(true);
    expect(prop.colliders).toHaveLength(0);
    expect(prop.pieces).toHaveLength(15);
    expect(wall.body.translation().z).toBeGreaterThan(34);
    expect(wall.status).toBe("driving");
    expect(wall.trackRun!.destroyed.has("wall")).toBe(true);
  } finally {
    wall.dispose();
  }
  const arch = fixture([{ id: "arch", kind: "christmas-light-arch", x: 0, z: 0 }]);
  try {
    for (let i = 0; i < 600; i++) arch.step({ throttle: 1 });
    expect(arch.body.translation().z).toBeGreaterThan(10);
    expect(arch.status).toBe("driving");
    expect(arch.damageEvents.filter((e) => e.source === "christmas-light-arch")).toHaveLength(0);
  } finally {
    arch.dispose();
  }
});

it("stops the car dead at the reindeer like a wall", () => {
  const sim = fixture([{ id: "deer", kind: "christmas-reindeer", x: 0, z: 30 }]);
  try {
    for (let i = 0; i < 600; i++) sim.step({ throttle: 1 });
    expect(sim.body.translation().z).toBeLessThan(30);
    expect(sim.status).toBe("driving");
    expect(sim.damageEvents.filter((e) => e.source === "christmas-reindeer")).toHaveLength(0);
  } finally {
    sim.dispose();
  }
});

it("spills four rolling snowballs on real contact and lets the car kick one again", () => {
  const sim = fixture([{ id: "stall", kind: "christmas-market-stall", x: 0, z: 15, yaw: 0.51 }]);
  try {
    const prop = sim.props.props[0];
    const view = new PropView();
    view.update(sim.props, sim.time);
    for (let i = 0; i < 120; i++) sim.step({});
    expect(prop.broken).toBe(false);
    for (let i = 0; i < 480 && !prop.broken; i++) sim.step({ throttle: 1 });
    expect(prop.spilled).toBe(true);
    expect(prop.colliders).toHaveLength(0);
    const balls = prop.pieces.filter(p => p.body.collider(0).shapeType() === R.ShapeType.Ball);
    expect(balls).toHaveLength(4);
    for (let i = 0; i < 180; i++) sim.step({ brake: 1 });
    view.update(sim.props, sim.time);
    expect(view.getObjectByName("stall")!.visible).toBe(false);
    const ball = balls[0].body;
    expect(ball.translation().y).toBeLessThan(2.5);
    expect(new T.Vector3().copy(ball.angvel()).length()).toBeGreaterThan(0.1);
    // Line the car up with a settled ball, well away from the other debris.
    const move = (body: R.RigidBody, y: number, z: number) => {
      body.setTranslation({ x: 0, y, z }, true);
      body.setRotation(new T.Quaternion(), true);
      body.setLinvel(new T.Vector3(), true);
      body.setAngvel(new T.Vector3(), true);
    };
    move(sim.body, 2, -22);
    sim.previousPosition.copy(sim.body.translation());
    move(ball, 1.06, -12);
    for (let i = 0; i < 150; i++) sim.step({ throttle: 1 });
    expect(ball.translation().z).toBeGreaterThan(-9);
    expect(ball.linvel().z).toBeGreaterThan(1);
    expect(Math.abs(ball.angvel().x)).toBeGreaterThan(0.1);
    expect(sim.status).toBe("driving");
  } finally {
    sim.dispose();
  }
});

it("uses breakable market props on every winter course, including generated booths", () => {
  const levels = officialTracks.filter(t => t.custom?.prefabs.some(p => p.kind === "christmas-gift-wall"));
  expect(levels).toHaveLength(5);
  for (const t of levels) {
    const sim = new Simulation();
    try {
      registerCustomTrack(t);
      sim.startTrack(t.id);
      for (const p of t.custom!.prefabs.filter(p => isMarket(p.kind))) {
        expect(prefabSection(p.kind)).toBe("destructibles");
        expect(sim.dungeon.mechanisms.some(m => m.h.id === p.id)).toBe(false);
        expect(sim.props.props.find(o => o.definition.id === p.id)?.colliders[0].isSensor()).toBe(true);
      }
      if (t.id === "custom:tinsel-town") {
        const stalls = sim.props.props.filter(p => p.definition.id.startsWith("snow-market-"));
        expect(stalls).toHaveLength(18);
        const { x, ground, z } = stalls[0].definition;
        sim.body.setTranslation({ x, y: ground + 2, z }, true);
        sim.previousPosition.copy(sim.body.translation());
        sim.step({});
        expect(stalls[0].spilled).toBe(true);
        expect(stalls.filter(s => s.broken)).toHaveLength(1);
      }
    } finally {
      sim.dispose();
    }
  }
});
