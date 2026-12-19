import type { Kit } from "./kit";
import type { CourseSolid } from "../course";
import type { Platform } from "./tour";

export function movingDeck(k: Kit, deck: CourseSolid, platform: Platform) {
  const { w, d, angle = 0 } = deck;
  const { box, light, ball } = k;
  const skin = platform.skin;
  const candle = skin === "candle";
  const flour = skin === "toast";
  const gold = 0xffb539;
  const dark = 0x302035;
  const sandstone = skin === "pillar";
  const wax = 0xff547b;
  const oak = skin === "drawbridge";
  const mechanical = skin === "clock" || skin === "gear";
  const body = candle
    ? wax
    : flour
      ? 0xa44924
      : sandstone
        ? 0xc98e42
        : oak
          ? 0x653932
          : dark;
  // Frost both sides of the interrupted rim, leaving the candle socket clear.
  if (candle) {
    for (const dir of [-1, 1]) {
      const z = dir * (d / 2 + 2.55);
      box(0xd58248, 0, -1.24, z, w - 0.15, 1.45, 4.95);
      for (let row = 0; row < 2; row++)
        box(0xfff3d6, 0, -1.55 + row * 0.67, z, w, 0.26, 4.96);
      for (let i = 0; i < 6; i++)
        ball(
          0xffedf6,
          2.79,
          -0.73,
          dir * (d / 2 + 0.5 + i * 0.81),
          0.7,
          0.78,
          0.95,
        );
    }
  }
  const leaf = k.group(0, 0, 0, 0, () => {
    // The hinge is at the far lip. The top surface meets the collider at y=+0.16.
    box(body, 0, -0.08, -d / 2, w, 0.46, d);
    if (skin === "chip") {
      for (let j = -3; j <= 3; j++) {
        light(
          j % 2 === 0 ? 0x34ffe2 : 0xf523c4,
          j * 0.69,
          0.16,
          -d / 2,
          0.14,
          0.06,
          d * 0.9,
        );
        box(gold, j * 0.69, 0.17, -d * 0.89, 0.39, 0.06, 0.8);
      }
    } else if (candle) {
      k.part("tube", wax, 0, -0.92, -d / 2, 4.6, d, 2.0, Math.PI / 2);
      for (let j = 0; j < 8; j++)
        box(0xfff3cb, 0, 0.151, (-(j + 0.5) * d) / 8, w - 0.12, 0.02, 0.88);
      for (let j = 0; j < 8; j++)
        k.part(
          "tube",
          0xfff3cb,
          0,
          -0.92,
          (-(j + 0.5) * d) / 8,
          4.65,
          0.88,
          2.04,
          Math.PI / 2,
        );
      ball(gold, 0, 0, -d - 1.29, 0.95, 0.74, 1.93, true);
      box(dark, 0, 0, -d - 0.46, 0.14, 0.16, 1.1);
      for (const s of [-1, 1])
        ball(gold, s * 2.42, 0.45, -d, 0.46, 1.3, 0.56, true);
    } else if (flour) {
      k.part("block", 0xffd88e, 0, 0.1, -d / 2, w - 0.55, 0.1, d - 0.45);
      box(0xfff483, 0, 0.16, -d * 0.6, 1.5, 0.06, 1.2);
      for (const x of [-1, 1])
        ball(body, 1.2 * x, -0.13, -0.65, 3.2, 0.41, 2.1);
    } else if (mechanical) {
      for (let i = 0; i < 9; i++)
        box(gold, 0, 0.151, (-(i + 0.5) * d) / 9, w - 0.85, 0.025, 0.33);
      for (const x of [-1, 1])
        k.part(
          "tube",
          gold,
          x * (w / 2 - 0.3),
          -0.1,
          -d / 2,
          0.55,
          d,
          0.55,
          Math.PI / 2,
        );
    } else {
      for (let i = 0; i < 10; i++)
        box(
          sandstone ? 0xf5ca7e : 0x985435,
          0,
          0.111,
          (-(i + 0.5) * d) / 10,
          w - 0.3,
          0.095,
          d / 10 - 0.06,
        );
    }
    for (const s of [-1, 1]) {
      box(
        candle ? 0xfff6ed : gold,
        s * (w / 2 - 0.12),
        0.01,
        -d / 2,
        0.22,
        0.3,
        d,
      );
      for (let i = 0; i < 6; i++)
        ball(dark, s * (w / 2 - 0.14), 0.162, (-(i + 0.5) * d) / 6, 0.18);
    }
  });
  leaf.position.set(0, (-Math.sin(angle) * d) / 2, (Math.cos(angle) * d) / 2);
  const guides = [false, true].map((ready) =>
    k.group(0, 0, 0, 0, () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++)
          light(
            ready ? 0x42fff0 : 0xff5019,
            s * 2.46,
            0.2,
            (-(i + 0.5) * d) / 6,
            0.2,
            0.1,
            1.1,
          );
      }
    }),
  );
  k.animate(() => {
    const t = platform.fraction,
      ease = t * t * (3 - 2 * t);
    leaf.rotation.x =
      angle +
      (1 - ease) * (mechanical || flour || skin === "chip" ? -1.36 : 1.49);
    guides.forEach((n, i) => {
      n.position.copy(leaf.position);
      n.rotation.x = leaf.rotation.x;
      n.visible = !!i === platform.ready;
    });
  });
}
