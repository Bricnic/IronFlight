import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { Quaternion } from "three";
import { Simulation, initPhysics } from "../src/simulation";
import {
  PREFAB_KINDS,
  blankLevel,
  prefabSection,
  registerCustomTrack,
  toTrack,
  validateCustomLevel,
} from "../src/custom-level";
import { buildPropModel } from "../src/prop-view";

beforeAll(initPhysics);

beforeEach(() => {
  const ctx = {
    fillRect: () => {},
    strokeRect: () => {},
    fillText: () => {},
    measureText: () => ({ width: 10 }),
  };
  const element = () => ({
    width: 0,
    height: 0,
    style: {},
    getContext: () => ctx,
    addEventListener: () => {},
    removeEventListener: () => {},
    setAttribute: () => {},
  });
  vi.stubGlobal("document", {
    createElement: element,
    createElementNS: element,
  });
});

/** Novel destructible per collection: two themed props each. */
const NOVEL_PROPS = [
  "idol-totem",
  "torch-post",
  "tnt-crate",
  "wanted-sign",
  "powder-keg",
  "ball-stack",
  "kite",
  "wind-chime",
  "quintain",
  "hay-bale",
  "holo-sign",
  "parking-meter",
] as const;

for (const kind of NOVEL_PROPS) {
  it(`registers ${kind} as a destructible prop with a real model`, () => {
    expect(
      (PREFAB_KINDS as readonly string[]).includes(kind),
      `${kind} registered`,
    ).toBe(true);
    expect(prefabSection(kind)).toBe("destructibles");
    const model = buildPropModel({ id: kind, kind: kind as never, x: 0, z: 0, ground: 0 });
    let parts = 0;
    model.root.traverse((o) => {
      if (o instanceof Object && "isMesh" in o) parts++;
    });
    expect(parts, `${kind} parts`).toBeGreaterThanOrEqual(2);
  });
}

it("breaks every novel prop when rammed and reports each once", () => {
  const level = validateCustomLevel({
    ...blankLevel("Prop Range"),
    prefabs: NOVEL_PROPS.map((kind, i) => ({
      id: `prop-${i}`,
      kind,
      x: 0,
      z: i * 16 - 88,
    })),
  });
  const track = toTrack(level);
  registerCustomTrack({ ...track, id: "custom:prop-range" });
  const sim = new Simulation();
  try {
    sim.startTrack("custom:prop-range");
    for (let i = 0; i < NOVEL_PROPS.length; i++) {
      sim.body.setTranslation({ x: 0, y: 2.1, z: i * 16 - 96 }, true);
      sim.body.setRotation(new Quaternion(), true);
      sim.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      sim.run(2, { throttle: 1 });
      const broken = sim.props
        .snapshot(sim.time)
        .filter((p) => p.broken)
        .map((p) => p.id);
      expect(broken, NOVEL_PROPS[i]).toContain(`prop-${i}`);
    }
    expect(
      sim.props.snapshot(sim.time).filter((p) => p.broken),
    ).toHaveLength(NOVEL_PROPS.length);
    expect(sim.status).toBe("driving");
  } finally {
    sim.dispose();
  }
});
