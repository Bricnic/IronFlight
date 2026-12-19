import { Euler, Vector3 } from "three";

// Shared by the visible crystals and their collision hull.
export const oreCrystals = Array.from({ length: 12 }, (_, i) => {
  const a = i * 2.4;
  return {
    base: new Vector3(Math.cos(a) * 1.25, 0.16, Math.sin(a) * 1.25),
    rotation: new Euler(Math.sin(a) * 0.47, a * 0.04, -Math.cos(a) * 0.47),
    height: 1.4 + 4.9 * (1 - i / 12),
  };
});

// One solid envelope around the rock base and the splayed tips.
export const oreHull = new Float32Array(
  oreCrystals.flatMap(({ base, rotation, height }, i) => {
    const a = (i * 2 * Math.PI) / oreCrystals.length;
    const tip = new Vector3(0, height, 0).applyEuler(rotation).add(base);
    return [2.35 * Math.cos(a), 0, 2.35 * Math.sin(a), tip.x, tip.y, tip.z];
  }),
);
