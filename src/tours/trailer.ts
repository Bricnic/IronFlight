import type { Kit } from "./kit";
import type { Tour } from "./tour";

// The hitch and load follow the interpolated truck so they also work in replays.
export function trailer(k: Kit, tour: Tour) {
  const { box, rod, light } = k;
  const wood = 0xb86029,
    brass = 0xffc354,
    steel = 0x383a48;
  return k.at(tour.path[0], () => {
    box(steel, 0, -0.62, -3.1, 0.19, 0.21, 1.6);
    for (let j = 0; j < 7; j++)
      box(wood, 0, -0.69, -3.75 - j * 0.29, 2.94, 0.19, 0.27);
    for (const side of [-1, 1]) {
      rod(0x201e25, 1.57 * side, -1.05, -4.7, 1.34, 0.34, Math.PI / 2);
      rod(brass, 1.76 * side, -1.05, -4.7, 0.69, 0.08, Math.PI / 2);
      for (const z of [-3.75, -5.49])
        box(steel, 1.42 * side, -0.37, z, 0.13, 0.8, 0.16);
      for (const y of [-0.45, -0.17])
        box(wood, 1.4 * side, y, -4.62, 0.12, 0.23, 1.8);
      light(0xff3124, 1.17 * side, -0.67, -5.68, 0.36, 0.17, 0.09);
    }
    const crates = tour.events.filter((e) => e.asset === "crate");
    crates.forEach((e, i) => {
      const x = 1.29 * (i - (crates.length - 1) / 2);
      const load = k.group(x, 0, -4.62, 0, () => {
        box(0x864625, 0, 0, 0, 1.15, 1.09, 1.36);
        for (const s of [-1, 1]) {
          box(brass, s * 0.46, 0, 0, 0.13, 1.22, 1.41);
          box(wood, 0, s * 0.45, 0, 1.19, 0.15, 1.44);
          box(brass, 0, 0, -0.74, 1.29, 0.13, 0.07, s * 0.69);
        }
        for (let j = 0; j < 6; j++)
          k.ball(
            j % 2 ? 0xf43c25 : 0x9dc338,
            ((j % 2) - 0.5) * 0.43,
            0.56,
            0.39 * (Math.floor(j / 2) - 1),
            0.43,
          );
      });
      k.animate((t) => {
        load.visible = !!e.success;
        const u = Math.max(0, 1 - (t - (e.time ?? 0)) / 0.48);
        load.position.y = -0.05 + 2.4 * u * u;
        load.rotation.z = 0.5 * u;
      });
    });
    const reward = k.group(0, 0, -5.66, 0, () => {
      light(0x4bfff0, 0, -0.67, 0, 1.65, 0.14, 0.1);
      for (const side of [-1, 1])
        light(0xffda23, side * 1.4, 0.02, 1, 0.19, 0.11, 1.94);
    });
    k.animate(() => {
      reward.visible = crates.every((e) => e.success);
    });
  });
}
