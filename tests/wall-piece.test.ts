import { beforeAll, expect, it, vi } from "vitest";
import * as T from "three";
import { Simulation, initPhysics } from "../src/simulation";
import {
  blankLevel,
  PREFAB_KINDS,
  PROP_PREFAB_KINDS,
  placeInLevel,
  prefabSection,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
  type CustomPrefab,
} from "../src/custom-level";
import { courseProps } from "../src/course";
import { buildPropModel } from "../src/prop-view";
import { propHeight } from "../src/destructibles";

beforeAll(initPhysics);

// Headless texture loads need a fake document (flame shader noise map).
vi.stubGlobal("document", {
  createElement: () => ({
    width: 0,
    height: 0,
    getContext: () => ({
      fillRect: () => {},
      strokeRect: () => {},
      fillText: () => {},
      measureText: () => ({ width: 10 }),
    }),
  }),
  createElementNS: () => ({
    addEventListener: () => {},
    removeEventListener: () => {},
    src: "",
  }),
});

function fixture(prefabs: CustomPrefab[], name: string) {
  const level = blankLevel(name);
  level.prefabs = prefabs;
  level.spawn = { x: 0, y: 2.1, z: -20, yaw: 0 };
  const track = toTrack(validateCustomLevel(level));
  registerCustomTrack(track);
  const sim = new Simulation();
  sim.startTrack(track.id);
  return sim;
}

it("registers the wall piece as a smashable prop", () => {
  for (const list of [PREFAB_KINDS, PROP_PREFAB_KINDS])
    expect(list).toContain("wall-piece");
  expect(prefabSection("wall-piece")).toBe("destructibles");
  expect(propHeight("wall-piece")).toBe(1.5);
  const level = validateCustomLevel({
    ...blankLevel("Wall Piece Parking"),
    prefabs: [{ id: "wall-0", kind: "wall-piece", x: 0, z: 20, y: 0, yaw: 0.5 }],
  });
  expect(courseProps(toTrack(level)).map((p) => p.kind)).toEqual([
    "wall-piece",
  ]);
  const placed = placeInLevel(blankLevel("Wall Piece Placement"), {
    type: "prefab",
    kind: "wall-piece",
    x: 5,
    z: 5,
  });
  expect(placed.prefabs).toHaveLength(1);
  expect(placed.prefabs[0].kind).toBe("wall-piece");
});

it("builds a detailed toy-brick model headlessly", () => {
  const model = buildPropModel({
    id: "wall-0",
    kind: "wall-piece",
    x: 0,
    z: 0,
    ground: 0,
  });
  let meshes = 0;
  let triangles = 0;
  let sprites = 0;
  model.scene.traverse((o) => {
    if (o instanceof T.Mesh) {
      meshes++;
      const index = o.geometry.index;
      triangles +=
        (index ? index.count : o.geometry.attributes.position.count) / 3;
    }
    if (o instanceof T.Sprite) sprites++;
  });
  expect(meshes).toBeGreaterThanOrEqual(5);
  expect(triangles).toBeGreaterThan(100);
  expect(sprites).toBe(0);
  const sim = fixture(
    [{ id: "wall-0", kind: "wall-piece", x: 0, z: 20 }],
    "Wall Piece Models",
  );
  try {
    expect(sim.props.props).toHaveLength(1);
    expect(sim.props.props[0].colliders).toHaveLength(1);
  } finally {
    sim.dispose();
  }
});

it("shatters into rubble when rammed", () => {
  const sim = fixture(
    [{ id: "wall-0", kind: "wall-piece", x: 0, z: 20 }],
    "Wall Piece Ram",
  );
  try {
    const p = sim.props.props.find(
      (prop) => prop.definition.id === "wall-0",
    )!;
    const pos = p.body.translation();
    sim.body.setTranslation({ x: pos.x, y: 1.94, z: pos.z - 2.7 }, true);
    sim.body.setLinvel({ x: 0, y: 0, z: 8 }, true);
    sim.step({ throttle: 0.001 });
    expect(p.broken).toBe(true);
    expect(p.pieces.length).toBeGreaterThan(0);
  } finally {
    sim.dispose();
  }
});
