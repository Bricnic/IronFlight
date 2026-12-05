import { beforeEach, expect, it, vi } from "vitest";
import { LavaPartEffects } from "../src/lava-effects";
import type { Simulation } from "../src/simulation";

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

function fakeSim(lava: { progress: number; surface: number } | undefined) {
  const parts = new Map([
    [
      "hood",
      {
        lava,
        body: { translation: () => ({ x: 4, y: 0, z: 6 }) },
      },
    ],
  ]);
  return {
    partDefs: [{ id: "hood" }],
    parts,
    time: 12.5,
  } as unknown as Simulation;
}

it("animates lava flames while a part burns", () => {
  const view = new LavaPartEffects();
  view.update(fakeSim({ progress: 0.5, surface: 1 }));
  const [entry] = view.inspect();
  expect(entry.id).toBe("hood");
  expect(entry.fire).toBe(true);
  expect(entry.smoke).toBe(true);
  expect(entry.strength).toBeGreaterThan(0);
});

it("hides lava flames once the part is repaired", () => {
  const view = new LavaPartEffects();
  view.update(fakeSim({ progress: 0.5, surface: 1 }));
  expect(view.inspect()[0].fire).toBe(true);
  // repairParts() clears state.lava on respawn; the sprite must not stick.
  view.update(fakeSim(undefined));
  expect(view.inspect()[0].fire).toBe(false);
  expect(view.inspect()[0].smoke).toBe(false);
});
