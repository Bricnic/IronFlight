import type { Theme } from "./tour";
import { type Kit } from "./kit";
import { wave } from "./tour";
import { prop } from "./actors";

const wood = 0x774022;
const ink = 0x202337,
  white = 0xffeed3,
  gold = 0xfbb63c,
  pi = Math.PI;
const sides = [-1, 1];
export function waterfall(k: Kit, theme: Theme, i: number, s: number) {
  for (let j = 0; j < 8; j++) {
    const width = 20 + 3 * Math.sin(j * 2 + i);
    k.part(
      "taper",
      j % 2 ? 0xb66b4a : 0xf8b773,
      0,
      j * 4 - 14,
      0,
      width,
      4.4,
      31,
      0,
      i * 0.2,
      0,
      theme.texture,
    );
  }
  for (let j = 0; j < 6; j++) {
    const x = -s * (11 + j * 0.45);
    k.light(j % 2 ? 0x6ee6ec : 0xaeedff, x, -1, j, 1, 29, 1.4);
    const foam = k.group(x, 0, j, 0, () =>
      k.ball(0xdfffff, 0, 0, 0, 1.45, 1.5, 1.37),
    );
    k.animate((time) => (foam.position.y = 12 - ((time * 11 + j * 4) % 27)));
  }
}

export function display(
  k: Kit,
  theme: Theme,
  n: number,
  tiny: boolean,
  asset: string,
  period: number,
) {
  const { light, rod, box, ball } = k;
  const [c, b, d] = theme.palette,
    w = theme.landscape;
  const indoor = ["toys", "kitchen", "party"].includes(w);
  const size = tiny ? 1 : 1.8;
  const model = () => prop(k, asset, c, b, d);

  const base = indoor
    ? 0xb64434
    : w === "snow"
      ? 0xcadfeb
      : w === "gorge"
        ? 0xa3552c
        : c;
  const wide = tiny ? 6 : 10;
  rod(ink, 0, 0.13, 0, wide, 0.48);
  rod(base, 0, 1.1, 0, wide * 0.93, 1.86);
  const moving = k.group(0, 2 + size * 1.8, 0, -0.43, model, size);
  k.animate((time) => {
    moving.rotation.y = -0.55 + wave(time, period) * 0.45;
  });
  if (w === "park" || w === "plant" || w === "toys") {
    for (const u of sides) {
      rod(ink, u * 6, 7, 0, 0.39, 14);
      for (let j = 0; j < 4; j++)
        light(j % 2 ? gold : white, u * 6, 12 + j * 0.64, 0, 1.3, 0.42, 0.74);
    }
  }
  if (w === "snow" || w === "spring" || w === "party") {
    for (let j = 0; j <= 12; j++) {
      const y = 13 + Math.pow((j - 6) / 4, 2);
      box(ink, j - 6, y, 0, 1.1, 0.08, 0.19, (j - 6) * 0.12);
      ball(j % 2 ? gold : d, j - 6, y - 0.53, 0, 0.49, 0.73, 0.49, true);
    }
    for (const u of sides) rod(ink, u * 6, 7, 0, 0.26, 16);
  }
  if (w === "gorge" || w === "volcano") {
    for (let j = 0; j < 4; j++)
      k.part(
        "stone",
        base,
        Math.sin(j + n) * 3,
        -4 - j * 5,
        0,
        13 + j * 3,
        12,
        15 + j * 4,
        0,
        j,
        0,
        theme.texture,
      );
  }
}

export function verge(k: Kit, theme: Theme, s: number) {
  const { light, rod, box, ball, ring } = k;
  const [c, b, d] = theme.palette,
    w = theme.landscape;

  if (w === "snow") {
    const x = s * 3;
    ball(0xf0faff, x, 0.4, 0, 6, 2, 10);
    for (let j = 0; j < 3; j++)
      ball(0xeaebf2, x, 1.4 + j * 1.23, 0, 2.6 - 0.43 * j);
    rod(0xc32628, x, 3, 0, 1.93, 0.35);
    rod(ink, x, 4.62, 0, 1.74, 0.3);
    rod(ink, x, 5.15, 0, 1.26, 1);
    for (const h of sides) ball(ink, x - h * 0.33, 4, -0.78, 0.17);
    k.part("cone", 0xff772c, x, 3.72, -1, 0.41, 1, 0.4, -pi / 2);
  } else if (w === "gorge") {
    for (let j = 0; j < 6; j++)
      box(
        0xe9b888,
        s * 6,
        -j * 3 - 1,
        0,
        10 + j * 0.43,
        2.96,
        28,
        0,
        theme.texture,
      );
    for (let j = -2; j <= 2; j++)
      light(j % 2 ? 0x69e3ef : 0xe5f7ff, s, -8, j, 1, 16, 1.17);
  } else if (w === "plant") {
    for (let j = -2; j <= 2; j++) box(ink, s * 2, 0.45, j * 2, 1.5, 1, 1.98);
    for (let j = 0; j < 12; j++)
      box(j % 2 ? ink : gold, s * 2, 1.04, j * 0.8 - 4.5, 1.6, 0.15, 0.8);
  } else if (w === "party" || w === "kitchen") {
    const plate = 0xfffadc;
    rod(plate, s * 2, 0.22, 0, 5.6, 0.38);
    ring(b, s * 2, 0.43, 0, 4.8, 4.8, true);
    for (let j = 0; j < 3; j++) {
      rod(0xb56333, s * 2, 0.73 + j * 0.62, 0, 3.8, 0.6);
      rod(j % 2 ? d : c, s * 2, 0.97 + j * 0.62, 0, 3.92, 0.27);
    }
    ball(white, s * 2, 2.54, 0, 2.7, 1.32, 2.7);
    ball(0xe32447, s * 2, 3.22, 0, 1.08);
  } else if (w === "fields") {
    box(wood, s * 2, 0.94, 0, 4, 1.86, 4);
    for (let j = 0; j < 3; j++)
      box(gold, s * 2, 2 + j * 0.45, 0, 4 - j * 0.35, 0.46, 4 - j * 0.25);
  } else if (w === "spring") {
    for (let j = -2; j <= 2; j++)
      rod(
        0x738944,
        s * (4 + 0.6 * Math.sin(j)),
        4,
        j,
        0.38,
        9 + Math.cos(j * 3),
        0.09 * j,
      );
  }
}
